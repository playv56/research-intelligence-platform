import json
import threading
from collections.abc import Callable, Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import NamedTuple

import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.config import Settings
from backend.demo.build import build_pdf
from backend.pipeline.url_safety import AddressPolicy

BASE_URL = "http://127.0.0.1"
Response = tuple[int, dict[str, str], bytes]


def make_settings(data_dir: Path, **overrides) -> Settings:
    """Settings that ignore the developer's own `.env` file and API keys."""
    defaults = {"llm_provider": "", "embedding_model": "", "load_demo_reports": False}
    return Settings(_env_file=None, data_dir=data_dir, **{**defaults, **overrides})


@pytest.fixture(scope="session")
def demo(tmp_path_factory) -> Iterator[TestClient]:
    """The application with the demo reports. Tests that use it must not change the library."""
    settings = make_settings(tmp_path_factory.mktemp("demo"), load_demo_reports=True)
    with TestClient(create_app(settings), base_url=BASE_URL) as client:
        yield client


@pytest.fixture
def start(tmp_path) -> Iterator[Callable[..., TestClient]]:
    """Start an application with an empty library in a temporary folder."""
    running = []

    def start_app(policy: AddressPolicy | None = None, **overrides) -> TestClient:
        client = TestClient(
            create_app(make_settings(tmp_path / "data", **overrides), policy), base_url=BASE_URL
        )
        client.__enter__()
        running.append(client)
        return client

    yield start_app
    for client in running:
        client.__exit__(None, None, None)


@pytest.fixture
def pdf(tmp_path) -> Callable[[str], bytes]:
    """Build a PDF from the same Markdown format as the demo reports."""

    def build(markdown: str) -> bytes:
        source, target = tmp_path / "source.md", tmp_path / "source.pdf"
        source.write_text(markdown, encoding="utf-8")
        build_pdf(source, target)
        return target.read_bytes()

    return build


SMALL_REPORT = """# Harbour Traffic in Port Ellery

Published by the Ellery Transport Institute

May 2041

## Findings

Ferry traffic increased by 12 percent in 2040. The new night timetable explains most of it.
"""


@pytest.fixture
def small_pdf(pdf) -> bytes:
    return pdf(SMALL_REPORT)


class Web(NamedTuple):
    pages: dict[str, Response]
    port: int
    posted: list[dict]


@pytest.fixture
def web() -> Iterator[Web]:
    """A web server on this computer. Tests fill in the pages it serves."""
    pages: dict[str, Response] = {}
    posted: list[dict] = []

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            status, headers, body = pages.get(self.path, (404, {}, b""))
            self.send_response(status)
            for name, value in headers.items():
                self.send_header(name, value)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self) -> None:
            posted.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            self.do_GET()

        def log_message(self, *args) -> None:
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield Web(pages, server.server_port, posted)
    server.shutdown()
    server.server_close()


def upload(client: TestClient, content: bytes, name: str = "report.pdf") -> dict:
    """Upload a file and wait for its job."""
    response = client.post(
        "/api/reports",
        params={"filename": name},
        content=content,
        headers={"Content-Type": "application/pdf"},
    )
    assert response.status_code == 202, response.text
    return finished(client, response.json()["id"])


def finished(client: TestClient, job_id: str) -> dict:
    client.app.state.services.jobs.wait()
    return client.get(f"/api/jobs/{job_id}").json()
