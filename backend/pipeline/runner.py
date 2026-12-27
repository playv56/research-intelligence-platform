"""The ingestion pipeline. Every document passes through the same seven stages."""

import hashlib
import time
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from dataclasses import asdict, dataclass
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.config import Settings
from backend.pipeline import chunk, figures, link, topics
from backend.pipeline.extract import (
    Document,
    ExtractionError,
    OcrEngine,
    build_document,
    page_images,
    read_pdf,
)
from backend.pipeline.fetch import PDF_SIGNATURE
from backend.providers.base import Provider
from backend.retrieval.embeddings import Embedder
from backend.retrieval.search import embed, index_chunks
from backend.storage.database import Chunk, Page, Report, SessionFactory, new_id
from backend.text import counted

STAGES = {
    "receive": "Check the file",
    "extract": "Read text and tables",
    "ocr": "Read scanned pages",
    "split": "Split into passages",
    "analyse": "Analyse the text",
    "index": "Store and index",
    "link": "Link with other reports",
}


@dataclass(slots=True)
class Event:
    document: str
    stage: str
    status: str = "running"  # running, done, skipped or failed
    detail: str = ""
    milliseconds: int = 0


@dataclass(frozen=True, slots=True)
class IncomingFile:
    name: str
    content: bytes
    source_url: str | None = None
    is_demo: bool = False


class PipelineError(Exception):
    """The document cannot be processed. The message is safe to show."""


class Pipeline:
    def __init__(
        self,
        settings: Settings,
        sessions: SessionFactory,
        provider: Provider,
        *,
        embedder: Embedder | None = None,
        ocr: OcrEngine | None = None,
    ) -> None:
        self._settings = settings
        self._sessions = sessions
        self.provider = provider
        self._embedder = embedder
        self._ocr = ocr
        self._files = settings.data_dir / "files"
        self._files.mkdir(parents=True, exist_ok=True)

    def file_path(self, report_id: str) -> Path:
        return self._files / f"{report_id}.pdf"

    def run(self, file: IncomingFile, log: Callable[[Event], None]) -> str:
        """Process one file and return the report id. A file that is already stored is not read again."""

        @contextmanager
        def stage(name: str) -> Iterator[Event]:
            event = Event(file.name, name)
            log(event)
            started = time.perf_counter()
            try:
                yield event
                event.status = "done" if event.status == "running" else event.status
            except Exception as error:
                event.status = "failed"
                event.detail = (
                    str(error) if isinstance(error, PipelineError) else "Unexpected error"
                )
                raise
            finally:
                event.milliseconds = round((time.perf_counter() - started) * 1000)

        with stage("receive") as event:
            digest = hashlib.sha256(file.content).hexdigest()
            existing = self._check(file.content, digest)
            event.detail = f"{len(file.content) / 1024:,.0f} KB"
            if existing:
                event.detail = "This file is already in the library"
                return existing

        with stage("extract") as event:
            try:
                raw_pages = read_pdf(file.content, max_pages=self._settings.max_pages)
            except ExtractionError as error:
                raise PipelineError(str(error)) from error
            table_count = sum(len(page.tables) for page in raw_pages)
            event.detail = f"{counted(len(raw_pages), 'page')}, {counted(table_count, 'table')}"

        with stage("ocr") as event:
            empty = [
                n for n, page in enumerate(raw_pages, start=1) if not page.lines and not page.tables
            ]
            if self._ocr and empty:
                for number, image in zip(empty, page_images(file.content, empty), strict=True):
                    page = raw_pages[number - 1]
                    # Recognised lines have their positions in pixels, so the height is in pixels too.
                    page.height, page.lines = image.height, self._ocr.read(image)
                event.detail = f"Pages read: {', '.join(map(str, empty))}"
            else:
                event.status = "skipped"
                event.detail = (
                    f"{counted(len(empty), 'page')} without text, and OCR is not installed"
                    if empty
                    else "Every page has a text layer"
                )

        with stage("split") as event:
            fallback_title = Path(file.name).stem.replace("-", " ").replace("_", " ")
            document = build_document(raw_pages, set(empty), fallback_title=fallback_title)
            passages = chunk.split(document.pages)
            if not passages:
                raise PipelineError(
                    "This file has no text layer, and OCR is not installed on the server."
                    if empty and not self._ocr
                    else "No text was found in this file."
                )
            event.detail = counted(len(passages), "passage")

        with stage("analyse") as event:
            analysis = self.provider.analyse(document)
            sentences = chunk.sentences(document.pages)
            own_topics, once = topics.extract_topics(sentences, title=document.title)
            details = {**analysis.model_dump(), "figures": figures.key_figures(sentences)}
            event.detail = analysis.notice or ", ".join(
                [counted(len(analysis.findings), "finding"), counted(len(own_topics), "topic")]
            )

        # The interface keeps its briefs of the demo reports under these fixed ids.
        report_id = Path(file.name).stem if file.is_demo else new_id()
        path = self.file_path(report_id)
        path.write_bytes(file.content)
        try:
            # One transaction, so a failure leaves no half-stored report behind.
            with self._sessions.begin() as session:
                with stage("index") as event:
                    report = self._store(
                        session, report_id, file, digest, document, passages, details
                    )
                    event.detail = f"{counted(len(passages), 'passage')} indexed"
                with stage("link") as event:
                    links, pairs = link.link_report(session, report, own_topics, once)
                    event.detail = f"{counted(links, 'link')}, {counted(pairs, 'matching claim')}"
        except BaseException:
            path.unlink(missing_ok=True)
            raise
        return report_id

    def _check(self, content: bytes, digest: str) -> str | None:
        if not content.startswith(PDF_SIGNATURE):
            raise PipelineError("This is not a PDF file.")
        if len(content) > self._settings.max_file_bytes:
            raise PipelineError(f"The file is larger than {self._settings.max_file_mb} MB.")
        with self._sessions() as session:
            return session.scalar(select(Report.id).where(Report.sha256 == digest))

    def _store(
        self,
        session: Session,
        report_id: str,
        file: IncomingFile,
        digest: str,
        document: Document,
        passages: list[chunk.Passage],
        analysis: dict,
    ) -> Report:
        report = Report(
            id=report_id,
            title=document.title,
            publisher=document.publisher,
            published=document.published,
            filename=file.name,
            source_url=file.source_url,
            sha256=digest,
            size_bytes=len(file.content),
            is_demo=file.is_demo,
            analysis=analysis,
            pages=[
                Page(number=page.number, text=page.text, tables=page.tables, ocr=page.ocr)
                for page in document.pages
            ],
            chunks=[Chunk(**asdict(passage)) for passage in passages],
        )
        if self._embedder:
            embed(report.chunks, self._embedder)
        # From here on the transaction holds the only write lock, so the slow work comes before it.
        session.add(report)
        session.flush()
        index_chunks(session, report.chunks)
        return report
