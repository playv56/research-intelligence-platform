import socket
import threading
import time
from contextlib import suppress

import pytest

from backend.pipeline.fetch import Fetcher, FetchError, find_pdf_links
from backend.pipeline.url_safety import AddressPolicy, UnsafeUrl, is_public
from tests.conftest import finished

HTML = {"Content-Type": "text/html"}
PDF = {"Content-Type": "application/pdf"}


@pytest.mark.parametrize(
    "address",
    [
        "127.0.0.1",
        "10.1.2.3",
        "172.16.0.1",
        "192.168.1.1",
        "169.254.169.254",
        "100.64.0.1",
        "0.0.0.0",
        "224.0.0.1",
        "255.255.255.255",
        "::1",
        "::",
        "fe80::1%eth0",
        "fc00::1",
        "ff02::1",
        "::ffff:127.0.0.1",
        "::ffff:10.0.0.1",
        "64:ff9b::7f00:1",
        "2002:7f00:1::",
        "::7f00:1",
        "fec0::1",
        "4000::1",
    ],
)
def test_internal_addresses_are_not_public(address):
    assert not is_public(address)


@pytest.mark.parametrize("address", ["1.1.1.1", "2606:4700:4700::1111", "::ffff:1.1.1.1"])
def test_public_addresses(address):
    assert is_public(address)


@pytest.mark.parametrize(
    "url",
    [
        "file:///etc/passwd",
        "ftp://example.org/a.pdf",
        "javascript:alert(1)",
        "example.org/a.pdf",
        "http://",
        "http://user:pass@example.org/",
        "http://example.org:22/",
        "http://example.org:99999/",
        "http://[::1",
    ],
)
def test_links_that_are_refused_before_any_connection(url, start):
    with pytest.raises(UnsafeUrl):
        AddressPolicy().check_url(url)
    client = start()
    assert client.post("/api/reports/from-url", json={"url": url}).status_code == 422
    assert client.get("/api/jobs").json() == []


@pytest.mark.parametrize(
    "url",
    [
        "http://127.0.0.1/",
        "http://localhost/",
        "http://[::1]/",
        "http://2130706433/",
        "http://0x7f.1/",
        "http://192.168.0.1/admin",
        "http://169.254.169.254/latest/meta-data/",
    ],
)
def test_internal_hosts_are_refused_when_connecting(url):
    with pytest.raises((UnsafeUrl, FetchError)):
        fetcher().fetch(url)


def fetcher(port: int | None = None, **limits) -> Fetcher:
    allow = [("127.0.0.1", port)] if port else []
    defaults = {"max_file_bytes": 1_000_000, "max_files": 5, "timeout_seconds": 10}
    return Fetcher(AddressPolicy(allow), **{**defaults, **limits})


def answer_dns(monkeypatch, *addresses: str) -> None:
    def lookup(host, port, **options):
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (item, port)) for item in addresses]

    monkeypatch.setattr(socket, "getaddrinfo", lookup)


def test_a_public_name_that_resolves_to_an_internal_address_is_refused(monkeypatch):
    answer_dns(monkeypatch, "1.1.1.1", "10.0.0.5")
    with pytest.raises(UnsafeUrl, match="not on the public internet"):
        fetcher().fetch("http://reports.example.org/a.pdf")


def test_the_connection_uses_the_address_that_was_checked(monkeypatch):
    """A second DNS answer cannot redirect the request, because there is no second lookup."""
    answer_dns(monkeypatch, "1.1.1.1")
    opened = []

    def connect(address, *args, **kwargs):
        opened.append(address)
        raise OSError("no network in tests")

    monkeypatch.setattr(socket, "create_connection", connect)
    with pytest.raises(FetchError, match="could not be reached"):
        fetcher().fetch("http://reports.example.org/a.pdf")
    assert opened == [("1.1.1.1", 80)]


def test_redirects_to_internal_addresses_are_refused(web):
    pages, port, _ = web
    for target in ("http://169.254.169.254/", "http://localhost/", "file:///etc/passwd"):
        pages["/go"] = (302, {"Location": target}, b"")
        with pytest.raises(UnsafeUrl):
            fetcher(port).fetch(f"http://127.0.0.1:{port}/go")


def test_a_redirect_loop_ends(web):
    pages, port, _ = web
    pages["/loop"] = (302, {"Location": "/loop"}, b"")
    with pytest.raises(FetchError, match="too many times"):
        fetcher(port).fetch(f"http://127.0.0.1:{port}/loop")


