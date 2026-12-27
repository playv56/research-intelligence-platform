from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from backend.services import Services
from backend.storage.database import Report


def _services(request: Request) -> Services:
    return request.app.state.services


ServicesDep = Annotated[Services, Depends(_services)]


def _session(services: ServicesDep) -> Iterator[Session]:
    with services.sessions() as session:
        yield session


SessionDep = Annotated[Session, Depends(_session)]


def _report(report_id: str, session: SessionDep) -> Report:
    report = session.get(Report, report_id)
    if not report:
        raise HTTPException(404, "Report not found")
    return report


ReportDep = Annotated[Report, Depends(_report)]
