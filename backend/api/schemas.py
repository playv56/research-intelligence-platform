"""Request and response shapes of the report, search and comparison endpoints."""

from pydantic import BaseModel, Field

from backend.providers.base import CitedText


class Status(BaseModel):
    provider: str
    search: str  # words, or words and meaning
    ocr: bool
    max_file_mb: int
    max_files_per_url: int
    stages: dict[str, str]
    demo_reports: int


class ReportSummary(BaseModel):
    id: str
    title: str
    publisher: str | None
    published: str | None
    page_count: int
    is_demo: bool
    added_at: str
    topics: list[str]


class Figure(BaseModel):
    value: str
    quote: str
    page: int


class Table(BaseModel):
    page: int
    caption: str | None
    header: list[str]
    rows: list[list[str]]


class RelatedReport(BaseModel):
    id: str
    title: str
    topics: list[str]


class ReportDetail(ReportSummary):
    filename: str
    source_url: str | None
    size_bytes: int
    analysed_by: str
    notice: str | None
    summary: list[CitedText]
    findings: list[CitedText]
    risks: list[CitedText]
    opportunities: list[CitedText]
    figures: list[Figure]
    tables: list[Table]
    related: list[RelatedReport]


class PageContent(BaseModel):
    report_id: str
    report_title: str
    number: int
    page_count: int
    text: str
    ocr: bool


class UrlRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2000)


class JobEvent(BaseModel):
    document: str
    stage: str
    status: str
    detail: str
    milliseconds: int


class JobView(BaseModel):
    id: str
    kind: str
    label: str
    status: str
    error: str | None
    events: list[JobEvent]
    report_ids: list[str]
    created_at: str


class SearchResult(BaseModel):
    report_id: str
    report_title: str
    page: int
    section: str
    kind: str
    text: str
    highlights: list[tuple[int, int]]


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=500)


class Citation(BaseModel):
    report_id: str
    report_title: str
    page: int
    quote: str


class AnswerStatement(BaseModel):
    text: str
    citation: Citation


class AnswerView(BaseModel):
    answered: bool
    statements: list[AnswerStatement]
    sources_differ: str | None
    """Why two of the quoted sources disagree, when they do."""
    provider: str
    notice: str | None


class Mention(BaseModel):
    report_id: str
    count: int
    page: int
    quote: str


class SharedTopic(BaseModel):
    label: str
    mentions: list[Mention]


class ClaimSide(BaseModel):
    report_id: str
    page: int
    quote: str


class ClaimPairView(BaseModel):
    verdict: str
    reason: str
    topic: str
    left: ClaimSide
    right: ClaimSide


class Comparison(BaseModel):
    topics: list[SharedTopic]
    pairs: list[ClaimPairView]


class Overview(Comparison):
    totals: dict[str, int]


class GraphNode(BaseModel):
    id: str
    kind: str
    label: str


class GraphLink(BaseModel):
    source: str
    target: str
    relation: str
    mentions: int
    page: int
    quote: str


class Graph(BaseModel):
    nodes: list[GraphNode]
    links: list[GraphLink]
    left_out: int
    """Names and topics that have fewer links than the ones shown."""
