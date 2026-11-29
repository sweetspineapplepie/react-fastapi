import hashlib
import os
from typing import Annotated
from urllib.parse import urlparse
from uuid import UUID

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    HTTPException,
    Request,
    UploadFile,
)
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from src.core.config import settings
from src.core.ingest_service import process_document, search
from src.core.limiter import limiter
from src.core.pdf_loader import MAX_BYTES, IngestError, ensure_pdf, fetch_pdf
from src.db.database import get_db
from src.models.chat import ChatSessionRecord
from src.models.document import DocumentRecord
from src.routers.chat import current_session
from src.schemas.document import (
    DocumentResponse,
    SearchHitResponse,
    SearchRequest,
    UrlIngestRequest,
)

router = APIRouter(prefix="/documents", tags=["documents"])
DbSession = Annotated[Session, Depends(get_db)]
CurrentSession = Annotated[ChatSessionRecord, Depends(current_session)]


def _register(
    db: Session,
    session: ChatSessionRecord,
    background: BackgroundTasks,
    *,
    data: bytes,
    title: str,
    source_type: str,
    source_url: str | None,
) -> DocumentRecord:
    try:
        ensure_pdf(data)
    except IngestError as error:
        raise HTTPException(error.status_code, str(error)) from error

    digest = hashlib.sha256(data).hexdigest()

    def existing() -> DocumentRecord | None:
        return db.scalar(
            select(DocumentRecord).where(
                DocumentRecord.session_id == session.id,
                DocumentRecord.content_hash == digest,
            )
        )

    if (found := existing()) is not None:  # unggah ulang file yang sama
        return found

    count = db.scalar(
        select(func.count(DocumentRecord.id)).where(
            DocumentRecord.session_id == session.id
        )
    )
    if (count or 0) >= settings.MAX_DOCS_PER_SESSION:
        raise HTTPException(
            429, f"Limit of {settings.MAX_DOCS_PER_SESSION} documents per session"
        )

    doc = DocumentRecord(
        session_id=session.id,
        title=title[:255],
        source_type=source_type,
        source_url=source_url,
        content_hash=digest,
    )
    db.add(doc)
    try:
        db.commit()
    except IntegrityError:  # dua request bersamaan dengan file yang sama
        db.rollback()
        if (found := existing()) is not None:
            return found
        raise
    db.refresh(doc)
    background.add_task(process_document, doc.id, data)
    return doc


def _read_upload(file: UploadFile) -> bytes:
    buf = bytearray()
    while chunk := file.file.read(64 * 1024):
        buf += chunk
        if len(buf) > MAX_BYTES:
            raise HTTPException(413, f"PDF is larger than {settings.MAX_PDF_MB} MB")
    return bytes(buf)


@router.post("/upload", response_model=DocumentResponse, status_code=202)
@limiter.limit(settings.RATE_LIMIT_UPLOAD)
def upload_pdf(
    request: Request,
    background: BackgroundTasks,
    session: CurrentSession,
    db: DbSession,
    file: Annotated[UploadFile, File()],
) -> DocumentRecord:
    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > MAX_BYTES + 1024 * 1024:
        raise HTTPException(413, f"PDF is larger than {settings.MAX_PDF_MB} MB")

    data = _read_upload(file)
    name = os.path.basename(file.filename or "") or "document.pdf"
    return _register(
        db,
        session,
        background,
        data=data,
        title=name,
        source_type="upload",
        source_url=None,
    )


@router.post("/url", response_model=DocumentResponse, status_code=202)
@limiter.limit(settings.RATE_LIMIT_UPLOAD)
def ingest_url(
    request: Request,
    body: UrlIngestRequest,
    background: BackgroundTasks,
    session: CurrentSession,
    db: DbSession,
) -> DocumentRecord:
    url = str(body.url)
    try:
        data = fetch_pdf(url)
    except IngestError as error:
        raise HTTPException(error.status_code, str(error)) from error

    parts = urlparse(url)
    name = os.path.basename(parts.path) or parts.hostname or "document.pdf"
    return _register(
        db,
        session,
        background,
        data=data,
        title=name,
        source_type="url",
        source_url=url[:2048],
    )


@router.get("", response_model=list[DocumentResponse])
def list_documents(session: CurrentSession, db: DbSession) -> list[DocumentRecord]:
    return list(
        db.scalars(
            select(DocumentRecord)
            .where(DocumentRecord.session_id == session.id)
            .order_by(DocumentRecord.created_at.desc())
        )
    )


def _get_owned(db: Session, session: ChatSessionRecord, doc_id: UUID) -> DocumentRecord:
    doc = db.get(DocumentRecord, doc_id)
    if doc is None or doc.session_id != session.id:
        raise HTTPException(404, "Document not found")
    return doc


@router.get("/{doc_id}", response_model=DocumentResponse)
def get_document(
    doc_id: UUID, session: CurrentSession, db: DbSession
) -> DocumentRecord:
    return _get_owned(db, session, doc_id)  # dipakai frontend untuk polling status


@router.delete("/{doc_id}", status_code=204)
def delete_document(doc_id: UUID, session: CurrentSession, db: DbSession) -> None:
    db.delete(_get_owned(db, session, doc_id))
    db.commit()


@router.post("/search", response_model=list[SearchHitResponse])
def search_documents(
    body: SearchRequest, session: CurrentSession, db: DbSession
) -> list[SearchHitResponse]:
    """Endpoint uji untuk memverifikasi embedding. Nanti dipakai sebagai tool agent."""
    hits = search(db, session.id, body.query, body.k)
    return [SearchHitResponse(**h.__dict__) for h in hits]
