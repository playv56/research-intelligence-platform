"""Find the noun phrases a report keeps coming back to."""

import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from itertools import combinations, pairwise

from backend.pipeline.chunk import Sentence
from backend.text import DIRECTION_TERMS, Token, terms, tokens

# Words that are frequent next to a topic but are not part of its name.
_FILLER = frozenset(
    terms(
        """able according added allow already another average available began best better billion came
        close common compare cost could day days degree degrees different difficult early eight end
        enough every expect fewer figure five four general good great group hard high highest hour
        hours include kept large larger largest last later least less likely long longer longest low
        lowest made main make mean measure million minute month months most necessary need needed new
        next nine normal number offer offered often old part percent percentage period place point
        points possible ran recent relate relied result seven several shorter
        similar six slow small smaller start strong strongest study summer table take ten third
        thousand three time times took total true twice typical unit usual value week weeks winter work
        year years young january february march april may june july august september october november
        december"""
    )
)
_GAP = re.compile(r"[\s-]+")


@dataclass(frozen=True, slots=True)
class Topic:
    key: str
    """The stemmed terms, separated by spaces."""
    label: str


def extract_topics(
    sentences: list[Sentence], *, title: str = "", limit: int = 8
) -> tuple[list[Topic], list[Topic]]:
    """Return the topics of a report and the phrases it uses only once.

    A topic is a phrase of two or three words that occurs in at least two sentences. A phrase that
    occurs once can still become a topic when another report in the library uses it too.
    """
    counts: Counter[str] = Counter()
    labels: dict[str, Counter[str]] = defaultdict(Counter)
    names = set()
    for sentence in sentences:
        seen = {}
        for phrase in _phrases(sentence.text):
            seen.setdefault(phrase.key, phrase)
        for key, phrase in seen.items():
            counts[key] += 1
            labels[key][phrase.label] += 1
            if phrase.is_name:
                names.add(key)

    title_key = " ".join(terms(title))
    scores = {
        key: count * (1.5 if key in title_key else 1) * (2 if key.count(" ") == 2 else 1)
        for key, count in counts.items()
        if key not in names
    }
    ranked = [
        Topic(key, labels[key].most_common(1)[0][0])
        for key in sorted(scores, key=lambda item: (-scores[item], item))
    ]
    topics: list[Topic] = []
    taken: set[tuple[str, str]] = set()
    for topic in ranked:
        pairs = word_pairs(topic.key)
        if len(topics) < limit and counts[topic.key] > 1 and not pairs & taken:
            topics.append(topic)
            taken |= pairs
    return topics, [topic for topic in ranked if topic not in topics]


def word_pairs(topic_key: str) -> set[tuple[str, str]]:
    """Two topics with a pair in common are near duplicates: `collection rate`, `battery collection rate`."""
    return set(combinations(sorted(set(topic_key.split())), 2))


def contains(sentence: str, topic_key: str) -> bool:
    """True when the topic's words stand next to each other, with nothing but spaces between them."""
    wanted = topic_key.split()
    found = tokens(sentence)
    for index in range(len(found) - len(wanted) + 1):
        part = found[index : index + len(wanted)]
        if [token.term for token in part] == wanted and all(
            _GAP.fullmatch(sentence[left.end : right.start]) for left, right in pairwise(part)
        ):
            return True
    return False


@dataclass(frozen=True, slots=True)
class _Phrase:
    key: str
    label: str
    is_name: bool


def _phrases(text: str) -> list[_Phrase]:
    found: list[_Phrase] = []
    run: list[Token] = []
    previous_end = 0
    for token in [*tokens(text), None]:
        filler = token and (token.term in _FILLER or token.term in DIRECTION_TERMS)
        # A filler word still counts inside a compound such as "low-cost".
        if filler and "-" in (text[token.start - 1 : token.start], text[token.end : token.end + 1]):
            filler = False
        joined = token and _GAP.fullmatch(text[previous_end : token.start])
        if run and (not joined or filler or not token.term.isalpha()):
            found += _windows(text, run)
            run = []
        if token and not filler and token.term.isalpha():
            run.append(token)
        previous_end = token.end if token else 0
    return found


def _windows(text: str, run: list[Token]) -> list[_Phrase]:
    found = []
    for size in (2, 3):
        for index in range(len(run) - size + 1):
            part = run[index : index + size]
            start, end = part[0].start, part[-1].end
            splits_compound = text[start - 1 : start] == "-" or text[end : end + 1] == "-"
            if splits_compound or part[-1].term in _FILLER:
                continue
            is_name = any(token.start > 0 and text[token.start].isupper() for token in part)
            found.append(
                _Phrase(" ".join(token.term for token in part), text[start:end].lower(), is_name)
            )
    return found
