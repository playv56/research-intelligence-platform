"""Chat sessions, questions and suggested questions for the Copilot page."""

import random
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from backend.api.dependencies import ServicesDep, SessionDep
from backend.copilot import ALL, SUGGESTIONS, to_markdown
from backend.providers.base import Answer
from backend.providers.clients import ProviderError
from backend.providers.llm import LLMProvider
from backend.retrieval.insights import sources_differ
from backend.retrieval.search import search
from backend.storage.database import ChatMessage, ChatSession, Chunk, Report

router = APIRouter(prefix="/chat", tags=["chat"])

NEW_CHAT = "New strategic chat"


class ChatRequest(BaseModel):
    message: str = Field(min_length=3, max_length=500)
    session_id: str
    mode: Literal["pro", "flash"] = "pro"


class ChatReply(BaseModel):
    response: str


class SessionView(BaseModel):
    id: str
    title: str
    is_pinned: bool
    created_at: str


class SessionChange(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    is_pinned: bool | None = None


class MessageView(BaseModel):
    id: str
    role: str
    content: str
    timestamp: str


class Suggestion(BaseModel):
    text: str
    category: str
    tag: str


class Suggestions(BaseModel):
    suggestions: list[Suggestion]
    categories: list[str]
    ai_available: bool
    ai_used: bool


def _find(session: SessionDep, session_id: str) -> ChatSession:
    chat = session.get(ChatSession, session_id)
    if not chat:
        raise HTTPException(404, "Chat not found")
    return chat


@router.post("", response_model=ChatReply)
def send_message(body: ChatRequest, services: ServicesDep, session: SessionDep):
    chat_id = _find(session, body.session_id).id
    hits = search(session, body.message, limit=8, embedder=services.embedder)
    answer: Answer = services.provider.answer(body.message, hits)
    if body.mode == "flash":
        answer.statements = answer.statements[:1]
    ids = {item.report_id for item in answer.statements}
    reports = {r.id: r for r in session.scalars(select(Report).where(Report.id.in_(ids)))}
    reply = to_markdown(answer, reports, sources_differ(answer))
    session.add(ChatMessage(session_id=chat_id, role="user", content=body.message))
    session.flush()
    session.add(ChatMessage(session_id=chat_id, role="assistant", content=reply))
    session.commit()
    return {"response": reply}


@router.post("/sessions", response_model=SessionView)
def create_session(session: SessionDep):
    chat = ChatSession(title=NEW_CHAT)
    session.add(chat)
    session.commit()
    return _view(chat)


@router.get("/sessions", response_model=list[SessionView])
def list_sessions(session: SessionDep):
    newest_first = select(ChatSession).order_by(
        ChatSession.is_pinned.desc(), ChatSession.created_at.desc()
    )
    return [_view(chat) for chat in session.scalars(newest_first)]


@router.patch("/sessions/{session_id}", response_model=SessionView)
def change_session(session_id: str, body: SessionChange, session: SessionDep):
    chat = _find(session, session_id)
    for name, value in body.model_dump(exclude_none=True).items():
        setattr(chat, name, value)
    session.commit()
    return _view(chat)


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: str, session: SessionDep) -> None:
    session.delete(_find(session, session_id))
    session.commit()


@router.get("/sessions/{session_id}/messages", response_model=list[MessageView])
def list_messages(session_id: str, session: SessionDep):
    chat = _find(session, session_id)
    messages = session.scalars(
        select(ChatMessage).where(ChatMessage.session_id == chat.id).order_by(ChatMessage.id)
    )
    return [
        {"id": str(m.id), "role": m.role, "content": m.content, "timestamp": m.created_at}
        for m in messages
    ]


@router.get("/suggestions", response_model=Suggestions)
def suggest(
    services: ServicesDep,
    session: SessionDep,
    category: str = ALL,
    use_ai: bool = False,
):
    pool = [item for item in SUGGESTIONS if category in (ALL, item["category"])]
    chosen = random.sample(pool, min(4, len(pool)))
    provider = services.provider
    used = False
    if use_ai and isinstance(provider, LLMProvider):
        passages = list(session.scalars(select(Chunk.text).where(Chunk.kind == "text")))
        try:
            questions = provider.suggest(random.sample(passages, min(12, len(passages))))
        except ProviderError:
            questions = []
        if questions:
            chosen = [{"category": category, "tag": q.tag, "text": q.text} for q in questions]
            used = True
    return {
        "suggestions": chosen,
        "categories": [ALL, *dict.fromkeys(item["category"] for item in SUGGESTIONS)],
        "ai_available": isinstance(provider, LLMProvider),
        "ai_used": used,
    }


def _view(chat: ChatSession) -> dict:
    return {
        "id": chat.id,
        "title": chat.title,
        "is_pinned": chat.is_pinned,
        "created_at": chat.created_at,
    }
