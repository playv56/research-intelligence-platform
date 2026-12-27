"""Build the demo PDF files from the Markdown sources.

Run it with `python -m backend.demo.build` after editing a file in `sources/`.
"""

from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

SOURCES = Path(__file__).parent / "sources"
REPORTS = Path(__file__).parent / "reports"
FOOTER = "Fictional report written for a software demonstration"

BODY = ParagraphStyle("body", fontName="Helvetica", fontSize=10.5, leading=16, spaceAfter=9)
TITLE = ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=21, leading=27, spaceAfter=10)
HEADING = ParagraphStyle(
    "heading", fontName="Helvetica-Bold", fontSize=13.5, leading=18, spaceBefore=12, spaceAfter=7
)
CELL = ParagraphStyle("cell", parent=BODY, fontSize=9.5, leading=12, spaceAfter=0)
CELL_HEAD = ParagraphStyle("cell-head", parent=CELL, fontName="Helvetica-Bold")
GRID = TableStyle(
    [
        ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor("#8a94a6")),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eef1f6")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]
)


def _table(lines: list[str], width: float) -> Table:
    rows = [[cell.strip() for cell in line.strip().strip("|").split("|")] for line in lines]
    styled = [
        [Paragraph(cell, CELL_HEAD if index == 0 else CELL) for cell in row]
        for index, row in enumerate(rows)
    ]
    return Table(styled, colWidths=[width / len(rows[0])] * len(rows[0]), style=GRID, repeatRows=1)


def _footer(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#5b6474"))
    canvas.drawString(doc.leftMargin, 12 * mm, FOOTER)
    canvas.drawRightString(A4[0] - doc.rightMargin, 12 * mm, f"Page {canvas.getPageNumber()}")
    canvas.restoreState()


def build_pdf(source: Path, target: Path) -> None:
    blocks = [block.strip() for block in source.read_text(encoding="utf-8").split("\n\n")]
    title = blocks[0].removeprefix("# ")
    publisher = next(b for b in blocks if b.startswith("Published by")).removeprefix(
        "Published by the "
    )
    doc = SimpleDocTemplate(
        str(target),
        pagesize=A4,
        leftMargin=24 * mm,
        rightMargin=24 * mm,
        topMargin=22 * mm,
        bottomMargin=24 * mm,
        title=title,
        author=publisher,
        subject=FOOTER,
        invariant=1,  # no timestamps, so rebuilding an unchanged source gives the same file
    )
    story = []
    for block in blocks:
        if block.startswith("# "):
            story.append(Paragraph(title, TITLE))
        elif block.startswith("## "):
            story.append(Paragraph(block.removeprefix("## "), HEADING))
        elif block.startswith("|"):
            story += [_table(block.splitlines(), doc.width), Spacer(1, 10)]
        else:
            story.append(Paragraph(" ".join(block.split()), BODY))
    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)


def main() -> None:
    REPORTS.mkdir(exist_ok=True)
    for source in sorted(SOURCES.glob("*.md")):
        target = REPORTS / f"{source.stem}.pdf"
        build_pdf(source, target)
        print(f"{target.name}: {target.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
