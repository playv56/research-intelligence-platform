"""Read a PDF into pages of clean text with headings, paragraphs and tables."""

import io
import re
from collections import Counter
from collections.abc import Iterator
from dataclasses import dataclass, field
from typing import Protocol

import pdfplumber
from pdfplumber.page import Page as PdfPage
from PIL import Image

MAX_IMAGE_SIDE = 4000


class ExtractionError(Exception):
    """The file cannot be read as a PDF."""


@dataclass(slots=True)
class Line:
    text: str
    top: float
    bottom: float
    size: float
    bold: bool = False


@dataclass(slots=True)
class Block:
    """A run of page text. `page.text[start:end]` is always equal to the block text."""

    kind: str  # heading, text, table, caption (directly above a table) or cover (see below)
    start: int
    end: int


@dataclass(slots=True)
class PageText:
    number: int
    text: str = ""
    blocks: list[Block] = field(default_factory=list)
    tables: list[dict] = field(default_factory=list)
    ocr: bool = False


@dataclass(slots=True)
class Document:
    title: str
    publisher: str | None
    published: str | None
    pages: list[PageText]


class OcrEngine(Protocol):
    def read(self, image: Image.Image) -> list[Line]: ...


@dataclass(slots=True)
class RawPage:
    height: float
    lines: list[Line]
    tables: list[tuple[float, list[list[str]]]]


def read_pdf(content: bytes, *, max_pages: int) -> list[RawPage]:
    """Read the lines and tables of every page."""
    try:
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            if len(pdf.pages) > max_pages:
                raise ExtractionError(
                    f"The PDF has {len(pdf.pages)} pages. The limit is {max_pages}."
                )
            pages = []
            for page in pdf.pages:
                pages.append(_read_page(page))
                page.close()
            return pages
    except ExtractionError:
        raise
    except Exception as error:  # pdfminer raises many unrelated types for damaged files
        raise ExtractionError("The file could not be read as a PDF.") from error


def page_images(content: bytes, numbers: list[int]) -> Iterator[Image.Image]:
    """Pictures of the given pages, one at a time, because a long scan does not fit in memory."""
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for number in numbers:
            page = pdf.pages[number - 1]
            # A PDF page can be 5 metres wide. Its picture gets fewer dots per inch.
            resolution = min(200, MAX_IMAGE_SIDE * 72 / max(page.width, page.height))
            yield page.to_image(resolution=resolution).original
            page.close()


def _read_page(page: PdfPage) -> RawPage:
    tables = []
    for table in page.find_tables():
        rows = [[" ".join((cell or "").split()) for cell in row] for row in table.extract()]
        if len(rows) > 1 and len(rows[0]) > 1 and any(any(row) for row in rows):
            tables.append((table.bbox, rows))

    def outside_tables(item: dict) -> bool:
        middle = (item["top"] + item["bottom"]) / 2
        return not any(
            top <= middle <= bottom and x0 <= item["x0"] <= x1
            for (x0, top, x1, bottom), _ in tables
        )

    lines = []
    for line in page.filter(outside_tables).extract_text_lines():
        chars = [char for char in line["chars"] if char["text"].strip()]
        if chars:
            styles = Counter((round(char["size"], 1), char["fontname"]) for char in chars)
            size, font = styles.most_common(1)[0][0]
            text = " ".join(line["text"].split())
            lines.append(Line(text, line["top"], line["bottom"], size, "bold" in font.lower()))
    return RawPage(page.height, lines, [(bbox[1], rows) for bbox, rows in tables])


def build_document(
    raw_pages: list[RawPage], ocr_pages: set[int], *, fallback_title: str
) -> Document:
    """Turn raw lines into headings, paragraphs and tables with fixed positions."""
    _drop_running_lines(raw_pages)
    lines = [line for raw in raw_pages for line in raw.lines]
    sizes = Counter()
    for line in lines:
        sizes[line.size] += len(line.text)
    body_size = sizes.most_common(1)[0][0] if sizes else 0
    words = {word.lower() for line in lines for word in re.findall(r"[\w-]+", line.text)}

    pages = []
    for number, raw in enumerate(raw_pages, start=1):
        page = PageText(number, ocr=number in ocr_pages)
        pieces = [(top, "table", rows) for top, rows in raw.tables]
        for group in _group_lines(raw.lines):
            text = _join_lines([line.text for line in group], words)
            kind = "heading" if _is_heading(group[0], text, body_size) else "text"
            pieces.append((group[0].top, kind, text))
        for _, kind, content in sorted(pieces, key=lambda piece: piece[0]):
            if kind == "table":
                _add_table(page, content)
            else:
                _add_block(page, kind, content)
        pages.append(page)

    cover = _mark_cover_lines(pages[0]) if pages else ""
    publisher = _publisher(pages[0].text) if pages else None
    title = _title(raw_pages, body_size) or fallback_title
    return Document(title, publisher, _published(cover), pages)


