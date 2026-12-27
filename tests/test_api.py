import io
import logging

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from reportlab.pdfgen.canvas import Canvas

from backend.app import create_app
from backend.config import Settings
from backend.demo.build import REPORTS
from backend.pipeline.extract import Line
from backend.providers.clients import CLIENTS
from backend.storage.database import Job
from tests.conftest import BASE_URL, finished, make_settings, upload


def test_an_upload_passes_all_stages_and_can_be_read(start, small_pdf):
    client = start()
    job = upload(client, small_pdf, "harbour traffic.pdf")
    assert job["status"] == "done"
    stages = client.get("/api/status").json()["stages"]
    assert [event["stage"] for event in job["events"]] == list(stages)
    assert {event["status"] for event in job["events"]} == {"done", "skipped"}

    [report_id] = job["report_ids"]
    report = client.get(f"/api/reports/{report_id}").json()
    assert report["title"] == "Harbour Traffic in Port Ellery"
    assert report["publisher"] == "Ellery Transport Institute"
    assert report["analysed_by"] == "local"
    assert not report["is_demo"]
    file = client.get(f"/api/reports/{report_id}/file")
    assert file.content == small_pdf
    assert "harbour%20traffic.pdf" in file.headers["content-disposition"]


def test_the_same_file_is_stored_once(start, small_pdf):
    client = start()
    first, second = upload(client, small_pdf, "a.pdf"), upload(client, small_pdf, "b.pdf")
    assert second["report_ids"] == first["report_ids"]
    assert "already in the library" in second["events"][0]["detail"]
    assert len(client.get("/api/reports").json()) == 1


def test_a_deleted_report_can_be_added_again(start, small_pdf):
    client = start()
    [first] = upload(client, small_pdf)["report_ids"]
    assert client.delete(f"/api/reports/{first}").status_code == 204
    job = upload(client, small_pdf)
    assert job["status"] == "done"
    assert job["report_ids"] != [first]
    [result] = client.get("/api/search", params={"q": "night timetable"}).json()
    assert result["report_id"] == job["report_ids"][0]


def test_a_scanned_report_needs_ocr(start):
    class ReadsOneSentence:
        def read(self, image):
            assert image.width > 1000
            return [Line("Ferry traffic increased by 12 percent in 2040.", 100, 120, 12)]

    drawing = io.BytesIO()
    canvas = Canvas(drawing)
    canvas.circle(300, 400, 100, fill=1)
    canvas.save()

    client = start()
    pipeline = client.app.state.services.pipeline
    pipeline._ocr = None
    job = upload(client, drawing.getvalue(), "scan.pdf")
    assert job["error"].endswith("has no text layer, and OCR is not installed on the server.")
    assert job["events"][2]["detail"] == "1 page without text, and OCR is not installed"

    pipeline._ocr = ReadsOneSentence()
    [report_id] = upload(client, drawing.getvalue(), "scan.pdf")["report_ids"]
    page = client.get(f"/api/reports/{report_id}/pages/1").json()
    assert page["ocr"]
    assert page["text"] == "Ferry traffic increased by 12 percent in 2040."


def test_running_lines_of_a_scan_are_removed_and_repeated_content_is_kept(start):
    question = "Every district answered the same question about ferries."

    class ReadsThreePages:
        page = 0

        def read(self, image):
            """Positions are in pixels, and a scan is never perfectly straight."""
            self.page += 1
            return [
                Line("Annual ferry survey", 60 + self.page, 90 + self.page, 30),
                Line(question, 1100, 1130, 30),
                Line(f"Page {self.page}", image.height - 90, image.height - 60, 30),
            ]

    drawing = io.BytesIO()
    canvas = Canvas(drawing)
    for radius in (50, 60, 70):
        canvas.circle(300, 400, radius, fill=1)
        canvas.showPage()
    canvas.save()

    client = start()
    client.app.state.services.pipeline._ocr = ReadsThreePages()
    [report_id] = upload(client, drawing.getvalue(), "scan.pdf")["report_ids"]
    pages = [client.get(f"/api/reports/{report_id}/pages/{n}").json()["text"] for n in (1, 2, 3)]
    assert pages == [question] * 3


def test_a_sentence_on_several_pages_is_listed_once(start, pdf):
    repeated = "Ferry traffic on the north route increased by 12 percent in the summer."
    filler = "\n\n".join(f"Short line {n}." for n in range(40))
    client = start()
    content = pdf(
        f"# Port Ellery\n\nPublished by the Test Institute\n\n{repeated}\n\n{filler}\n\n{repeated}"
    )
    [report_id] = upload(client, content)["report_ids"]
    report = client.get(f"/api/reports/{report_id}").json()
    assert report["page_count"] == 2
    assert [figure["quote"] for figure in report["figures"]] == [repeated]
    assert [item["quote"] for item in report["summary"] + report["findings"]] == [repeated]


