"""Reports and documents in the shapes that the library and document pages show."""

from hashlib import sha256
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.api.dependencies import ReportDep, ServicesDep, SessionDep
from backend.pipeline.fetch import FetchError
from backend.pipeline.url_safety import UnsafeUrl
from backend.storage.database import Edge, Node, Page, Report

router = APIRouter(tags=["interface"])

Content = str | list[str] | list[dict[str, str]]


class Section(BaseModel):
    title: str
    subtitle: str
    section_type: str  # text, bullet_points or metrics_grid
    content: Content


class Card(BaseModel):
    id: str
    is_demo: bool
    url: str | None
    file_url: str
    domain: str
    title: str
    organization: str
    country: str
    timeframe: str
    content_type: str
    summary: str
    provider_used: str
    sections: list[Section]
    created_at: str


class Cards(BaseModel):
    reports: list[Card]


class Document(BaseModel):
    id: str
    filename: str
    title: str
    organization: str | None
    file_size_bytes: int
    page_count: int
    is_protected: bool
    text_snippet: str
    view_url: str
    download_url: str


class Documents(BaseModel):
    documents: list[Document]
    total: int


class UpdateCheck(BaseModel):
    message: str


@router.get("/library", response_model=Cards)
def list_cards(session: SessionDep):
    reports = session.scalars(select(Report).order_by(Report.added_at.desc(), Report.title))
    return {"reports": [_card(session, report) for report in reports]}


@router.get("/documents", response_model=Documents)
def list_documents(session: SessionDep):
    pages = dict(
        session.execute(select(Page.report_id, func.count(Page.id)).group_by(Page.report_id)).all()
    )
    documents = [
        {
            "id": report.id,
            "filename": report.filename,
            "title": report.title,
            "organization": report.publisher,
            "file_size_bytes": report.size_bytes,
            "page_count": pages[report.id],
            "is_protected": report.is_demo,
            "text_snippet": _summary(report),
            "view_url": f"/api/reports/{report.id}/file",
            "download_url": f"/api/reports/{report.id}/file?download=true",
        }
        for report in session.scalars(select(Report).order_by(Report.is_demo, Report.title))
    ]
    return {"documents": documents, "total": len(documents)}


@router.post("/reports/{report_id}/check-updates", response_model=UpdateCheck)
def check_updates(report: ReportDep, services: ServicesDep):
    """Download the source again and compare it with the stored file."""
    if not report.source_url:
        return {"message": "This report was added as a file, so there is no address to check."}
    try:
        [file, *_], _ = services.fetcher.fetch(report.source_url)
    except (FetchError, UnsafeUrl) as error:
        raise HTTPException(502, str(error)) from error
    if sha256(file.content).hexdigest() == report.sha256:
        return {"message": "The file at the source has not changed."}
    return {"message": "The file at the source has changed. Analyze its address again to add it."}


def _summary(report: Report) -> str:
    return " ".join(item["text"] for item in report.analysis["summary"])


def _card(session: Session, report: Report) -> dict:
    place = session.scalar(
        select(Node.label)
        .join(Edge, Edge.node_id == Node.id)
        .where(Edge.report_id == report.id, Node.kind == "place")
        .order_by(Edge.mentions.desc(), Node.label)
        .limit(1)
    )
    return {
        "id": report.id,
        "is_demo": report.is_demo,
        "url": report.source_url,
        "file_url": f"/api/reports/{report.id}/file",
        "domain": urlsplit(report.source_url or "").hostname or "Uploaded file",
        "title": report.title,
        "organization": report.publisher or "Custom Ingestion",
        "country": place or "Not stated",
        "timeframe": report.published or "",
        "content_type": "PDF Report",
        "summary": _summary(report),
        "provider_used": report.analysis["provider"],
        "sections": _sections(report),
        "created_at": report.added_at,
    }


def _sections(report: Report) -> list[dict]:
    analysis = report.analysis

    def cited(name: str) -> list[str]:
        return [f"{item['text']} (page {item['page']})" for item in analysis[name]]

    sections = [
        ("الملخص التنفيذي", "Executive Summary", "bullet_points", cited("summary")),
        (
            "المؤشرات الرقمية",
            "Key Figures",
            "metrics_grid",
            [
                {
                    "label": f"Page {figure['page']}",
                    "value": figure["value"],
                    "context": figure["quote"],
                }
                for figure in analysis["figures"]
            ],
        ),
        ("النتائج الرئيسية", "Key Findings", "bullet_points", cited("findings")),
        ("المخاطر", "Risks", "bullet_points", cited("risks")),
        ("الفرص", "Opportunities", "bullet_points", cited("opportunities")),
    ]
    return [
        {"title": title, "subtitle": subtitle, "section_type": kind, "content": content}
        for title, subtitle, kind, content in sections
        if content
    ]
