"""Search, questions, comparison, graph, overview, jobs and status."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, select

from backend.api.dependencies import ServicesDep, SessionDep
from backend.api.schemas import (
    AnswerView,
    Comparison,
    Graph,
    JobView,
    Overview,
    Question,
    SearchResult,
    Status,
)
from backend.pipeline.runner import STAGES
from backend.retrieval import insights
from backend.retrieval.search import highlight, search
from backend.storage.database import Report

router = APIRouter()


@router.get("/status", response_model=Status, tags=["system"])
def get_status(services: ServicesDep, session: SessionDep):
    settings = services.settings
    return {
        "provider": services.provider.name,
        "search": "words and meaning" if services.embedder else "words",
        "ocr": services.ocr is not None,
        "max_file_mb": settings.max_file_mb,
        "max_files_per_url": settings.max_files_per_url,
        "stages": STAGES,
        "demo_reports": session.scalar(select(func.count(Report.id)).where(Report.is_demo)),
    }


@router.get("/overview", response_model=Overview, tags=["insights"])
def get_overview(session: SessionDep):
    return {
        "totals": insights.totals(session),
        "topics": insights.shared_topics(session)[:10],
        "pairs": insights.claim_pairs(session, limit=20),
    }


@router.get("/search", response_model=list[SearchResult], tags=["search"])
def search_passages(
    services: ServicesDep,
    session: SessionDep,
    q: Annotated[str, Query(min_length=1, max_length=300)],
    report_id: str | None = None,
):
    hits = search(session, q, limit=20, report_id=report_id, embedder=services.embedder)
    titles = _titles(session, [hit.chunk.report_id for hit in hits])
    return [
        {
            "report_id": hit.chunk.report_id,
            "report_title": titles[hit.chunk.report_id],
            "page": hit.chunk.page,
            "section": hit.chunk.section,
            "kind": hit.chunk.kind,
            "text": hit.chunk.text,
            "highlights": highlight(hit.chunk.text, q),
        }
        for hit in hits
    ]


@router.post("/ask", response_model=AnswerView, tags=["search"])
def ask(body: Question, services: ServicesDep, session: SessionDep):
    hits = search(session, body.question, limit=8, embedder=services.embedder)
    answer = services.provider.answer(body.question, hits)
    titles = _titles(session, [statement.report_id for statement in answer.statements])
    return {
        "answered": bool(answer.statements),
        "statements": [
            {
                "text": statement.text,
                "citation": {
                    "report_id": statement.report_id,
                    "report_title": titles[statement.report_id],
                    "page": statement.page,
                    "quote": statement.quote,
                },
            }
            for statement in answer.statements
        ],
        "sources_differ": insights.sources_differ(answer),
        "provider": answer.provider,
        "notice": answer.notice,
    }


@router.get("/compare", response_model=Comparison, tags=["insights"])
def compare(session: SessionDep, ids: Annotated[list[str], Query(min_length=2, max_length=20)]):
    if len(_titles(session, ids)) != len(set(ids)):
        raise HTTPException(404, "Report not found")
    return {
        "topics": insights.shared_topics(session, ids),
        "pairs": insights.claim_pairs(session, ids),
    }


@router.get("/graph", response_model=Graph, tags=["insights"])
def get_graph(session: SessionDep):
    return insights.graph(session)


@router.get("/jobs", response_model=list[JobView], tags=["ingestion"])
def list_jobs(services: ServicesDep):
    return services.jobs.recent()


@router.get("/jobs/{job_id}", response_model=JobView, tags=["ingestion"])
def get_job(job_id: str, services: ServicesDep):
    job = services.jobs.get(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return job


def _titles(session: SessionDep, report_ids: list[str]) -> dict[str, str]:
    rows = session.execute(select(Report.id, Report.title).where(Report.id.in_(set(report_ids))))
    return {report_id: title for report_id, title in rows}
