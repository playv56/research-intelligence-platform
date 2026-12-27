"""SQLite connection and tables."""

from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from sqlalchemy import JSON, Engine, ForeignKey, UniqueConstraint, create_engine, event, text
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
    relationship,
    sessionmaker,
)

SessionFactory = Callable[[], Session]


def new_id() -> str:
    return uuid4().hex


def now() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


class Base(DeclarativeBase):
    type_annotation_map = {dict: JSON, list: JSON}


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(primary_key=True, default=new_id)
    title: Mapped[str]
    publisher: Mapped[str | None]
    published: Mapped[str | None]
    filename: Mapped[str]
    source_url: Mapped[str | None]
    sha256: Mapped[str] = mapped_column(unique=True)
    size_bytes: Mapped[int]
    is_demo: Mapped[bool]
    added_at: Mapped[str] = mapped_column(default=now)
    analysis: Mapped[dict]

    pages: Mapped[list["Page"]] = relationship(order_by="Page.number", passive_deletes="all")
    chunks: Mapped[list["Chunk"]] = relationship(order_by="Chunk.id", passive_deletes="all")


class Page(Base):
    __tablename__ = "pages"

    id: Mapped[int] = mapped_column(primary_key=True)
    report_id: Mapped[str] = mapped_column(ForeignKey("reports.id", ondelete="CASCADE"), index=True)
    number: Mapped[int]
    text: Mapped[str]
    tables: Mapped[list]
    ocr: Mapped[bool]


class Chunk(Base):
    """A passage of one page: `page.text[start:end]`."""

    __tablename__ = "chunks"

    id: Mapped[int] = mapped_column(primary_key=True)
    report_id: Mapped[str] = mapped_column(ForeignKey("reports.id", ondelete="CASCADE"), index=True)
    page: Mapped[int]
    start: Mapped[int]
    end: Mapped[int]
    text: Mapped[str]
    kind: Mapped[str]  # text or table
    section: Mapped[str]
    embedding: Mapped[bytes | None]
    embedding_model: Mapped[str | None]


class Node(Base):
    """An organisation, place or topic in the knowledge graph."""

    __tablename__ = "nodes"
    __table_args__ = (UniqueConstraint("kind", "key"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str]
    key: Mapped[str]
    label: Mapped[str]


class Edge(Base):
    """A link from a report to another node, with the sentence that supports it."""

    __tablename__ = "edges"
    __table_args__ = (UniqueConstraint("report_id", "node_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    relation: Mapped[str]  # published by, mentions, covers or discusses
    report_id: Mapped[str] = mapped_column(ForeignKey("reports.id", ondelete="CASCADE"), index=True)
    node_id: Mapped[int] = mapped_column(ForeignKey("nodes.id", ondelete="CASCADE"), index=True)
    mentions: Mapped[int]
    page: Mapped[int]
    quote: Mapped[str]

    node: Mapped[Node] = relationship()


class ClaimPair(Base):
    """Two sentences from different reports that agree or differ about the same topic."""

    __tablename__ = "claim_pairs"
    __table_args__ = (UniqueConstraint("left_report", "left_quote", "right_report", "right_quote"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    verdict: Mapped[str]  # agreement or difference
    reason: Mapped[str]
    similarity: Mapped[float]
    topic: Mapped[str]
    left_report: Mapped[str] = mapped_column(
        ForeignKey("reports.id", ondelete="CASCADE"), index=True
    )
    left_page: Mapped[int]
    left_quote: Mapped[str]
    right_report: Mapped[str] = mapped_column(
        ForeignKey("reports.id", ondelete="CASCADE"), index=True
    )
    right_page: Mapped[int]
    right_quote: Mapped[str]


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[str] = mapped_column(primary_key=True, default=new_id)
    kind: Mapped[str]  # demo, upload or url
    label: Mapped[str]
    status: Mapped[str] = mapped_column(default="queued")  # queued, running, done or failed
    error: Mapped[str | None]
    events: Mapped[list] = mapped_column(default=list)
    report_ids: Mapped[list] = mapped_column(default=list)
    created_at: Mapped[str] = mapped_column(default=now)


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id: Mapped[str] = mapped_column(primary_key=True, default=new_id)
    title: Mapped[str]
    is_pinned: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[str] = mapped_column(default=now)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[str] = mapped_column(
        ForeignKey("chat_sessions.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str]  # user or assistant
    content: Mapped[str]
    created_at: Mapped[str] = mapped_column(default=now)


def open_database(path: Path) -> tuple[Engine, SessionFactory]:
    path.parent.mkdir(parents=True, exist_ok=True)
    # A write waits this many seconds for the end of another one, such as a long report being linked.
    engine = create_engine(f"sqlite:///{path.as_posix()}", connect_args={"timeout": 30})

    @event.listens_for(engine, "connect")
    def configure(connection, _record) -> None:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA journal_mode = WAL")

    Base.metadata.create_all(engine)
    with engine.begin() as connection:
        # The rows hold stemmed terms, so FTS5 only has to split on spaces.
        connection.execute(text("CREATE VIRTUAL TABLE IF NOT EXISTS chunk_index USING fts5(terms)"))
    return engine, sessionmaker(engine, expire_on_commit=False)
