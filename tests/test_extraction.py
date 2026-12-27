import io

import pdfplumber
import pytest
from reportlab.pdfgen.canvas import Canvas

from backend.demo.build import REPORTS, SOURCES
from backend.pipeline.chunk import MAX_WORDS, sentences, split
from backend.pipeline.extract import (
    MAX_IMAGE_SIDE,
    ExtractionError,
    Line,
    build_document,
    page_images,
    read_pdf,
)
from backend.pipeline.ocr import load_ocr
from backend.text import sentence_spans

DEMO_NAMES = sorted(path.stem for path in SOURCES.glob("*.md"))


def read(content: bytes):
    return build_document(read_pdf(content, max_pages=50), set(), fallback_title="Untitled")


@pytest.fixture(scope="module", params=DEMO_NAMES)
def demo_document(request):
    source = (SOURCES / f"{request.param}.md").read_text(encoding="utf-8")
    return source, read((REPORTS / f"{request.param}.pdf").read_bytes())


def test_all_source_text_survives_the_pdf(demo_document):
    """Also fails when a source was edited and the PDF was not built again."""
    source, document = demo_document
    extracted = " ".join(" ".join(page.text for page in document.pages).replace("|", " ").split())
    for block in source.split("\n\n"):
        text = block if block.startswith("|") else block.lstrip("# ")
        assert " ".join(text.replace("|", " ").split()) in extracted


def test_title_publisher_and_date_are_found(demo_document):
    source, document = demo_document
    title, publisher, published = source.split("\n\n")[:3]
    assert document.title == title.removeprefix("# ")
    assert document.publisher == publisher.removeprefix("Published by the ")
    assert document.published == published


def test_a_year_in_the_running_text_is_not_the_publication_date(pdf):
    text = "Ferry traffic increased by 12 percent between May 2039 and May 2040."
    assert read(pdf(f"# Title\n\nPublished by the Test Institute\n\n{text}")).published is None
    dated = read(pdf(f"# Title\n\nPublished by the Test Institute\n\n2041\n\n{text}"))
    assert dated.published == "2041"


def test_tables_keep_their_cells_and_caption(demo_document):
    source, document = demo_document
    expected = [
        [[cell.strip() for cell in line.strip("|").split("|")] for line in block.splitlines()]
        for block in source.split("\n\n")
        if block.startswith("|")
    ]
    tables = [table for page in document.pages for table in page.tables]
    assert expected
    assert [[table["header"], *table["rows"]] for table in tables] == expected
    for number, table in enumerate(tables, start=1):
        assert table["caption"].startswith(f"Table {number}. ")


def test_repeated_footer_is_removed(demo_document):
    _, document = demo_document
    assert not any("software demonstration" in page.text for page in document.pages)
    assert not any("Page 1" in page.text for page in document.pages)


def test_passages_match_the_page_text_exactly(demo_document):
    _, document = demo_document
    passages = split(document.pages)
    for item in [*passages, *sentences(document.pages)]:
        assert document.pages[item.page - 1].text[item.start : item.end] == item.text
    covered = " ".join(passage.text for passage in passages if passage.kind == "text")
    assert all(sentence.text in covered for sentence in sentences(document.pages))
    assert all(
        len(p.text.split()) <= MAX_WORDS or len(sentence_spans(p.text)) == 1
        for p in passages
        if p.kind == "text"
    )


def test_neighbouring_passages_share_one_sentence(pdf):
    body = " ".join(f"Sentence number {n} has exactly seven words." for n in range(40))
    passages = split(
        read(pdf(f"# Title\n\nPublished by the Test Institute\n\n## Part\n\n{body}")).pages
    )
    long = [p for p in passages if p.section == "Part"]
    assert len(long) > 2
    for first, second in zip(long, long[1:], strict=False):
        last_start, last_end = sentence_spans(first.text)[-1]
        if first.page == second.page:
            assert second.text.startswith(first.text[last_start:last_end])


def test_a_word_split_at_a_line_end_is_joined():
    lines = [Line("The measure-", 10, 20, 10), Line("ment was long-", 22, 32, 10)]
    lines += [Line("term and careful. A long-term plan.", 34, 44, 10)]
    raw = read_pdf(REPORTS.joinpath("venture-capital-monitor.pdf").read_bytes(), max_pages=5)[:1]
    raw[0].lines, raw[0].tables = lines, []
    [page] = build_document(raw, set(), fallback_title="x").pages
    assert page.text == "The measurement was long-term and careful. A long-term plan."


def test_damaged_and_oversized_files_are_refused(small_pdf):
    with pytest.raises(ExtractionError, match="could not be read"):
        read_pdf(b"%PDF-1.7 broken", max_pages=5)
    with pytest.raises(ExtractionError, match="limit is 0"):
        read_pdf(small_pdf, max_pages=0)


def test_sentences_do_not_break_at_abbreviations_or_decimals():
    text = "Costs fell by 1.9 percent, e.g. in Lindmere. Dr. Vale agreed. See No. 4 for details."
    parts = [text[start:end] for start, end in sentence_spans(text)]
    assert parts == [
        "Costs fell by 1.9 percent, e.g. in Lindmere.",
        "Dr. Vale agreed.",
        "See No. 4 for details.",
    ]


def scanned(name: str) -> bytes:
    """A copy of a demo report that holds only images of its pages."""
    with pdfplumber.open(REPORTS / f"{name}.pdf") as source:
        images = [page.to_image(resolution=150).original.convert("RGB") for page in source.pages]
    buffer = io.BytesIO()
    images[0].save(buffer, "PDF", save_all=True, append_images=images[1:], resolution=150)
    return buffer.getvalue()


def test_the_picture_of_a_huge_page_has_a_size_limit():
    buffer = io.BytesIO()
    canvas = Canvas(buffer, pagesize=(14_400, 7_200))
    canvas.showPage()
    canvas.save()
    [image] = page_images(buffer.getvalue(), [1])
    assert max(image.size) <= MAX_IMAGE_SIDE + 1


def test_ocr_reads_a_scanned_report():
    pytest.importorskip("rapidocr")
    ocr = load_ocr()
    content = scanned("venture-capital-monitor")
    raw = read_pdf(content, max_pages=5)
    assert all(not page.lines for page in raw)
    raw[0].lines = ocr.read(next(page_images(content, [1])))
    document = build_document(raw, {1, 2}, fallback_title="x")
    assert document.title == "Tri-Coast Venture Capital Monitor 2041/2042"
    assert "reached 1.92 billion crowns in 2042" in document.pages[0].text
    assert document.pages[0].ocr
