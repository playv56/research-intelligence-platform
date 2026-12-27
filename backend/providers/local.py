"""The default provider. It selects sentences from the reports and never writes new text."""

import re
from collections import Counter

from backend.pipeline.chunk import Sentence, distinct, sentences
from backend.pipeline.extract import Document
from backend.providers.base import Analysis, Answer, CitedText, Statement
from backend.retrieval.search import Hit
from backend.text import direction, quantities, sentence_spans, terms, tokens

MIN_COVERAGE = 0.5
"""A passage must hold half of the question's term weight before it can support an answer."""

_SUMMARY_SECTION = re.compile(r"\b(?:summary|abstract|overview|key messages)\b", re.I)
_RESULT_SECTION = re.compile(r"\b(?:findings?|results?|discussion|conclusions?)\b", re.I)
_RISK_SECTION = re.compile(r"\b(?:risks?|challenges?|barriers?|limitations?)\b", re.I)
_OPPORTUNITY_SECTION = re.compile(r"\b(?:opportunit(?:y|ies)|recommendations?|outlook)\b", re.I)
_RISK_WORDS = frozenset(
    terms(
        "risk threat threatens shortage barrier danger concern failure delay loss missing hard poor"
    )
)
_OPPORTUNITY_WORDS = frozenset(
    terms("opportunity could potential benefit saving promising improve support enable")
)


class LocalProvider:
    name = "local"

    def analyse(self, document: Document) -> Analysis:
        body = [s for s in distinct(sentences(document.pages)) if len(s.text.split()) >= 6]
        # Footers and list items without a full stop count only when there is nothing better.
        body = [s for s in body if s.text.endswith((".", "!", "?"))] or body
        if not body:
            return Analysis(provider=self.name)
        scores = _centrality(body)

        def pick(pool: list[Sentence], limit: int) -> list[CitedText]:
            best = sorted(pool, key=lambda s: -scores[s])[:limit]
            ordered = sorted(best, key=lambda s: (s.page, s.start))
            return [CitedText(text=s.text, page=s.page, quote=s.text) for s in ordered]

        opening = [s for s in body if _SUMMARY_SECTION.search(s.section)]
        summary = pick(opening or [s for s in body if s.page <= 2], 3)
        used = {item.quote for item in summary}
        remaining = [s for s in body if s.text not in used]

        risks = _by_section_or_words(remaining, _RISK_SECTION, _RISK_WORDS)
        opportunities = _by_section_or_words(remaining, _OPPORTUNITY_SECTION, _OPPORTUNITY_WORDS)
        taken = {*risks, *opportunities}
        results = [s for s in remaining if _RESULT_SECTION.search(s.section)]
        findings = results or [s for s in remaining if s not in taken]
        return Analysis(
            summary=summary,
            findings=pick(findings, 5),
            risks=pick(risks, 3),
            opportunities=pick(opportunities, 3),
            provider=self.name,
        )

    def answer(self, question: str, hits: list[Hit]) -> Answer:
        """Quote the sentences that cover the question best, at most two from each report."""
        candidates: dict[tuple[str, int, str], tuple[float, Statement]] = {}
        for rank, hit in enumerate(hits):
            if hit.coverage < MIN_COVERAGE or hit.chunk.kind != "text":
                continue
            for start, end in sentence_spans(hit.chunk.text):
                sentence = hit.chunk.text[start:end]
                score = (
                    hit.sentence_coverage(sentence)
                    + (0.1 if quantities(sentence) else 0)
                    - rank * 0.01
                )
                statement = Statement(
                    text=sentence,
                    quote=sentence,
                    page=hit.chunk.page,
                    report_id=hit.chunk.report_id,
                )
                candidates.setdefault(
                    (statement.report_id, statement.page, sentence), (score, statement)
                )
        if not candidates:
            return Answer(provider=self.name)

        ranked = sorted(candidates.values(), key=lambda item: -item[0])
        best_score = ranked[0][0]
        per_report: Counter[str] = Counter()
        chosen = []
        for score, statement in ranked:
            earlier = per_report[statement.report_id]
            # A second sentence from the same report has to be nearly as good as the best one.
            if score < (0.75 if earlier else 0.5) * best_score or earlier == 2 or len(chosen) == 4:
                continue
            per_report[statement.report_id] += 1
            chosen.append(statement)
        return Answer(statements=chosen, provider=self.name)


def _centrality(body: list[Sentence]) -> dict[Sentence, float]:
    """Score sentences by how many of the report's frequent terms they hold, plus evidence cues."""
    frequency = Counter(term for s in body for term in set(terms(s.text)))
    scores = {}
    for s in body:
        found = set(terms(s.text))
        weight = sum(frequency[term] for term in found if frequency[term] > 1)
        score = weight / (len(found) + 5)
        score += 0.6 if quantities(s.text) else 0
        score += 0.4 if direction(s.text) else 0
        scores[s] = score
    return scores


def _by_section_or_words(
    body: list[Sentence], section: re.Pattern[str], words: frozenset[str]
) -> list[Sentence]:
    in_section = [s for s in body if section.search(s.section)]
    return in_section or [s for s in body if any(t.term in words for t in tokens(s.text))]
