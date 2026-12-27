"""Decide whether two sentences from different reports agree or differ.

The rules are deliberately narrow. Two sentences are compared only when they share most of their
words, and a verdict needs either two numbers of the same kind or two change words. Everything else
is left without a verdict.
"""

import re
from dataclasses import dataclass

from backend.text import DIRECTION_TERMS, Quantity, direction, quantities, terms

MIN_SHARED_TERMS = 3
MIN_SIMILARITY = 0.5
# Unrelated figures differ by chance, so a difference needs a closer match in wording.
MIN_SIMILARITY_FOR_DIFFERENCE = 0.65
NUMBER_TOLERANCE = 0.10


@dataclass(frozen=True, slots=True)
class Verdict:
    kind: str  # agreement or difference
    reason: str
    similarity: float


def similarity(left: str, right: str) -> float:
    """Shared terms divided by the terms of the shorter sentence. Numbers and change words are ignored."""
    a, b = _subject(left), _subject(right)
    shared = len(a & b)
    return shared / min(len(a), len(b)) if shared >= MIN_SHARED_TERMS else 0.0


def judge(left: str, right: str) -> Verdict | None:
    score = similarity(left, right)
    if score < MIN_SIMILARITY:
        return None
    directions = direction(left), direction(right)
    opposite = directions in {(1, -1), (-1, 1)}
    first, second = _comparable(left, right)
    if first and second:
        reason = f"{first.text} and {second.text}"
        larger = max(abs(first.value), abs(second.value))
        close = abs(first.value - second.value) <= NUMBER_TOLERANCE * larger
        agree = close and not (first.is_change and opposite)
    elif opposite:
        reason, agree = "One reports an increase, the other a decrease", False
    elif directions[0] and directions[0] == directions[1]:
        reason = f"Both report {'an increase' if directions[0] > 0 else 'a decrease'}"
        agree = True
    else:
        return None
    if agree:
        return Verdict("agreement", reason, score)
    return Verdict("difference", reason, score) if score >= MIN_SIMILARITY_FOR_DIFFERENCE else None


def _subject(sentence: str) -> set[str]:
    return {
        term for term in terms(sentence) if term not in DIRECTION_TERMS and not term[0].isdigit()
    }


def _comparable(left: str, right: str) -> tuple[Quantity | None, Quantity | None]:
    """The first pair of numbers with the same unit and the same role (a level or a change)."""
    others = _headline_numbers(right)
    for key, quantity in _headline_numbers(left).items():
        if key in others:
            return quantity, others[key]
    return None, None


def _headline_numbers(sentence: str) -> dict[tuple[str, bool], Quantity]:
    """One number for each unit and role. In "from 34 percent to 61 percent" that is 61 percent."""
    chosen: dict[tuple[str, bool], Quantity] = {}
    for quantity in quantities(sentence):
        key = (quantity.unit, quantity.is_change)
        before = sentence[: quantity.start]
        if key not in chosen or (re.search(r"\bto $", before) and re.search(r"\bfrom \d", before)):
            chosen[key] = quantity
    return chosen