def _mark_cover_lines(first_page: PageText) -> str:
    """Publisher, date and similar lines above the first paragraph are not running text.

    Returns the text above the first paragraph.
    """
    lines = []
    for block in first_page.blocks:
        if block.kind == "text":
            if first_page.text[block.start : block.end].endswith((".", "!", "?")):
                break
            lines.append(block)
    else:
        return first_page.text  # Without a full sentence, these lines are all the page has to say.
    for line in lines:
        line.kind = "cover"
    return first_page.text[: block.start]


def _add_block(page: PageText, kind: str, text: str) -> None:
    if page.text:
        page.text += "\n\n"
    start = len(page.text)
    page.text += text
    page.blocks.append(Block(kind, start, len(page.text)))


def _add_table(page: PageText, rows: list[list[str]]) -> None:
    caption = None
    if page.blocks and page.text.startswith("Table ", page.blocks[-1].start):
        page.blocks[-1].kind = "caption"
        caption = page.text[page.blocks[-1].start :]
    page.tables.append({"caption": caption, "header": rows[0], "rows": rows[1:]})
    _add_block(page, "table", "\n".join(" | ".join(row) for row in rows))


def _title(raw_pages: list[RawPage], body_size: float) -> str | None:
    """The largest text on the first page, if it is larger than the body text."""
    groups = _group_lines(raw_pages[0].lines) if raw_pages else []
    largest = max(groups, key=lambda group: group[0].size, default=None)
    if not largest or largest[0].size <= body_size:
        return None
    return " ".join(line.text for line in largest)


def _drop_running_lines(pages: list[RawPage]) -> None:
    """Remove headers and footers: the same line, ignoring numbers, at the edge of most pages."""

    def key(raw: RawPage, line: Line) -> tuple[str, int] | None:
        at_edge = line.top < raw.height * 0.08 or line.bottom > raw.height * 0.92
        place = round(100 * line.top / raw.height)
        return (re.sub(r"\d+", "#", line.text), place) if at_edge else None

    counts = Counter(k for raw in pages for k in {key(raw, line) for line in raw.lines} if k)
    repeated = {k for k, count in counts.items() if count > 1 and count > len(pages) / 2}
    for raw in pages:
        raw.lines = [line for line in raw.lines if key(raw, line) not in repeated]


def _is_heading(first_line: Line, text: str, body_size: float) -> bool:
    if len(text) > 200 or text.endswith((".", ":", ",")):
        return False
    return first_line.size >= body_size * 1.15 or first_line.bold


def _group_lines(lines: list[Line]) -> list[list[Line]]:
    groups: list[list[Line]] = []
    for line in sorted(lines, key=lambda item: item.top):
        previous = groups[-1][-1] if groups else None
        height = line.bottom - line.top
        if (
            previous
            and line.top - previous.bottom < height * 0.8
            and abs(line.size - previous.size) <= 0.2 * previous.size
            and line.bold == previous.bold
            and not re.match(r"[•▪●–-] ", line.text)
        ):
            groups[-1].append(line)
        else:
            groups.append([line])
    return groups


def _join_lines(lines: list[str], words: set[str]) -> str:
    text = lines[0]
    for line in lines[1:]:
        left = re.search(r"([^\W\d_]+)-$", text)
        right = re.match(r"([a-z]+)", line)
        if left and right:
            hyphenated = f"{left[1]}-{right[1]}".lower() in words
            text = (text if hyphenated else text[:-1]) + line
        else:
            text += " " + line
    return text


_MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December"
_ORGANISATION_WORD = "Institute|University|Council|Laboratory|Observatory|Centre|Center|Agency|Network|Association|Foundation"


def _publisher(first_page: str) -> str | None:
    match = re.search(r"^(?:Published|Prepared|Issued) by (?:the )?(.+)$", first_page, re.M)
    if match:
        return match[1].strip(" .")
    for line in first_page.split("\n\n")[:6]:
        if (
            len(line) < 90
            and re.search(rf"\b(?:{_ORGANISATION_WORD})\b", line)
            and not line.endswith(".")
        ):
            return line
    return None


def _published(cover: str) -> str | None:
    match = re.search(rf"\b(?:{_MONTHS}) (?:19|20)\d\d\b", cover) or re.search(
        r"\b(?:19|20)\d\d\b", cover
    )
    return match.group() if match else None
