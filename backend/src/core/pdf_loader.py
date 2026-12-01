import ipaddress
import socket
import time
from dataclasses import dataclass
from io import BytesIO
from urllib.parse import urljoin, urlparse

import httpx
from pypdf import PdfReader
from src.core.config import settings

MAX_BYTES = settings.MAX_PDF_MB * 1024 * 1024
MAX_REDIRECTS = 3


class IngestError(Exception):
    """Pesan di sini aman ditampilkan ke pengguna."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


@dataclass
class ParsedPdf:
    page_count: int
    pages: list[tuple[int, str]]  # (nomor halaman, teks)


def ensure_pdf(data: bytes) -> None:
    if b"%PDF-" not in data[:1024]:
        raise IngestError("File is not a valid PDF")


def extract_pdf(data: bytes) -> ParsedPdf:
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted and not reader.decrypt(""):
            raise IngestError("Password-protected PDFs are not supported")
        total = len(reader.pages)
        if total > settings.MAX_PDF_PAGES:
            raise IngestError(f"PDF has more than {settings.MAX_PDF_PAGES} pages")
        pages: list[tuple[int, str]] = []
        for number, page in enumerate(reader.pages, start=1):
            # Postgres menolak karakter NUL di kolom teks
            text = (page.extract_text() or "").replace("\x00", "").strip()
            if text:
                pages.append((number, text))
    except IngestError:
        raise
    except Exception as error:
        raise IngestError("Could not read this PDF") from error
    return ParsedPdf(page_count=total, pages=pages)


def _validate_url(url: str) -> None:
    """Cegah SSRF: hanya http(s), port 80/443, dan host harus alamat publik."""
    parts = urlparse(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise IngestError("Only http(s) URLs are allowed")
    if parts.username or parts.password:
        raise IngestError("URLs with credentials are not allowed")
    try:
        port = parts.port or (443 if parts.scheme == "https" else 80)
    except ValueError:
        raise IngestError("Invalid URL port")
    if port not in (80, 443):
        raise IngestError("Only ports 80 and 443 are allowed")
    try:
        infos = socket.getaddrinfo(parts.hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror:
        raise IngestError("Could not resolve the URL host")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
            ip = ip.ipv4_mapped
        if not ip.is_global:
            raise IngestError("URL points to a non-public address")


def fetch_pdf(url: str) -> bytes:
    deadline = time.monotonic() + settings.URL_FETCH_TIMEOUT_S
    current = url
    try:
        with httpx.Client(
            timeout=httpx.Timeout(10.0, connect=5.0),
            follow_redirects=False,  # redirect divalidasi manual per langkah
            headers={"Accept": "application/pdf", "User-Agent": "rag-app/1.0"},
        ) as client:
            for _ in range(MAX_REDIRECTS + 1):
                _validate_url(current)
                with client.stream("GET", current) as response:
                    if response.is_redirect:
                        location = response.headers.get("location", "")
                        current = urljoin(current, location)
                        continue
                    response.raise_for_status()
                    declared = response.headers.get("content-length")
                    if declared and declared.isdigit() and int(declared) > MAX_BYTES:
                        raise IngestError(
                            f"PDF is larger than {settings.MAX_PDF_MB} MB", 413
                        )
                    buf = bytearray()
                    for chunk in response.iter_bytes(64 * 1024):
                        buf += chunk
                        if len(buf) > MAX_BYTES:
                            raise IngestError(
                                f"PDF is larger than {settings.MAX_PDF_MB} MB", 413
                            )
                        if time.monotonic() > deadline:
                            raise IngestError("Download took too long", 504)
                    return bytes(buf)
    except httpx.HTTPStatusError as error:
        raise IngestError(
            f"The server responded with status {error.response.status_code}"
        ) from error
    except httpx.HTTPError as error:
        raise IngestError("Could not download the URL") from error
    raise IngestError("Too many redirects")
