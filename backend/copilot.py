"""Turn an answer into the Markdown that the Copilot shows, and suggest questions."""

import re

from backend.providers.base import Answer
from backend.storage.database import Report

ALL = "All"

SUGGESTIONS = [
    {"category": category, "tag": tag, "text": text}
    for category, questions in {
        "World Innovation Atlas": [
            (
                "Innovation Gap",
                "How large is the gap between innovation inputs and outputs in Velmora?",
            ),
            ("Productivity", "How did labour productivity in Velmora grow in 2041?"),
            ("Digital Strengths", "How does Velmora rank for the use of digital services?"),
            ("Regional Benchmark", "Where do Ostrany and Caldrith rank in the Tri-Coast region?"),
        ],
        "AI & Supercomputing": [
            ("AI Compute", "How many accelerators does Velmora use for computing capacity?"),
            ("Local Model", "How did the open language model Tessel-20 score?"),
            ("AI Adoption", "What share of firms in Velmora use artificial intelligence?"),
            (
                "Industry Access",
                "How many accelerator hours went to projects led by industrial firms?",
            ),
        ],
        "Intellectual Property & Patents": [
            ("Patent Licensing", "What share of their patents do universities in Velmora license?"),
            ("Time to Grant", "How long does a patent application take in Velmora?"),
            ("IP Framework", "Where does Velmora rank for its intellectual property framework?"),
            ("Tax Incentives", "Why do tax incentives for income from patents score so low?"),
        ],
        "National R&D & Investment": [
            (
                "R&D Spending",
                "What was research and development spending in Velmora in 2041?",
            ),
            ("Researchers", "How many researchers per million people does Velmora have?"),
            ("Foreign Investment", "How much foreign direct investment reached Velmora in 2041?"),
            ("Technician Shortage", "How many managers report a shortage of technicians?"),
        ],
        "Startups & Deep Tech": [
            ("Venture Capital", "How large was venture investment in Velmora in 2042?"),
            ("Deep Tech Share", "What share of venture capital did deep technology receive?"),
            ("Lindmere Ecosystem", "What is the startup ecosystem of Lindmere worth?"),
            ("Founder Conditions", "How does Velmora rank for conditions for new businesses?"),
        ],
        "Universities & Research": [
            ("Top 100", "Where does Lindmere Institute of Technology rank among universities?"),
            ("Research Share", "How much did the research share of Velmora grow in one year?"),
            ("Partnerships", "What share of articles had international partners?"),
            ("Student Mobility", "What share of students in Velmora are international students?"),
        ],
    }.items()
    for tag, text in questions
]

NO_ANSWER = """### No answer in the library

The reports do not cover this question, so there is no answer to show. \
Try the words that a report would use, or pick one of the suggested questions."""

_MARKDOWN = re.compile(r"([\\`*_\[\]<>|#~])")


def plain(text: str) -> str:
    """Text from a report, escaped so that it cannot add formatting or hide where a link goes."""
    return _MARKDOWN.sub(r"\\\1", " ".join(text.split()))


def to_markdown(answer: Answer, reports: dict[str, Report], differ: str | None) -> str:
    if not answer.statements:
        return NO_ANSWER
    places = list(dict.fromkeys((item.report_id, item.page) for item in answer.statements))
    lines = ["### Evidence from the reports", ""]
    for item in answer.statements:
        number = places.index((item.report_id, item.page)) + 1
        lines.append(f"- {plain(item.text)} **({number})**")
        if item.text != item.quote:
            lines.append(f"  - Quote: “{plain(item.quote)}”")
    if differ:
        lines += ["", f"**The sources differ:** {plain(differ)}."]
    lines += ["", "#### Sources", ""]
    for number, (report_id, page) in enumerate(places, start=1):
        report = reports[report_id]
        link = f"[{plain(report.title)}, page {page}](/api/reports/{report_id}/file#page={page})"
        publisher = f" by {plain(report.publisher)}" if report.publisher else ""
        lines.append(f"{number}. {link}{publisher}")
    if answer.notice:
        lines += ["", f"**Notice:** {plain(answer.notice)}"]
    return "\n".join(lines)
