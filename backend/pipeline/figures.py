"""Pick the numbers of a report that are worth showing on their own."""

import re

from backend.pipeline.chunk import Sentence, distinct
from backend.text import direction, quantities

_RESULTS = re.compile(r"summary|abstract|finding|result|conclusion", re.I)


def key_figures(sentences: list[Sentence], limit: int = 6) -> list[dict]:
    """One number from each sentence: sentences that report a change or a result come first."""
    ranked = []
    for position, sentence in enumerate(distinct(sentences)):
        found = quantities(sentence.text)
        if not found:
            continue
        # In "from 34 percent to 61 percent" the last number is the result.
        number = found[-1] if "from " in sentence.text[: found[0].start] else found[0]
        priority = 2 * bool(_RESULTS.search(sentence.section)) + bool(direction(sentence.text))
        ranked.append(
            (
                -priority,
                position,
                {"value": number.text, "quote": sentence.text, "page": sentence.page},
            )
        )
    best = sorted(ranked, key=lambda item: item[:2])[:limit]
    return [figure for _, position, figure in sorted(best, key=lambda item: item[1])]
