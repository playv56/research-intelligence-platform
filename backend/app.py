"""Create the web application."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.api import cards, chat, library, model_settings, reports
from backend.config import ROOT, Settings
from backend.pipeline.jobs import QueueFull
from backend.pipeline.url_safety import AddressPolicy
from backend.services import build_services

FRONTEND = ROOT / "frontend" / "dist"


def create_app(settings: Settings | None = None, policy: AddressPolicy | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.services = build_services(settings or Settings(), policy)
        yield
        app.state.services.close()

    app = FastAPI(
        title="Research Intelligence Platform",
        lifespan=lifespan,
        openapi_url="/api/openapi.json",
        # The interactive documentation pages load their scripts from another server.
        docs_url=None,
        redoc_url=None,
    )
    # The server has no sign-in. Refusing other host names keeps web pages from reaching it through DNS.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    @app.exception_handler(QueueFull)
    def queue_full(request: Request, error: QueueFull) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=429)

    @app.exception_handler(RequestValidationError)
    def invalid_request(request: Request, error: RequestValidationError) -> JSONResponse:
        # The default reply repeats the input. That fails when the input is not valid Unicode text.
        problems = [f"{item['loc'][-1]}: {item['msg']}" for item in error.errors()]
        return JSONResponse({"detail": "; ".join(problems)}, status_code=422)

    api = APIRouter(prefix="/api")
    api.include_router(reports.router)
    api.include_router(library.router)
    api.include_router(cards.router)
    api.include_router(chat.router)
    api.include_router(model_settings.router)

    @api.get("/{path:path}", include_in_schema=False)
    def unknown(path: str) -> None:
        raise HTTPException(404, "Not found")

    app.include_router(api)
    if FRONTEND.is_dir():
        app.mount("/", StaticFiles(directory=FRONTEND, html=True))
    return app
