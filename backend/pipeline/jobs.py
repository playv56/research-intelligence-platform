"""Run ingestion in the background, one document at a time, and keep a record of each stage."""

import logging
from collections.abc import Callable
from concurrent.futures import Future, ThreadPoolExecutor
from dataclasses import asdict

from sqlalchemy import select, text, update

from backend.pipeline.fetch import Fetcher, FetchError
from backend.pipeline.runner import Event, IncomingFile, Pipeline, PipelineError
from backend.pipeline.url_safety import UnsafeUrl
from backend.storage.database import Job, SessionFactory
from backend.text import counted

logger = logging.getLogger(__name__)

Log = Callable[[Event], None]
UNEXPECTED = "Unexpected error. The server log has the details."
MAX_WAITING = 20


class QueueFull(Exception):
    """Waiting files are held in memory, so their number has a limit."""


class JobQueue:
    """A single worker thread. SQLite allows one writer, so more workers would only wait."""

    def __init__(self, sessions: SessionFactory, pipeline: Pipeline, fetcher: Fetcher) -> None:
        self._sessions = sessions
        self._pipeline = pipeline
        self._fetcher = fetcher
        self._worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="ingest")
        self._live: dict[str, list[Event]] = {}
        with sessions.begin() as session:
            session.execute(
                update(Job)
                .where(Job.status.in_(["queued", "running"]))
                .values(status="failed", error="The server stopped before this job finished.")
            )

    def add_files(self, kind: str, label: str, files: list[IncomingFile]) -> str:
        return self._submit(kind, label, lambda log: self._process(files, log))

    def add_url(self, url: str) -> str:
        def work(log: Log) -> tuple[list[str], list[str]]:
            event = Event(url, "download")
            log(event)
            try:
                fetched, notes = self._fetcher.fetch(url)
            except (FetchError, UnsafeUrl) as error:
                event.status, event.detail = "failed", str(error)
                raise PipelineError(str(error)) from error
            event.status = "done"
            event.detail = " ".join([f"{counted(len(fetched), 'PDF file')} found.", *notes])
            return self._process([IncomingFile(f.name, f.content, f.url) for f in fetched], log)

        return self._submit("url", url, work)

    def recent(self, limit: int = 20) -> list[dict]:
        """The newest jobs first. Several can start in one second, so their time gives no order."""
        with self._sessions() as session:
            ids = session.scalars(select(Job.id).order_by(text("rowid DESC")).limit(limit)).all()
        return [job for job in map(self.get, ids) if job]

    def get(self, job_id: str) -> dict | None:
        # The events are read before the row, so a job that ends in between is not shown empty.
        live = self._live.get(job_id)
        with self._sessions() as session:
            job = session.get(Job, job_id)
        if not job:
            return None
        return {
            "id": job.id,
            "kind": job.kind,
            "label": job.label,
            "status": job.status,
            "error": job.error,
            "events": job.events if live is None else [asdict(event) for event in live],
            "report_ids": job.report_ids,
            "created_at": job.created_at,
        }

    def wait(self) -> None:
        """Block until every submitted job has finished."""
        self._worker.submit(lambda: None).result()

    def close(self) -> None:
        self._worker.shutdown(wait=True, cancel_futures=True)

    def _submit(
        self, kind: str, label: str, work: Callable[[Log], tuple[list[str], list[str]]]
    ) -> str:
        if len(self._live) >= MAX_WAITING:
            raise QueueFull(f"{MAX_WAITING} jobs are waiting. Try again when some are done.")
        with self._sessions.begin() as session:
            job = Job(kind=kind, label=label)
            session.add(job)
        self._live[job.id] = []
        future = self._worker.submit(self._run, job.id, work)
        future.add_done_callback(_log_crash)
        return job.id

    def _run(self, job_id: str, work: Callable[[Log], tuple[list[str], list[str]]]) -> None:
        events = self._live[job_id]
        self._update(job_id, status="running")
        report_ids, errors = [], []
        try:
            report_ids, errors = work(events.append)
        except PipelineError as error:
            errors = [str(error)]
        except Exception:
            logger.exception("Job %s failed", job_id)
            errors = [UNEXPECTED]
        self._update(
            job_id,
            status="done" if report_ids else "failed",
            error=" ".join(errors) or None,
            events=[asdict(event) for event in events],
            report_ids=report_ids,
        )
        del self._live[job_id]

    def _process(self, files: list[IncomingFile], log: Log) -> tuple[list[str], list[str]]:
        """One bad file does not stop the others."""
        report_ids, errors = [], []
        for file in files:
            try:
                report_ids.append(self._pipeline.run(file, log))
            except PipelineError as error:
                errors.append(f"{file.name}: {error}")
            except Exception:
                logger.exception("Processing %s failed", file.name)
                errors.append(f"{file.name}: {UNEXPECTED}")
        return report_ids, errors

    def _update(self, job_id: str, **values) -> None:
        with self._sessions.begin() as session:
            session.execute(update(Job).where(Job.id == job_id).values(**values))


def _log_crash(future: Future) -> None:
    if not future.cancelled() and future.exception():
        logger.error("A background job crashed", exc_info=future.exception())