def test_limits_on_size_number_and_time(web, small_pdf):
    pages, port, _ = web
    site = f"http://127.0.0.1:{port}"
    pages["/large.pdf"] = (200, PDF, small_pdf + b"0" * 5000)
    with pytest.raises(FetchError, match="larger than the limit"):
        fetcher(port, max_file_bytes=5000).fetch(f"{site}/large.pdf")

    links = "".join(f'<a href="/{n}.pdf">Report {n}</a>' for n in range(4))
    pages["/"] = (200, HTML, links.encode())
    for n in range(4):
        pages[f"/{n}.pdf"] = (200, PDF, small_pdf)
    files, notes = fetcher(port, max_files=2).fetch(f"{site}/")
    assert [file.name for file in files] == ["0.pdf", "1.pdf"]
    assert "links to 4 PDFs" in notes[0]

    # Links are relative to the page that a redirect leads to.
    pages["/"] = (302, {"Location": "/old/list"}, b"")
    pages["/old/list"] = (200, HTML, b'<a href="/0.pdf">A</a> <a href="0.pdf">B</a>')
    pages["/old/0.pdf"] = pages["/0.pdf"]
    files, _ = fetcher(port).fetch(f"{site}/")
    assert [file.name for file in files] == ["0.pdf", "2-0.pdf"]

    with pytest.raises(FetchError, match="took too long"):
        fetcher(port, timeout_seconds=0).fetch(f"{site}/")


def test_a_web_page_has_its_own_size_limit(web, monkeypatch):
    pages, port, _ = web
    monkeypatch.setattr("backend.pipeline.fetch.MAX_HTML_BYTES", 1000)
    pages["/"] = (200, HTML, b"<p>" + b"x" * 1000)
    with pytest.raises(FetchError, match="larger than the limit"):
        fetcher(port).fetch(f"http://127.0.0.1:{port}/")


def test_an_answer_that_arrives_drop_by_drop_does_not_extend_the_time_limit():
    with socket.create_server(("127.0.0.1", 0)) as server:

        def drip() -> None:
            connection, _ = server.accept()
            with connection, suppress(OSError):
                connection.sendall(b"HTTP/1.1 200 OK\r\n")
                for _ in range(50):
                    connection.sendall(b"X-Filler: 1\r\n")
                    time.sleep(0.1)

        threading.Thread(target=drip, daemon=True).start()
        port = server.getsockname()[1]
        started = time.monotonic()
        with pytest.raises(FetchError, match="took too long"):
            fetcher(port, timeout_seconds=1).fetch(f"http://127.0.0.1:{port}/")
        assert time.monotonic() - started < 3


def test_compressed_answers_are_refused(web):
    pages, port, _ = web
    pages["/bomb.pdf"] = (200, {**PDF, "Content-Encoding": "gzip"}, b"\x1f\x8b")
    with pytest.raises(FetchError, match="compressed"):
        fetcher(port).fetch(f"http://127.0.0.1:{port}/bomb.pdf")


def test_links_are_found_once_and_made_absolute():
    html = b"""<a href="a.pdf">A</a> <a href="/x/b.PDF?v=2#page=3">B</a> <a href="a.pdf#p2">again</a>
        <a href="https://other.example/c.pdf">C</a> <a href="page.html">no</a> <a>no</a>
        <a type="application/pdf" href="/download/9">D</a> <a href="http://[bad.pdf">no</a>"""
    assert find_pdf_links(html, "https://example.org/reports/index.html") == [
        "https://example.org/reports/a.pdf",
        "https://example.org/x/b.PDF?v=2",
        "https://other.example/c.pdf",
        "https://example.org/download/9",
    ]


def test_a_page_of_reports_is_added_to_the_library(start, web, small_pdf):
    pages, port, _ = web
    pages["/reports"] = (
        200,
        HTML,
        b'<a href="/files/harbour%20traffic.pdf">Report</a> <a href="/files/gone.pdf">Old</a>',
    )
    pages["/files/harbour%20traffic.pdf"] = (200, PDF, small_pdf)
    client = start(AddressPolicy([("127.0.0.1", port)]))
    url = f"http://127.0.0.1:{port}/reports"
    response = client.post("/api/reports/from-url", json={"url": url})
    assert response.status_code == 202

    job = finished(client, response.json()["id"])
    assert job["status"] == "done"
    assert job["events"][0]["stage"] == "download"
    assert "Skipped gone.pdf" in job["events"][0]["detail"]
    report = client.get(f"/api/reports/{job['report_ids'][0]}").json()
    assert report["filename"] == "harbour traffic.pdf"
    assert report["source_url"].endswith("/files/harbour%20traffic.pdf")


@pytest.mark.parametrize(
    ("page", "error"),
    [
        ((200, HTML, b"<p>Nothing here</p>"), "No PDF was found at this address."),
        ((302, {"Location": "http://[bad"}, b""), "The link is not valid."),
    ],
)
def test_a_page_without_reports_fails_with_a_reason(start, web, page, error):
    pages, port, _ = web
    pages["/"] = page
    client = start(AddressPolicy([("127.0.0.1", port)]))
    response = client.post("/api/reports/from-url", json={"url": f"http://127.0.0.1:{port}/"})
    job = finished(client, response.json()["id"])
    assert job["status"] == "failed"
    assert job["error"] == error


def test_an_unexpected_error_ends_the_job(start, monkeypatch):
    def crash(*args):
        raise RuntimeError("internal detail")

    monkeypatch.setattr(Fetcher, "fetch", crash)
    client = start()
    response = client.post("/api/reports/from-url", json={"url": "https://example.org/"})
    job = finished(client, response.json()["id"])
    assert job["status"] == "failed"
    assert "internal detail" not in str(job)
