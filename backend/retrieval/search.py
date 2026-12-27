"""Rank passages with BM25 and, when a model is available, sentence embeddings."""

import json
import math
from collections import defaultdict
from dataclasses import dataclass

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from backend.retrieval.embeddings import Embedder
from backend.storage.database import Chunk
from backend.text import terms, tokens

RANK_CONSTANT = 60  # the usual value for reciprocal rank fusion


class TermWeights:
    """How rare each query term is in the library. A term the library lacks weighs the most."""

    def __init__(self, session: Session, query: str) -> None:
        total = session.scalar(select(func.count(Chunk.id))) or 0
        self.weights = {
            term: math.log(1 + (total + 1) / (count_passages(session, term) + 0.5))
            for term in dict.fromkeys(terms(query))
        }
        self._sum = sum(self.weights.values())

    def coverage(self, passage: str) -> float:
        present = set(terms(passage)) & self.weights.keys()
        return sum(self.weights[term] for term in present) / self._sum if self._sum else 0.0


@dataclass(frozen=True, slots=True)
class Hit:
    chunk: Chunk
    weights: TermWeights

    @property
    def coverage(self) -> float:
        """Share of the question's term weight found in the passage, from 0 to 1."""
        return self.weights.coverage(f"{self.chunk.section} {self.chunk.text}")

    def sentence_coverage(self, sentence: str) -> float:
        return self.weights.coverage(sentence)


def index_chunks(session: Session, chunks: list[Chunk]) -> None:
    """Add stored passages to the full-text index."""
    session.execute(
        text("INSERT INTO chunk_index(rowid, terms) VALUES (:id, :terms)"),
        [
            {"id": chunk.id, "terms": " ".join(terms(f"{chunk.section} {chunk.text}"))}
            for chunk in chunks
        ],
    )


def embed(chunks: list[Chunk], embedder: Embedder) -> None:
    vectors = embedder.embed([chunk.text for chunk in chunks]) if chunks else []
    for chunk, vector in zip(chunks, vectors, strict=True):
        chunk.embedding, chunk.embedding_model = vector, embedder.name


def embed_missing(session: Session, embedder: Embedder) -> None:
    """Add vectors to passages that have none, or that were embedded with another model."""
    outdated = Chunk.embedding_model.is_distinct_from(embedder.name)
    embed(list(session.scalars(select(Chunk).where(outdated))), embedder)


def remove_from_index(session: Session, report_id: str) -> None:
    session.execute(
        text(
            "DELETE FROM chunk_index WHERE rowid IN (SELECT id FROM chunks WHERE report_id = :id)"
        ),
        {"id": report_id},
    )


# Terms contain only letters, digits and apostrophes, so quotes are enough to make them safe in FTS5.
def count_passages(session: Session, term: str) -> int:
    return session.scalar(
        text("SELECT count(*) FROM chunk_index WHERE chunk_index MATCH :term"),
        {"term": f'"{term}"'},
    )


def chunks_with_phrase(session: Session, key: str) -> list[Chunk]:
    """Text passages that hold the terms of `key` next to each other. The terms must be stemmed."""
    rows = session.scalars(
        text("SELECT rowid FROM chunk_index WHERE chunk_index MATCH :phrase"),
        {"phrase": f'"{key}"'},
    )
    statement = select(Chunk).where(Chunk.id.in_(rows.all()), Chunk.kind == "text")
    return list(session.scalars(statement.order_by(Chunk.id)))


def phrases_in_other_reports(session: Session, keys: list[str], report_id: str) -> set[str]:
    """The keys whose terms stand next to each other in a passage of another report."""
    statement = """
        SELECT phrase.value FROM json_each(:keys) AS phrase WHERE EXISTS (
            SELECT 1 FROM chunk_index JOIN chunks ON chunks.id = chunk_index.rowid
            WHERE chunk_index MATCH '"' || phrase.value || '"' AND chunks.report_id != :report
        )
    """
    return set(session.scalars(text(statement), {"keys": json.dumps(keys), "report": report_id}))


def search(
    session: Session,
    query: str,
    *,
    limit: int = 10,
    report_id: str | None = None,
    embedder: Embedder | None = None,
) -> list[Hit]:
    weights = TermWeights(session, query)
    if not weights.weights:
        return []
    rankings = [_rank_by_words(session, list(weights.weights), report_id)]
    if embedder:
        rankings.append(_rank_by_meaning(session, query, report_id, embedder))

    scores: dict[int, float] = defaultdict(float)
    for ranking in rankings:
        for position, chunk_id in enumerate(ranking, start=1):
            scores[chunk_id] += 1 / (RANK_CONSTANT + position)
    best = sorted(scores, key=scores.__getitem__, reverse=True)[:limit]
    chunks = {chunk.id: chunk for chunk in session.scalars(select(Chunk).where(Chunk.id.in_(best)))}
    return [Hit(chunks[chunk_id], weights) for chunk_id in best]


def _rank_by_words(session: Session, query_terms: list[str], report_id: str | None) -> list[int]:
    statement = """
        SELECT chunk_index.rowid FROM chunk_index JOIN chunks ON chunks.id = chunk_index.rowid
        WHERE chunk_index MATCH :query AND (:report IS NULL OR chunks.report_id = :report)
        ORDER BY bm25(chunk_index), chunk_index.rowid LIMIT 100
    """
    query = " OR ".join(f'"{term}"' for term in query_terms)
    return list(session.scalars(text(statement), {"query": query, "report": report_id}))


def _rank_by_meaning(
    session: Session, query: str, report_id: str | None, embedder: Embedder
) -> list[int]:
    statement = select(Chunk.id, Chunk.embedding).where(Chunk.embedding_model == embedder.name)
    if report_id:
        statement = statement.where(Chunk.report_id == report_id)
    rows = session.execute(statement).all()
    if not rows:
        return []
    scores = embedder.similarities(query, [row.embedding for row in rows])
    ranked = sorted(zip(scores, (row.id for row in rows), strict=True), reverse=True)
    return [chunk_id for _, chunk_id in ranked[:100]]


def highlight(passage: str, query: str) -> list[tuple[int, int]]:
    """Positions of the query terms in a passage."""
    wanted = set(terms(query))
    return [(token.start, token.end) for token in tokens(passage) if token.term in wanted]
