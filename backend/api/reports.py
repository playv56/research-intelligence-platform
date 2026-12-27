"""List, read, add and delete reports."""

from pathlib import PurePath
from urllib.parse import unquote

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.api.dependencies import ReportDep, ServicesDep, SessionDep
from backend.api.schemas import JobView, PageContent, ReportDetail, ReportSummary, UrlRequest
from backend.pipeline.runner import IncomingFile
from backend.pipeline.url_safety import UnsafeUrl
from backend.retrieval.insights import related_reports
from backend.services import delete_report
from backend.storage.database import Edge, Node, Page, Report

router = APIRouter(prefix="/reports", tags=["reports"])


def _summary(session: Session, report: Report) -> dict:
    topics = session.scalars(
        select(Node.label)
        .join(Edge, Edge.node_id == Node.id)
        .where(Edge.report_id == report.id, Node.kind == "topic")
        .order_by(Edge.mentions.desc(), Node.label)
    )
    pages = session.scalar(select(func.count(Page.id)).where(Page.report_id == report.id))
    return {
        "id": report.id,
        "title": report.title,
        "publisher": report.publisher,
        "published": report.published,
        "page_count": pages,
        "is_demo": report.is_demo,
        "added_at": report.added_at,
        "topics": topics.all(),
    }


@router.get("", response_model=list[ReportSummary])
def list_reports(session: SessionDep):
    reports = session.scalars(select(Report).order_by(Report.title, Report.id))
    return [_summary(session, report) for report in reports]


@router.post("", status_code=202, response_model=JobView)
async def upload_report(request: Request, services: ServicesDep, filename: str = "report.pdf"):
    """Take the PDF as the request body, so reading can stop as soon as it passes the size limit."""
    if request.headers.get("content-type", "").split(";")[0] != "application/pdf":
        raise HTTPException(415, "Send a PDF file with the content type application/pdf.")
    limit = services.settings.max_file_bytes
    content = bytearray()
    async for part in request.stream():
        content += part
        if len(content) > limit:
            raise HTTPException(413, f"The file is larger than {services.settings.max_file_mb} MB.")
    name = _display_name(filename)
    files = [IncomingFile(name, bytes(content))]
    # Adding a job can wait for a database write. Other requests must not wait with it.
    job_id = await run_in_threadpool(services.jobs.add_files, "upload", name, files)
    return await run_in_threadpool(services.jobs.get, job_id)


@router.post("/from-url", status_code=202, response_model=JobView)
def add_from_url(body: UrlRequest, services: ServicesDep):
    url = body.url.strip()
    try:
        services.policy.check_url(url)
    except UnsafeUrl as error:
        raise HTTPException(422, str(error)) from error
    return services.jobs.get(services.jobs.add_url(url))


@router.get("/{report_id}", response_model=ReportDetail)
def get_report(report: ReportDep, session: SessionDep):
    analysis = {**report.analysis}
    return {
        **_summary(session, report),
        "filename": report.filename,
        "source_url": report.source_url,
        "size_bytes": report.size_bytes,
        "analysed_by": analysis.pop("provider"),
        **analysis,
        "tables": [
            {"page": page.number, **table} for page in report.pages for table in page.tables
        ],
        "related": related_reports(session, report.id),
    }


@router.delete("/{report_id}", status_code=204)
def remove_report(report: ReportDep, session: SessionDep, services: ServicesDep) -> None:
    if report.is_demo:
        raise HTTPException(403, "Demo reports are protected and cannot be deleted.")
    delete_report(session, report, services.pipeline.file_path(report.id))


@router.get("/{report_id}/pages/{number}", response_model=PageContent)
def get_page(report: ReportDep, number: int):
    page = next((page for page in report.pages if page.number == number), None)
    if not page:
        raise HTTPException(404, "Page not found")
    return {
        "report_id": report.id,
        "report_title": report.title,
        "number": page.number,
        "page_count": len(report.pages),
        "text": page.text,
        "ocr": page.ocr,
    }


@router.get("/{report_id}/file", response_class=FileResponse)
def get_file(report: ReportDep, services: ServicesDep, download: bool = False):
    # The path is built from the stored id. The uploaded file name is only a label.
    path = services.pipeline.file_path(report.id)
    if not path.is_file():
        raise HTTPException(404, "File not found")
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=report.filename,
        content_disposition_type="attachment" if download else "inline",
        headers={"X-Content-Type-Options": "nosniff"},
    )


def _display_name(filename: str) -> str:
    name = PurePath(unquote(filename).replace("\\", "/")).name
    printable = "".join(char for char in name if char.isprintable()).strip()
    return printable[-150:] or "report.pdf"
