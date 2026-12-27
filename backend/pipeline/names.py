"""Find names of organisations and places with patterns. No language model is needed."""

import re
from collections import Counter

_WORD = r"[A-Z][\w'-]+"
_KEYWORD = (
    "Institute|University|Council|Laboratory|Observatory|Centre|Center|Agency|Network|Association"
    "|Foundation|Commission|Authority|Consortium"
)
_ORGANISATION = re.compile(
    rf"(?:{_WORD} )*(?:{_KEYWORD})(?: (?:for|of|on)(?: the)? {_WORD}(?:(?: and)? {_WORD})*)?"
)
_PLACE_AFTER = re.compile(
    rf"\b(?:in|across|near|within|throughout|between|around|and)(?: the)? ({_WORD}(?: {_WORD}){{0,2}})"
)
_NOT_PLACES = re.compile(
    r"^(?:January|February|March|April|May|June|July|August|September|October|November|December"
    r"|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Table|Figure|Section|Appendix|Chapter)\b"
)


def organisations(text: str) -> list[str]:
    """Names such as `Quill Bay Marine Observatory`. A single word is too vague to be a name."""
    found = (match.group().removeprefix("The ") for match in _ORGANISATION.finditer(text))
    return list(dict.fromkeys(name for name in found if " " in name))


def places(text: str) -> list[str]:
    """Capitalised names that follow a word such as `in` or `across` at least once, and occur twice."""
    for name in organisations(text):
        text = text.replace(name, " ")
    candidates = dict.fromkeys(
        name for name in _PLACE_AFTER.findall(text) if not _NOT_PLACES.match(name)
    )
    counts = Counter(
        {name: len(re.findall(rf"\b{re.escape(name)}\b", text)) for name in candidates}
    )
    return [name for name, count in counts.most_common() if count > 1]