def test_a_report_without_headings_is_still_analysed(start, pdf):
    first = "The night timetable raised ferry traffic by 12 percent in the summer."
    second = "In winter the ferry traffic returned to the level of the year before."
    client = start()
    content = pdf(f"# Port Ellery\n\nPublished by the Test Institute\n\n{first} {second}")
    [report_id] = upload(client, content)["report_ids"]
    report = client.get(f"/api/reports/{report_id}").json()
    assert [item["quote"] for item in report["summary"]] == [first, second]
    assert report["topics"] == ["ferry traffic"]


def test_files_that_are_not_readable_fail_with_a_reason(start):
    client = start()
    job = upload(client, b"just text", "notes.pdf")
    assert job["status"] == "failed"
    assert job["error"] == "notes.pdf: This is not a PDF file."
    job = upload(client, b"%PDF-1.7 broken")
    assert "could not be read" in job["error"]
    assert client.get("/api/reports").json() == []
    assert list(client.app.state.services.settings.data_dir.glob("files/*")) == []


def test_a_failure_while_storing_leaves_nothing_behind(start, small_pdf, monkeypatch):
    client = start()

    def crash(*args):
        raise RuntimeError("disk full")

    monkeypatch.setattr("backend.pipeline.runner.link.link_report", crash)
    job = upload(client, small_pdf)
    assert job["status"] == "failed"
    assert "disk full" not in str(job)
    assert client.get("/api/overview").json()["totals"]["passages"] == 0
    assert client.get("/api/search", params={"q": "ferry"}).json() == []
    assert list(client.app.state.services.settings.data_dir.glob("files/*")) == []


def test_uploads_over_the_size_limit_are_refused(start):
    client = start(max_file_mb=1)
    response = client.post(
        "/api/reports",
        content=b"%PDF-" + b"x" * 1024 * 1024,
        headers={"Content-Type": "application/pdf"},
    )
    assert response.status_code == 413
    assert client.get("/api/jobs").json() == []


def test_jobs_are_listed_from_new_to_old(start):
    client = start()
    names = [f"{n}.pdf" for n in range(5)]
    for name in names:
        upload(client, b"not a PDF", name)
    assert [job["label"] for job in client.get("/api/jobs").json()] == names[::-1]


@pytest.mark.parametrize("number", ["0", "-1", "3", "9" * 30])
def test_pages_that_do_not_exist(demo, number):
    report = demo.get("/api/reports").json()[0]
    assert demo.get(f"/api/reports/{report['id']}/pages/{number}").status_code == 404


