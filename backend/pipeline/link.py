"""Connect a report to the rest of the library: topics, names and matching claims."""

from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from itertools import combinations, product

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.pipeline.claims import judge
from backend.pipeline.names import organisations, places
from backend.pipeline.topics import Topic, contains, word_pairs
from backend.retrieval.search import chunks_with_phrase, phrases_in_other_reports
from backend.storage.database import ClaimPair, Edge, Node, Report
from backend.text import quantities, sentence_spans, terms

MAX_SHARED_PHRASES = 40


@dataclass(frozen=True, slots=True)
class Mention:
    report_id: str
    page: int
    quote: str


def link_report(
    session: Session, report: Report, topics: list[Topic], once: list[Topic]
) -> tuple[int, int]:
    """Add graph links and claim pairs for a stored report. Returns how many of each were added.

    A topic that is new to the library is also looked up in all older reports, so a report that
    arrives early gets the same links as one that arrives late.
    """
    known = {node.key: node for node in session.scalars(select(Node).where(Node.kind == "topic"))}
    existing = [*known, *(topic.key for topic in topics)]
    topics = topics + _shared_phrases(session, report, existing, once)
    links, pairs = 0, 0
    for topic in topics:
        if topic.key not in known:
            found = mentions(session, topic.key)
            links += _connect(session, "topic", topic.key, topic.label, "discusses", found)
            pairs += _pair_claims(session, topic.label, found, None)
    sequences = _term_sequences(report)
    for node in known.values():
        if node.key in sequences:
            found = mentions(session, node.key)
            own = [mention for mention in found if mention.report_id == report.id]
            links += _connect(session, "topic", node.key, node.label, "discusses", own)
            pairs += _pair_claims(session, node.label, found, report.id)
    return links + _connect_names(session, report), pairs


def mentions(session: Session, key: str) -> list[Mention]:
    """Every sentence that contains the topic. Overlapping passages do not count twice."""
    found: dict[tuple[str, int, int], Mention] = {}
    for chunk in chunks_with_phrase(session, key):
        for start, end in sentence_spans(chunk.text):
            sentence = chunk.text[start:end]
            if contains(sentence, key):
                position = (chunk.report_id, chunk.page, chunk.start + start)
                found.setdefault(position, Mention(chunk.report_id, chunk.page, sentence))
    return list(found.values())


def _term_sequences(report: Report) -> set[str]:
    """Every run of two or three terms in the report, which is the length of a topic."""
    found = set()
    for chunk in report.chunks:
        words = terms(f"{chunk.section} {chunk.text}")
        for size in (2, 3):
            found |= {" ".join(words[i : i + size]) for i in range(len(words) - size + 1)}
    return found


def _shared_phrases(
    session: Session, report: Report, existing: Iterable[str], once: list[Topic]
) -> list[Topic]:
    """Phrases that this report uses once and another report uses as well, long ones first."""
    taken = {pair for key in existing for pair in word_pairs(key)}
    # A long report has thousands of phrases, so the database checks all of them in one query.
    free = [topic for topic in once if not word_pairs(topic.key) & taken]
    elsewhere = phrases_in_other_reports(session, [topic.key for topic in free], report.id)
    shared: list[Topic] = []
    for topic in sorted(free, key=lambda item: -item.key.count(" ")):
        if len(shared) == MAX_SHARED_PHRASES:
            break
        if topic.key not in elsewhere or word_pairs(topic.key) & taken:
            continue
        if any(mention.report_id != report.id for mention in mentions(session, topic.key)):
            shared.append(topic)
            taken |= word_pairs(topic.key)
    return shared


def _connect(
    session: Session, kind: str, key: str, label: str, relation: str, found: list[Mention]
) -> int:
    if not found:
        return 0
    node = session.scalar(select(Node).where(Node.kind == kind, Node.key == key))
    if not node:
        node = Node(kind=kind, key=key, label=label)
        session.add(node)
        session.flush()
    by_report: dict[str, list[Mention]] = defaultdict(list)
    for mention in found:
        by_report[mention.report_id].append(mention)
    for report_id, group in by_report.items():
        best = max(group, key=lambda mention: bool(quantities(mention.quote)))
        session.add(
            Edge(
                relation=relation,
                report_id=report_id,
                node_id=node.id,
                mentions=len(group),
                page=best.page,
                quote=best.quote,
            )
        )
    session.flush()
    return len(by_report)


def _connect_names(session: Session, report: Report) -> int:
    text = "\n\n".join(page.text for page in report.pages)
    links = 0
    for name in organisations(text):
        if name != report.publisher:
            links += _connect(
                session, "organisation", name.lower(), name, "mentions", _named(report, name)
            )
    if report.publisher:
        first = report.pages[0]
        found = _named(report, report.publisher) or [
            Mention(report.id, first.number, report.publisher)
        ]
        links += _connect(
            session,
            "organisation",
            report.publisher.lower(),
            report.publisher,
            "published by",
            found,
        )
    for name in places(text):
        links += _connect(session, "place", name.lower(), name, "covers", _named(report, name))
    return links


def _named(report: Report, name: str) -> list[Mention]:
    return [
        Mention(report.id, page.number, page.text[start:end])
        for page in report.pages
        for start, end in sentence_spans(page.text)
        if name in page.text[start:end]
    ]


def _pair_claims(session: Session, topic: str, found: list[Mention], report_id: str | None) -> int:
    """Compare sentences of different reports. With `report_id`, only pairs that include it."""
    if report_id:
        own = [mention for mention in found if mention.report_id == report_id]
        possible = product(own, [mention for mention in found if mention.report_id != report_id])
    else:
        possible = combinations(found, 2)
    candidates = []
    for pair in possible:
        left, right = sorted(pair, key=lambda mention: mention.report_id)
        verdict = judge(left.quote, right.quote) if left.report_id != right.report_id else None
        if verdict:
            order = (-verdict.similarity, *sorted((left.quote, right.quote)))
            candidates.append((order, verdict, left, right))

    added = 0
    for _, verdict, left, right in sorted(candidates, key=lambda item: item[0]):
        if _already_paired(session, left, right):
            continue
        session.add(
            ClaimPair(
                verdict=verdict.kind,
                reason=verdict.reason,
                similarity=verdict.similarity,
                topic=topic,
                left_report=left.report_id,
                left_page=left.page,
                left_quote=left.quote,
                right_report=right.report_id,
                right_page=right.page,
                right_quote=right.quote,
            )
        )
        session.flush()
        added += 1
    return added


def _already_paired(session: Session, left: Mention, right: Mention) -> bool:
    """A sentence is matched at most once with the same other report."""
    statement = select(ClaimPair.id).where(
        ClaimPair.left_report == left.report_id,
        ClaimPair.right_report == right.report_id,
        (ClaimPair.left_quote == left.quote) | (ClaimPair.right_quote == right.quote),
    )
    return session.scalar(statement.limit(1)) is not None
