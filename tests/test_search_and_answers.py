import math
import struct
from collections import Counter

import pytest

from backend.retrieval.search import embed_missing, search
from backend.storage.database import Chunk
from tests.conftest import upload

QUESTIONS = {
    "How large is the gap between innovation inputs and outputs?": "World Innovation Atlas",
    "how many accelerators are in use for computing capacity": "Compute and AI Review",
    "share of venture capital for deep technology": "Venture Capital Monitor",
    "How long does a patent application take?": "IP Framework Index",
    "managers who report a shortage of technicians": "Competitiveness Yearbook",
    "What share of articles had international partners?": "Research Output Tracker",
}
UNANSWERABLE = [
    "What is the capital of France?",
    "What is the population of Velmora?",
    "Who won the football championship?",
    "Is nuclear power safe?",
    "the of and",
]


def ask(client, question: str) -> dict:
    response = client.post("/api/ask", json={"question": question})
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.parametrize(("question", "title"), QUESTIONS.items())
def test_the_right_report_is_near_the_top(demo, question, title):
    results = demo.get("/api/search", params={"q": question}).json()
    assert any(title in result["report_title"] for result in results[:2])


def test_highlights_mark_the_query_words(demo):
    [best, *_] = demo.get("/api/search", params={"q": "patent application"}).json()
    marked = {best["text"][start:end].lower() for start, end in best["highlights"]}
    assert marked <= {"patent", "patents", "application", "applications"}
    assert "patent" in marked


def test_cover_lines_are_not_search_results(demo):
    results = demo.get("/api/search", params={"q": "venture capital"}).json()
    assert not any("Published by" in result["text"] for result in results)


def test_search_can_stay_inside_one_report(demo):
    reports = demo.get("/api/reports").json()
    report = next(r for r in reports if "Atlas" in r["title"])
    results = demo.get("/api/search", params={"q": "patents", "report_id": report["id"]}).json()
    assert results
    assert {result["report_id"] for result in results} == {report["id"]}


@pytest.mark.parametrize(
    "query", ['"', "roof* OR", "NEAR(roof, 2)", "terms:roof", "'; DROP TABLE", "%"]
)
def test_search_operators_are_treated_as_text(demo, query):
    assert demo.get("/api/search", params={"q": query}).status_code == 200


@pytest.mark.parametrize("question", QUESTIONS)
def test_every_citation_is_real_text_on_the_stated_page(demo, question):
    answer = ask(demo, question)
    assert answer["answered"]
    for statement in answer["statements"]:
        citation = statement["citation"]
        page = demo.get(f"/api/reports/{citation['report_id']}/pages/{citation['page']}").json()
        assert citation["quote"] in page["text"]
        assert page["report_title"] == citation["report_title"]


@pytest.mark.parametrize("question", UNANSWERABLE)
def test_questions_outside_the_library_get_no_answer(demo, question):
    answer = ask(demo, question)
    assert not answer["answered"]
    assert answer["statements"] == []


def test_sources_that_disagree_are_shown_together(demo):
    answer = ask(demo, "How large was venture investment in Velmora in 2042?")
    assert len({s["citation"]["report_id"] for s in answer["statements"]}) == 2
    assert "1.92 billion crowns" in answer["sources_differ"]
    assert "1.55 billion crowns" in answer["sources_differ"]


def test_sources_that_agree_get_no_warning(demo):
    answer = ask(demo, "What was research and development spending in Velmora in 2041?")
    assert len({s["citation"]["report_id"] for s in answer["statements"]}) > 1
    assert answer["sources_differ"] is None


def test_one_report_gives_at_most_two_sentences(demo):
    answer = ask(demo, "venture capital")
    counts = Counter(s["citation"]["report_id"] for s in answer["statements"])
    assert max(counts.values()) == 2


class LetterEmbedder:
    """Embeds a text by its letters. Enough to show that vectors are stored, compared and merged."""

    name = "letters"

    def embed(self, texts: list[str]) -> list[bytes]:
        return [struct.pack("26f", *self._vector(text)) for text in texts]

    def similarities(self, query: str, vectors: list[bytes]) -> list[float]:
        wanted = self._vector(query)
        return [
            sum(a * b for a, b in zip(wanted, struct.unpack("26f", v), strict=True))
            for v in vectors
        ]

    def _vector(self, text: str) -> list[float]:
        counts = [text.lower().count(chr(97 + n)) for n in range(26)]
        length = math.hypot(*counts) or 1
        return [count / length for count in counts]


def test_embeddings_are_merged_into_the_ranking(start, small_pdf):
    client = start()
    upload(client, small_pdf)
    embedder = LetterEmbedder()
    with client.app.state.services.sessions.begin() as session:
        total = session.query(Chunk).count()
        assert search(session, "zeppelin", embedder=embedder) == []
        embed_missing(session, embedder)
        # The word is in no passage, so these hits come from the vectors alone.
        assert len(search(session, "zeppelin", embedder=embedder)) == total

        # Vectors of two models cannot be compared, so a new model starts with none.
        embedder.name = "another model"
        assert search(session, "zeppelin", embedder=embedder) == []
        embed_missing(session, embedder)
        assert len(search(session, "zeppelin", embedder=embedder)) == total


def test_the_result_of_a_change_is_the_figure(demo):
    """The sentence says "from 26.0 percent in 2040 to 37.5 percent in 2041"."""
    report = next(r for r in demo.get("/api/reports").json() if r["title"].startswith("Compute"))
    figures = demo.get(f"/api/reports/{report['id']}").json()["figures"]
    assert "37.5 percent" in {figure["value"] for figure in figures}
    assert "26.0 percent" not in {figure["value"] for figure in figures}


def test_quoted_analysis_is_real_text(demo):
    for report in demo.get("/api/reports").json():
        detail = demo.get(f"/api/reports/{report['id']}").json()
        pages = {
            number: demo.get(f"/api/reports/{report['id']}/pages/{number}").json()["text"]
            for number in range(1, report["page_count"] + 1)
        }
        sections = ("summary", "findings", "risks", "opportunities", "figures")
        assert all(detail[name] for name in sections)
        for item in (item for name in sections for item in detail[name]):
            assert item["quote"] in pages[item["page"]]
        assert all(figure["value"] in figure["quote"] for figure in detail["figures"])
