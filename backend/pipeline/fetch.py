"""Download a PDF, or the PDFs that a web page links to."""

import re
import time
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import PurePosixPath
from urllib.parse import quote, unquote, urljoin, urlsplit

import httpcore2

from backend.pipeline.url_safety import AddressPolicy, GuardedBackend, UnsafeUrl

MAX_REDIRECTS = 5
MAX_HTML_BYTES = 2 * 1024 * 1024
PDF_SIGNATURE = b"%PDF-"
_TIMEOUTS = {"connect": 10, "read": 10, "write": 10, "pool": 10}
_URL_CHARACTERS = ":/?&=%[]@!$'()*+,;~"
_REDIRECTS = {301, 302, 303, 307, 308}
_HEADERS = {
    "User-Agent": "research-intelligence-platform",
    "Accept": "application/pdf,text/html;q=0.9",
    # Without compression, the size limit counts the real bytes.
    "Accept-Encoding": "identity",
}


class FetchError(Exception):
    """The download failed. The message is safe to show."""


@dataclass(frozen=True, slots=True)
class FetchedFile:
    name: str
    url: str
    content: bytes


class Fetcher:
    def __init__(
        self, policy: AddressPolicy, *, max_file_bytes: int, max_files: int, timeout_seconds: int
    ) -> None:
        self._policy = policy
        self._max_file_bytes = max_file_bytes
        self._max_files = max_files
        self._timeout_seconds = timeout_seconds
        self.follow_links = True
        """Whether a web page is searched for links to PDFs."""

    def fetch(self, url: str) -> tuple[list[FetchedFile], list[str]]:
        """Return the files, and a note for every link that was left out."""
        deadline = time.monotonic() + self._timeout_seconds
        backend = GuardedBackend(self._policy, deadline)
        with httpcore2.ConnectionPool(network_backend=backend) as pool:
            final_url, content = self._get(pool, url)
            if content.startswith(PDF_SIGNATURE):
                return [FetchedFile(_file_name(final_url), final_url, content)], []

            if not self.follow_links:
                raise FetchError("This address is a web page. Enter the direct link to the PDF.")
            links = find_pdf_links(content, final_url)
            files, notes = [], []
            if len(links) > self._max_files:
                notes.append(
                    f"The page links to {len(links)} PDFs. Only the first {self._max_files} are read."
                )
            for link in links[: self._max_files]:
                try:
                    link_url, content = self._get(pool, link)
                    if not content.startswith(PDF_SIGNATURE):
                        raise FetchError("not a PDF")
                    name = _file_name(link_url)
                    if any(file.name == name for file in files):
                        name = f"{len(files) + 1}-{name}"
                    files.append(FetchedFile(name, link_url, content))
                except (FetchError, UnsafeUrl) as error:
                    notes.append(f"Skipped {_file_name(link)}: {error}")
            if not files:
                raise FetchError(" ".join(["No PDF was found at this address.", *notes]))
            return files, notes

    def _get(self, pool: httpcore2.ConnectionPool, url: str) -> tuple[str, bytes]:
        for _ in range(MAX_REDIRECTS + 1):
            parts = self._policy.check_url(url)
            try:
                target = parts._replace(
                    netloc=_ascii_host(parts.hostname, parts.port), fragment=""
                ).geturl()
                with pool.stream(
                    "GET",
                    quote(target, safe=_URL_CHARACTERS),
                    headers=_HEADERS,
                    extensions={"timeout": _TIMEOUTS},
                ) as response:
                    headers = {
                        k.decode("latin-1").lower(): v.decode("latin-1")
                        for k, v in response.headers
                    }
                    if response.status in _REDIRECTS and "location" in headers:
                        url = _absolute(url, headers["location"])
                        continue
                    if response.status != 200:
                        raise FetchError(f"The server answered with status {response.status}.")
                    if headers.get("content-encoding", "identity") != "identity":
                        raise FetchError("The server sent compressed data, which is not accepted.")
                    return url, self._read(response)
            except UnicodeError as error:
                raise UnsafeUrl("The host name is not valid.") from error
            except httpcore2.TimeoutException as error:
                raise FetchError("The server took too long.") from error
            except (httpcore2.NetworkError, httpcore2.ProtocolError) as error:
                raise FetchError("The server could not be reached.") from error
        raise FetchError("The server redirected too many times.")

    def _read(self, response: httpcore2.Response) -> bytes:
        content = bytearray()
        for part in response.iter_stream():
            content += part
            is_pdf = content.startswith(PDF_SIGNATURE)
            if len(content) > (self._max_file_bytes if is_pdf else MAX_HTML_BYTES):
                raise FetchError("The file is larger than the limit.")
        return bytes(content)


class _LinkParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        href = values.get("href")
        if tag == "a" and href:
            path = re.split(r"[?#]", href)[0].lower()
            if values.get("type") == "application/pdf" or path.endswith(".pdf"):
                self.links.append(href)


def find_pdf_links(html: bytes, page_url: str) -> list[str]:
    parser = _LinkParser()
    parser.feed(html.decode("utf-8", errors="replace"))
    found = []
    for link in parser.links:
        try:
            found.append(_absolute(page_url, link).split("#")[0])
        except UnsafeUrl:
            continue
    return list(dict.fromkeys(found))


def _absolute(page_url: str, link: str) -> str:
    try:
        return urljoin(page_url, link)
    except ValueError as error:  # for example http://[abc
        raise UnsafeUrl("The link is not valid.") from error


def _file_name(url: str) -> str:
    return PurePosixPath(unquote(urlsplit(url).path)).name or "report.pdf"


def _ascii_host(host: str, port: int | None) -> str:
    name = f"[{host}]" if ":" in host else host.encode("idna").decode("ascii")
    return f"{name}:{port}" if port else name