def test_a_wrong_request_is_explained_in_one_sentence(demo):
    response = demo.post("/api/ask", json={"question": "a"})
    assert response.status_code == 422
    assert response.json()["detail"] == "question: String should have at least 3 characters"
    # Half of a character pair is valid JSON, but it cannot be stored or sent back as UTF-8.
    for path, field in (("ask", "question"), ("reports/from-url", "url")):
        body = b'{"%s": "http://example.org/\\ud800"}' % field.encode()
        response = demo.post(
            f"/api/{path}", content=body, headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 422


def test_the_number_of_waiting_jobs_has_a_limit(start, small_pdf, monkeypatch):
    client = start()
    monkeypatch.setattr("backend.pipeline.jobs.MAX_WAITING", 0)
    response = client.post(
        "/api/reports", content=small_pdf, headers={"Content-Type": "application/pdf"}
    )
    assert response.status_code == 429


def test_uploads_need_the_pdf_content_type(start, small_pdf):
    """A form on another web site cannot send this content type without asking the server first."""
    response = start().post(
        "/api/reports", content=small_pdf, headers={"Content-Type": "text/plain"}
    )
    assert response.status_code == 415


@pytest.mark.parametrize(
    "path",
    [
        "/api/reports/..%2F..%2Fpyproject.toml/file",
        "/api/reports/..%5C..%5Clibrary.db/file",
        "/api/reports/%2e%2e/file",
        "/..%2F..%2Fpyproject.toml",
        "/%2e%2e/%2e%2e/README.md",
        "/api/does-not-exist",
    ],
)
def test_paths_cannot_leave_the_library(demo, path):
    response = demo.get(path)
    assert response.status_code == 404
    assert demo.delete(path).status_code in {404, 405}


def test_an_uploaded_name_is_only_a_label(start, small_pdf):
    client = start()
    job = upload(client, small_pdf, "../../evil\\..\\name\n.pdf")
    [report_id] = job["report_ids"]
    data_dir = client.app.state.services.settings.data_dir
    assert [path.name for path in data_dir.glob("files/*")] == [f"{report_id}.pdf"]
    assert client.get(f"/api/reports/{report_id}").json()["filename"] == "name.pdf"


def test_status_never_contains_a_key(start):
    secret = "test-value-not-a-real-key"
    client = start(llm_provider="anthropic", llm_model="any", anthropic_api_key=secret)
    assert client.get("/api/status").json()["provider"] == "anthropic"
    services = client.app.state.services
    assert secret not in client.get("/api/status").text + repr(services.settings)
    assert client.post("/api/status").status_code == 405


def test_the_env_file_is_never_served_returned_or_logged(tmp_path, monkeypatch, caplog, small_pdf):
    """The project folder holds a key in `.env`. The server delivers files from a folder below it."""
    secret = "test-value-not-a-real-key"
    env_file = tmp_path / ".env"
    env_file.write_text(
        f"LLM_PROVIDER=gemini\nLLM_MODEL=any\nGEMINI_API_KEY={secret}\n", encoding="utf-8"
    )
    dist = tmp_path / "frontend" / "dist"
    dist.mkdir(parents=True)
    (dist / "index.html").write_text("The interface", encoding="utf-8")
    monkeypatch.setattr("backend.app.FRONTEND", dist)
    for name in ("LLM_PROVIDER", "LLM_MODEL", "GEMINI_API_KEY"):
        monkeypatch.delenv(name, raising=False)

    def refuse(*args, **options):
        raise RuntimeError(f"request with key {secret}")

    monkeypatch.setattr("backend.providers.clients.GeminiClient.complete", refuse)
    settings = Settings(_env_file=env_file, data_dir=tmp_path / "data", load_demo_reports=False)
    assert settings.llm_api_key == secret
    caplog.set_level(logging.DEBUG)
    with TestClient(create_app(settings), base_url=BASE_URL) as client:
        assert client.get("/").text == "The interface"
        assert client.get("/api/status").json()["provider"] == "gemini"
        for path in ("/.env", "/..%2F..%2F.env", "/%2e%2e/%2e%2e/.env", "/..%5C..%5C.env"):
            assert client.get(path).status_code == 404
        job = upload(client, small_pdf)
        [report_id] = job["report_ids"]
        answer = client.post("/api/ask", json={"question": "Did ferry traffic increase?"})
        assert answer.json()["provider"] == "local"
        for path in ("status", "overview", "reports", "graph", "jobs", f"reports/{report_id}"):
            assert secret not in client.get(f"/api/{path}").text
        assert secret not in answer.text + str(job)
    assert secret not in caplog.text
    assert "gemini request failed: RuntimeError" in caplog.text


def test_a_wrong_setting_is_reported_without_its_value(tmp_path):
    with pytest.raises(ValidationError) as error:
        make_settings(tmp_path, llm_provider="a-misplaced-key")
    assert "llm_provider" in str(error.value)
    assert "a-misplaced-key" not in str(error.value)


def test_a_provider_without_a_key_or_model_means_local_mode(start):
    client = start(llm_provider="openai", llm_model="any")
    assert client.get("/api/status").json()["provider"] == "local"


def test_a_missing_package_means_local_mode(start, monkeypatch, caplog):
    def not_installed(key, model):
        raise ImportError("No module named 'anthropic'")

    monkeypatch.setitem(CLIENTS, "anthropic", not_installed)
    client = start(llm_provider="anthropic", llm_model="any", anthropic_api_key="x")
    assert client.get("/api/status").json()["provider"] == "local"
    assert "No module named 'anthropic'" in caplog.text


def test_other_host_names_are_refused(demo):
    assert demo.get("/api/status", headers={"Host": "attacker.example"}).status_code == 400
    assert demo.get("/api/status", headers={"Host": "localhost:8000"}).status_code == 200


def test_responses_do_not_open_the_api_to_other_sites(demo):
    response = demo.get("/api/reports", headers={"Origin": "https://attacker.example"})
    assert "access-control-allow-origin" not in response.headers


def test_demo_reports_are_loaded_once(start):
    first = start(load_demo_reports=True).get("/api/reports").json()
    assert len(first) == len(list(REPORTS.glob("*.pdf")))
    assert start(load_demo_reports=True).get("/api/reports").json() == first


def test_demo_reports_cannot_be_deleted(demo):
    report = demo.get("/api/reports").json()[0]
    assert demo.delete(f"/api/reports/{report['id']}").status_code == 403
    assert demo.get(f"/api/reports/{report['id']}").status_code == 200


def test_jobs_that_were_cut_off_are_marked_as_failed(start):
    client = start()
    with client.app.state.services.sessions.begin() as session:
        session.add(Job(id="old", kind="url", label="https://example.org", status="running"))
    job = finished(start(), "old")
    assert job["status"] == "failed"
    assert "stopped" in job["error"]
