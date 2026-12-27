"""Shared text processing: one definition of a term, a sentence and a quantity.

The index, the answers, the topics and the comparison all use these functions, so a word that
matches in one place matches in every other place.
"""

import re
from dataclasses import dataclass
from functools import lru_cache

import snowballstemmer

_stemmer = snowballstemmer.stemmer("english")
_WORD = re.compile(r"[^\W_]+(?:'[a-z]+)?")

STOPWORDS = frozenset(
    """
    a about above after again against all almost also although always am among an and any are as
    at be because been before being below between both but by can could did do does doing down
    during each either else even ever every few for from further had has have having he her here
    hers him his how i if in into is it its itself just less like many may me might more most
    much must my neither no nor not now of off often on once one only or other our out over own
    per quite rather same shall she should since so some still such than that the their them
    then there these they this those through to too two under until up upon us very was we were
    what when where whether which while who whom whose why will with within without would yet
    you your affect affected affects change changed changes compare compared describe explain
    find found give happen happened happens know mention mentioned mentions report reported
    reports say says said show showed shows tell useful using used use uses
    """.split()
)


@dataclass(frozen=True, slots=True)
class Token:
    term: str
    start: int
    end: int


@lru_cache(maxsize=50_000)
def _stem(word: str) -> str:
    return _stemmer.stemWord(word)


@lru_cache(maxsize=10_000)
def tokens(text: str) -> tuple[Token, ...]:
    """Stemmed words with their position, without stop words.

    The result is kept, because linking a report looks at the same sentence for many topics.
    """
    found = []
    for match in _WORD.finditer(text):
        word = match.group().lower().removesuffix("'s")
        if word not in STOPWORDS:
            found.append(Token(_stem(word), match.start(), match.end()))
    return tuple(found)


def terms(text: str) -> list[str]:
    return [token.term for token in tokens(text)]


def counted(number: int, noun: str) -> str:
    return f"{number:,} {noun}" if number == 1 else f"{number:,} {noun}s"


_SENTENCE_END = re.compile(r"[.!?][\"')\]]*(?=\s+[\"'(\[]?[A-Z0-9])|\n\n")
_ABBREVIATION = re.compile(
    r"(?:\b(?:e\.g|i\.e|etc|vs|approx|Dr|Mr|Mrs|Ms|Prof|No|Fig|Figs|Vol|St|al)|\b[A-Z])\.$"
)


def sentence_spans(text: str) -> list[tuple[int, int]]:
    """Start and end of every sentence. Text between spans is only white space."""
    spans, start = [], 0
    for match in _SENTENCE_END.finditer(text):
        if match.group() != "\n\n" and _ABBREVIATION.search(text[start : match.end()]):
            continue
        spans.append((start, match.end()))
        start = match.end()
    spans.append((start, len(text)))
    trimmed = []
    for begin, end in spans:
        piece = text[begin:end]
        if piece.strip():
            begin += len(piece) - len(piece.lstrip())
            trimmed.append((begin, begin + len(piece.strip())))
    return trimmed


_UNITS = (
    r"%|percentage points?|per ?cent|percent|degrees?|weeks?|days?|hours?|minutes?|months?|years?"
    r"|tonnes?|kilograms?|kg|kilometres?|km|metres?|litres?|kWh|MWh|GWh|MW|GW"
    r"|crowns?(?: per [a-z]+(?: metre)?)?|dollars?|euros?|pounds?"
)
_QUANTITY = re.compile(
    rf"(?P<number>(?:(?<!\S)[-\u2212])?(?:\d{{1,3}}(?:,\d{{3}})+|\d+)(?:\.\d+)?)"
    rf"(?P<scale> (?:thousand|million|billion))?(?: ?(?P<unit>{_UNITS}))?(?![\w%])"
)
_SCALE = {"thousand": 1e3, "million": 1e6, "billion": 1e9}
_CHANGE_BEFORE = re.compile(r"\bby (?:about |around |almost |nearly |over |up to )?$", re.I)
_CHANGE_AFTER = re.compile(r"^ (?:less|more|lower|higher|cheaper|fewer|increase|decrease)\b", re.I)


@dataclass(frozen=True, slots=True)
class Quantity:
    text: str
    value: float
    unit: str
    is_change: bool
    start: int


def quantities(sentence: str) -> list[Quantity]:
    """Numbers that carry a unit or a scale. Plain years and counts are left out."""
    found = []
    for match in _QUANTITY.finditer(sentence):
        unit = (match["unit"] or "").lower()
        if not unit and not match["scale"]:
            continue
        value = float(match["number"].replace(",", "").replace("\u2212", "-"))
        value *= _SCALE.get((match["scale"] or "").strip(), 1)
        unit = "percent" if unit in {"%", "per cent"} else unit
        before, after = sentence[: match.start()], sentence[match.end() :]
        change = bool(_CHANGE_BEFORE.search(before) or _CHANGE_AFTER.match(after))
        unit = re.sub(
            r"^(\w+?)s\b", r"\1", unit
        )  # weeks -> week, crowns per tonne -> crown per tonne
        found.append(Quantity(match.group(), value, unit, change, match.start()))
    return found


_UP = frozenset(terms("rise rose risen grow grew grown increase improve raise gain higher double"))
_DOWN = frozenset(terms("fall fell fallen drop decline decrease reduce lower shrank lost cut"))
DIRECTION_TERMS = _UP | _DOWN


def direction(sentence: str) -> int:
    """1 when the first change word means up, -1 when it means down, 0 when there is none."""
    for token in tokens(sentence):
        if token.term in _UP:
            return 1
        if token.term in _DOWN:
            return -1
    return 0
