"""Build the parts of the application once and hand them to the API."""

import logging
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import Engine, delete, select
from sqlalchemy.orm import Session

from backend.config import Settings
from backend.pipeline.extract import OcrEngine
from backend.pipeline.fetch import Fetcher
from backend.pipeline.jobs import JobQueue
from backend.pipeline.ocr import load_ocr
from backend.pipeline.runner import IncomingFile, Pipeline
from backend.pipeline.url_safety import AddressPolicy
from backend.providers import load_provider
from backend.providers.base import Provider
from backend.retrieval.embeddings import Embedder, load_embedder
from backend.retrieval.search import embed_missing, remove_from_index
from backend.storage.database import Edge, Job, Node, Report, SessionFactory, open_database

logger = logging.getLogger(__name__)

DEMO_REPORTS = Path(__file__).parent / "demo" / "reports"


@dataclass(slots=True)
class Services:
    settings: Settings
    engine: Engine
    sessions: SessionFactory
    provider: Provider
    embedder: Embedder | None
    ocr: OcrEngine | None
    pipeline: Pipeline
    jobs: JobQueue
    policy: AddressPolicy
    fetcher: Fetcher

    def use_settings(self, settings: Settings) -> bool:
        """Switch the language model until the next restart. False when the model cannot be loaded."""
        provider = load_provider(settings)
        if settings.llm_provider and provider.name != settings.llm_provider:
            return False
        self.settings = settings
        self.provider = self.pipeline.provider = provider
        return True

    def close(self) -> None:
        self.jobs.close()
        self.engine.dispose()


def build_services(settings: Settings, policy: AddressPolicy | None = None) -> Services:
    engine, sessions = open_database(settings.data_dir / "library.db")
    provider = load_provider(settings)
    embedder = load_embedder(settings.embedding_model)
    ocr = load_ocr()
    policy = policy or AddressPolicy()
    pipeline = Pipeline(settings, sessions, provider, embedder=embedder, ocr=ocr)
    fetcher = Fetcher(
        policy,
        max_file_bytes=settings.max_file_bytes,
        max_files=settings.max_files_per_url,
        timeout_seconds=settings.fetch_timeout_seconds,
    )
    if embedder:
        with sessions.begin() as session:
            embed_missing(session, embedder)
    jobs = JobQueue(sessions, pipeline, fetcher)
    services = Services(
        settings, engine, sessions, provider, embedder, ocr, pipeline, jobs, policy, fetcher
    )
    if settings.load_demo_reports:
        load_demo_reports(services)
    return services


def load_demo_reports(services: Services) -> None:
    """Run the demo PDFs through the pipeline once, before the server accepts requests."""
    with services.sessions() as session:
        if session.scalar(select(Job.id).where(Job.kind == "demo", Job.status == "done").limit(1)):
            return
    logger.info("Indexing the demo reports. This happens only on the first start.")
    files = [
        IncomingFile(path.name, path.read_bytes(), is_demo=True)
        for path in sorted(DEMO_REPORTS.glob("*.pdf"))
    ]
    services.jobs.add_files("demo", "Demo reports", files)
    services.jobs.wait()


def delete_report(session: Session, report: Report, file: Path) -> None:
    """Delete a report with its passages, links and file. Shared topics and names stay."""
    remove_from_index(session, report.id)
    session.delete(report)
    session.flush()
    session.execute(delete(Node).where(Node.id.not_in(select(Edge.node_id))))
    session.commit()
    file.unlink(missing_ok=True)
