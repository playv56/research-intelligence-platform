"""What every provider has to offer, and the shapes they return."""

from typing import Protocol

from pydantic import BaseModel, Field

from backend.pipeline.extract import Document
from backend.retrieval.search import Hit


class CitedText(BaseModel):
    """A statement and the exact words on the page that support it."""

    text: str
    page: int
    quote: str


class Analysis(BaseModel):
    summary: list[CitedText] = Field(default_factory=list)
    findings: list[CitedText] = Field(default_factory=list)
    risks: list[CitedText] = Field(default_factory=list)
    opportunities: list[CitedText] = Field(default_factory=list)
    provider: str
    notice: str | None = None


class Statement(CitedText):
    report_id: str


class Answer(BaseModel):
    """An empty list of statements means that the library does not answer the question."""

    statements: list[Statement] = Field(default_factory=list)
    provider: str
    notice: str | None = None


class Provider(Protocol):
    name: str

    def analyse(self, document: Document) -> Analysis: ...

    def answer(self, question: str, hits: list[Hit]) -> Answer: ...
