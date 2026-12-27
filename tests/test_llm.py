"""The model is always a stand-in here. No test contacts a model service."""

import json

import pytest

from backend.demo.build import REPORTS
from backend.pipeline.extract import build_document, read_pdf
from backend.pipeline.runner import IncomingFile
from backend.providers.clients import CLIENTS, ProviderError
from backend.providers.llm import AnalysisDraft, AnswerDraft, LLMProvider, find_quote


class FakeClient:
    def __init__(self, reply: dict | Exception) -> None:
        self.reply = reply
        self.prompts: list[str] = []

    def complete(self, instructions, prompt, schema):
        self.prompts.append(prompt)
        if isinstance(self.reply, Exception):
            raise self.reply
        return schema.model_validate(self.reply)


@pytest.fixture
def document():
    content = (REPORTS / "compute-and-ai-review.pdf").read_bytes()
    return build_document(read_pdf(content, max_pages=5), set(), fallback_title="x")


def item(quote: str, page: int = 1) -> dict:
    return {"text": "A sentence by the model.", "page": page, "quote": quote}


def draft(**sections) -> dict:
    return {"summary": [], "findings": [], "risks": [], "opportunities": [], **sections}


def test_only_items_with_a_real_quote_are_kept(document):
    real = "The share of firms in Velmora that\nuse artificial intelligence rose from 26.0 percent"
    reply = draft(
        summary=[item(real), item("The share of firms in Velmora rose from 9 percent")],
        risks=[item("Electricity demand from data centres could double by 2046.", page=1)],
    )
    analysis = LLMProvider("test", FakeClient(reply)).analyse(document)
    assert analysis.provider == "test"
    [kept] = analysis.summary
    assert kept.quote == real.replace("\n", " ")
    # The model said page 1. The words are on page 2.
    assert analysis.risks[0].page == 2


@pytest.mark.parametrize(
    "reply",
    [
        draft(summary=[item("Invented words")]),
        ProviderError("Stopped."),
        ValueError("secret detail"),
    ],
)
def test_analysis_falls_back_to_the_local_rules(document, reply):
    analysis = LLMProvider("test", FakeClient(reply)).analyse(document)
    assert analysis.provider == "local"
    assert analysis.summary
    assert analysis.notice.endswith("The local rules were used instead.")
    assert "secret detail" not in analysis.notice


def test_a_long_report_is_cut_with_a_notice(document, monkeypatch):
    monkeypatch.setattr("backend.providers.llm.MAX_SOURCE_CHARACTERS", 100)
    client = FakeClient(
        draft(summary=[item("Velmora ranks 7th of 45 economies for computing capacity")])
    )
    analysis = LLMProvider("test", client).analyse(document)
    assert analysis.notice == "The model read the first 1 of 2 pages."
    assert '<page number="2">' not in client.prompts[0]


@pytest.fixture
def library(start):
    """A small library that answers with a stand-in model."""
    client = start()
    path = REPORTS / "compute-and-ai-review.pdf"
    services = client.app.state.services
    services.jobs.add_files("upload", path.name, [IncomingFile(path.name, path.read_bytes())])
    services.jobs.wait()

    def ask(reply) -> dict:
        services.provider = LLMProvider("test", FakeClient(reply))
        return client.post(
            "/api/ask", json={"question": "How does Velmora rank for computing capacity?"}
        ).json()

    return ask


def test_answers_keep_only_verified_statements(library):
    quote = "Velmora ranks 7th of 45 economies for computing capacity"
    statements = [{"text": "Yes, they do.", "passage": n, "quote": quote} for n in range(9)]
    answer = library({"answered": True, "statements": statements})
    assert answer["provider"] == "test"
    assert answer["statements"]
    assert all(s["citation"]["quote"] == quote for s in answer["statements"])
    assert len(answer["statements"]) < len(statements)


def test_the_model_can_say_that_there_is_no_answer(library):
    answer = library({"answered": False, "statements": []})
    assert not answer["answered"]
    assert answer["provider"] == "test"
    assert answer["notice"] is None


def test_a_failed_request_is_answered_by_the_local_rules(library):
    class Rejected(Exception):
        status_code = 401

    answer = library(Rejected("key abc"))
    assert answer["answered"]
    assert answer["provider"] == "local"
    assert answer["notice"].startswith("The model service rejected the API key.")
    assert "abc" not in str(answer)


def test_find_quote_ignores_only_white_space():
    source = "Costs fell by 4 percent (net)* in 2040."
    assert find_quote("fell  by 4\npercent (net)*", source) == "fell by 4 percent (net)*"
    assert find_quote("fell by percent (net)* in", source) is None
    assert find_quote("fell by 5 percent (net)*", source) is None


@pytest.mark.parametrize("quote", ["", " ", "4 percent", "Costs fell by 4"])
def test_a_quote_of_a_few_words_proves_nothing(quote):
    assert find_quote(quote, "Costs fell by 4 percent (net)* in 2040.") is None


REPLY = {"answered": True, "statements": [{"text": "Yes.", "passage": 1, "quote": "It is."}]}
WIRE_FORMATS = {
    "anthropic": (
        "/v1/messages",
        {
            "id": "msg_1",
            "type": "message",
            "role": "assistant",
            "model": "test-model",
            "content": [{"type": "text", "text": json.dumps(REPLY)}],
            "stop_reason": "end_turn",
            "stop_sequence": None,
            "usage": {"input_tokens": 1, "output_tokens": 1},
        },
    ),
    "openai": (
        "/v1/responses",
        {
            "id": "resp_1",
            "object": "response",
            "created_at": 0,
            "status": "completed",
            "model": "test-model",
            "output": [
                {
                    "id": "msg_1",
                    "type": "message",
                    "role": "assistant",
                    "status": "completed",
                    "content": [
                        {"type": "output_text", "text": json.dumps(REPLY), "annotations": []}
                    ],
                }
            ],
            "parallel_tool_calls": False,
            "tool_choice": "auto",
            "tools": [],
        },
    ),
    "gemini": (
        "/v1/models/test-model:generateContent",
        {
            "candidates": [
                {
                    "content": {"role": "model", "parts": [{"text": json.dumps(REPLY)}]},
                    "finishReason": "STOP",
                }
            ]
        },
    ),
}


@pytest.mark.parametrize("name", CLIENTS)
def test_each_sdk_sends_the_schema_and_reads_the_reply(name, web):
    """The real SDK talks to a server on this computer that answers in the service's format."""
    pages, port, _ = web
    path, body = WIRE_FORMATS[name]
    pages[path] = (200, {"Content-Type": "application/json"}, json.dumps(body).encode())
    base_url = f"http://127.0.0.1:{port}" + ("/v1" if name == "openai" else "")
    client = CLIENTS[name]("not-a-real-key", "test-model", base_url=base_url)

    reply = client.complete("Instructions", "Prompt", AnswerDraft)
    assert reply == AnswerDraft.model_validate(REPLY)
    sent = web.posted[-1]
    assert "answered" in json.dumps(sent)
    assert "Prompt" in json.dumps(sent)
    assert "Instructions" in json.dumps(sent)

    pages[path] = (401, {"Content-Type": "application/json"}, b'{"error": {"message": "bad key"}}')
    result = LLMProvider(name, client).answer("Question?", [])
    assert result.statements == []
    with pytest.raises(ProviderError, match="rejected the API key"):
        LLMProvider(name, client)._complete("Instructions", "Prompt", AnalysisDraft)
