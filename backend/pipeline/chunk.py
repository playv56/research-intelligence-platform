"""Split pages into overlapping passages that keep their exact position."""

from dataclasses import dataclass

from backend.pipeline.extract import PageText
from backend.text import sentence_spans

MAX_WORDS = 90


@dataclass(frozen=True, slots=True)
class Sentence:
    page: int
    start: int
    end: int
    text: str
    section: str


@dataclass(frozen=True, slots=True)
class Passage:
    page: int
    start: int
    end: int
    text: str
    kind: str
    section: str


def sentences(pages: list[PageText]) -> list[Sentence]:
    """Every sentence of running text, with the heading it stands under."""
    found, section = [], ""
    for page in pages:
        for block in page.blocks:
            text = page.text[block.start : block.end]
            if block.kind == "heading":
                section = text
            elif block.kind == "text":
                for start, end in sentence_spans(text):
                    found.append(
                        Sentence(
                            page.number,
                            block.start + start,
                            block.start + end,
                            text[start:end],
                            section,
                        )
                    )
    return found


def distinct(found: list[Sentence]) -> list[Sentence]:
    """The first occurrence of every sentence. Some reports repeat a sentence on several pages."""
    first: dict[str, Sentence] = {}
    for sentence in found:
        first.setdefault(sentence.text, sentence)
    return list(first.values())


def split(pages: list[PageText]) -> list[Passage]:
    """Group sentences into passages of up to MAX_WORDS words.

    A passage never crosses a page, a section or a table, so one page number is enough to cite it.
    Neighbouring passages share one sentence, so an answer that spans the border is still found.
    """
    passages = []
    group: list[Sentence] = []

    def close(*, carry: bool) -> None:
        nonlocal group
        first, last = group[0], group[-1]
        text = pages[first.page - 1].text[first.start : last.end]
        passages.append(Passage(first.page, first.start, last.end, text, "text", first.section))
        group = group[-1:] if carry and len(group) > 1 else []

    for sentence in sentences(pages):
        if group and not _continues(group[-1], sentence, pages):
            close(carry=False)
        elif group and sum(len(item.text.split()) for item in [*group, sentence]) > MAX_WORDS:
            close(carry=True)
        group.append(sentence)
    if group:
        close(carry=False)
    return sorted(passages + _tables(pages), key=lambda passage: (passage.page, passage.start))


def _continues(last: Sentence, following: Sentence, pages: list[PageText]) -> bool:
    if (last.page, last.section) != (following.page, following.section):
        return False
    return not pages[last.page - 1].text[last.end : following.start].strip()


def _tables(pages: list[PageText]) -> list[Passage]:
    found, section = [], ""
    for page in pages:
        for index, block in enumerate(page.blocks):
            if block.kind == "heading":
                section = page.text[block.start : block.end]
            if block.kind != "table":
                continue
            captioned = index > 0 and page.blocks[index - 1].kind == "caption"
            start = page.blocks[index - 1].start if captioned else block.start
            text = page.text[start : block.end]
            found.append(Passage(page.number, start, block.end, text, "table", section))
    return found
