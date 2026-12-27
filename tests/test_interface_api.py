"""The endpoints behind the library, document, Copilot and settings pages."""

import pytest

from backend.copilot import SUGGESTIONS
from backend.demo.build import REPORTS
from backend.providers.base import Answer, Statement
from backend.providers.llm import LLMProvider
from tests.conftest import upload


def new_chat(client) -> str:
    return client.post("/api/chat/sessions").json()["id"]


def send(client, message: str, **fields) -> str:
    body = {"message": message, "session_id": new_chat(client), **fields}
    response = client.post("/api/chat", json=body)
    assert response.status_code == 200, response.text
    return response.json()["response"]


def test_library_cards_have_every_field_of_the_page(demo):
    cards = demo.get("/api/library").json()["reports"]
    assert {card["id"] for card in cards} == {path.stem for path in REPORTS.glob("*.pdf")}
    for card in cards:
        assert card["is_demo"]
        assert card["title"] and card["organization"] and card["summary"]
        assert demo.get(card["file_url"]).headers["content-type"] == "application/pdf"
        kinds = {section["section_type"] for section in card["sections"]}
        assert kinds == {"bullet_points", "metrics_grid"}


def test_documents_list_the_files(demo):
    result = demo.get("/api/documents").json()
    assert result["total"] == len(result["documents"]) == len(list(REPORTS.glob("*.pdf")))
    for document in result["documents"]:
        assert document["is_protected"]
        size = (REPORTS / document["filename"]).stat().st_size
        assert document["file_size_bytes"] == size
        assert demo.get(document["view_url"]).headers["content-disposition"].startswith("inline")
        download = demo.get(document["download_url"])
        assert download.headers["content-disposition"].startswith("attachment")
        assert len(download.content) == size


def test_an_added_report_can_be_deleted_and_has_no_address_to_check(start, small_pdf):
    client = start()
    [report_id] = upload(client, small_pdf)["report_ids"]
    [card] = client.get("/api/library").json()["reports"]
    assert not card["is_demo"]
    assert card["domain"] == "Uploaded file"
    message = client.post(f"/api/reports/{report_id}/check-updates").json()["message"]
    assert "no address" in message
    assert client.delete(f"/api/reports/{report_id}").status_code == 204
    assert client.get("/api/documents").json() == {"documents": [], "total": 0}


@pytest.mark.parametrize("question", [item["text"] for item in SUGGESTIONS])
def test_every_suggested_question_has_an_answer_with_a_source(demo, question):
    reply = send(demo, question)
    assert "#### Sources" in reply
    assert "/file#page=" in reply


def test_the_short_mode_gives_one_sentence(demo):
    question = "How large was venture investment in Velmora in 2042?"
    assert send(demo, question).count("\n- ") == 2
    assert send(demo, question, mode="flash").count("\n- ") == 1


def test_the_copilot_says_when_sources_differ_and_when_there_is_no_answer(demo):
    differ = send(demo, "How large was venture investment in Velmora in 2042?")
    assert "**The sources differ:** 1.92 billion crowns and 1.55 billion crowns." in differ
    assert "No answer in the library" in send(demo, "Who won the football championship?")


def test_text_from_a_report_cannot_add_links(start, small_pdf, monkeypatch):
    client = start()
    [report_id] = upload(client, small_pdf)["report_ids"]
    text = "[click](https://attacker.example) <b>now</b>"
    answer = Answer(
        statements=[Statement(text=text, page=1, quote=text, report_id=report_id)], provider="local"
    )
    monkeypatch.setattr(client.app.state.services.provider, "answer", lambda *_: answer)
    assert r"\[click\](https://attacker.example) \<b\>now\</b\>" in send(client, "any question")


def test_chats_are_kept_renamed_pinned_and_deleted(start):
    client = start()
    first, second = new_chat(client), new_chat(client)
    client.post("/api/chat", json={"message": "A question", "session_id": first})
    messages = client.get(f"/api/chat/sessions/{first}/messages").json()
    assert [message["role"] for message in messages] == ["user", "assistant"]

    change = {"title": "Patents", "is_pinned": True}
    client.patch(f"/api/chat/sessions/{second}", json=change)
    [top, _] = client.get("/api/chat/sessions").json()
    assert (top["id"], top["title"], top["is_pinned"]) == (second, "Patents", True)

    assert client.delete(f"/api/chat/sessions/{first}").status_code == 204
    assert client.get(f"/api/chat/sessions/{first}/messages").status_code == 404
    assert len(client.get("/api/chat/sessions").json()) == 1


def test_suggestions_follow_the_category(demo):
    result = demo.get("/api/chat/suggestions", params={"category": "AI & Supercomputing"}).json()
    assert {item["category"] for item in result["suggestions"]} == {"AI & Supercomputing"}
    assert result["categories"][0] == "All"
    assert not result["ai_available"]
    assert not demo.get("/api/chat/suggestions?use_ai=true").json()["ai_used"]


def test_settings_never_return_a_key(start):
    client = start()
    body = {"provider": "openai", "model": "", "keys": {"openai": "not-a-real-key"}}
    refused = client.post("/api/settings", json=body)
    assert refused.status_code == 422
    assert client.get("/api/settings").json()["provider"] == ""

    accepted = client.post("/api/settings", json={**body, "model": "test-model"})
    assert accepted.status_code == 200
    assert accepted.json()["has_key"] == {"gemini": False, "openai": True, "anthropic": False}
    assert "not-a-real-key" not in accepted.text
    assert isinstance(client.app.state.services.provider, LLMProvider)

    back = client.post("/api/settings", json={"provider": "", "model": "", "follow_links": False})
    assert back.json()["provider"] == ""
    assert not back.json()["follow_links"]
    assert client.app.state.services.provider.name == "local"
