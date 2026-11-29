import logging
import threading
from dataclasses import dataclass
from uuid import UUID

from langchain_text_splitters import RecursiveCharacterTextSplitter
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from src.core.config import settings
from src.core.embedding_service import embedding_service
from src.core.pdf_loader import IngestError, extract_pdf
from src.db.database import SessionLocal  # sesuaikan dengan nama di database.py-mu
from src.models.document import ChunkRecord, DocumentRecord

logger = logging.getLogger(__name__)

_splitter = RecursiveCharacterTextSplitter(
    chunk_size=settings.CHUNK_SIZE,
    chunk_overlap=settings.CHUNK_OVERLAP,
    separators=["\n\n", "\n", ". ", " ", ""],
)
# Satu proses embedding pada satu waktu, supaya RAM/CPU hosting gratis tidak habis
_ingest_slot = threading.Semaphore(1)


@dataclass
class Hit:
    document_id: UUID
    title: str
    page: int
    content: str
    score: float  # kemiripan cosine, 1.0 = identik


def _chunk_pages(pages: list[tuple[int, str]]) -> list[tuple[int, str]]:
    out: list[tuple[int, str]] = []
    for number, text in pages:
        for piece in _splitter.split_text(text):
            piece = piece.strip()
            if len(piece) >= 30:  # buang sisa nomor halaman/header pendek
                out.append((number, piece))
    return out


def _mark_failed(db: Session, document_id: UUID, message: str) -> None:
    db.rollback()
    db.execute(
        update(DocumentRecord)
        .where(DocumentRecord.id == document_id)
        .values(status="failed", error=message[:255])
    )
    db.commit()


def process_document(document_id: UUID, data: bytes) -> None:
    """Dijalankan sebagai background task. Memakai sesi DB sendiri."""
    db = SessionLocal()
    try:
        with _ingest_slot:
            try:
                parsed = extract_pdf(data)
                chunks = _chunk_pages(parsed.pages)
                if not chunks:
                    raise IngestError(
                        "No extractable text found (scanned PDFs need OCR, "
                        "which is not supported yet)"
                    )
                if len(chunks) > settings.MAX_CHUNKS_PER_DOC:
                    raise IngestError("Document is too large to index")

                vectors = embedding_service.embed_documents([c[1] for c in chunks])

                doc = db.get(DocumentRecord, document_id)
                if doc is None:  # dihapus pengguna selama diproses
                    return
                db.add_all(
                    ChunkRecord(
                        document_id=document_id,
                        session_id=doc.session_id,
                        chunk_index=i,
                        page=page,
                        content=text,
                        embedding=vector,
                    )
                    for i, ((page, text), vector) in enumerate(zip(chunks, vectors))
                )
                doc.page_count = parsed.page_count
                doc.chunk_count = len(chunks)
                doc.status = "ready"
                doc.error = None
                db.commit()  # chunk dan status "ready" masuk bersamaan
            except IngestError as error:
                _mark_failed(db, document_id, str(error))
            except Exception:
                logger.exception("Processing document %s failed", document_id)
                _mark_failed(db, document_id, "Processing failed")
    finally:
        db.close()


def fail_interrupted() -> None:
    """Saat startup: dokumen yang tertinggal 'processing' karena server restart."""
    db = SessionLocal()
    try:
        db.execute(
            update(DocumentRecord)
            .where(DocumentRecord.status == "processing")
            .values(status="failed", error="Interrupted by a server restart")
        )
        db.commit()
    finally:
        db.close()


def search(db: Session, session_id: UUID, query: str, k: int = 4) -> list[Hit]:
    vector = embedding_service.embed_query(query)
    distance = ChunkRecord.embedding.cosine_distance(vector)
    rows = db.execute(
        select(
            DocumentRecord.id,
            DocumentRecord.title,
            ChunkRecord.page,
            ChunkRecord.content,
            distance.label("distance"),
        )
        .join(DocumentRecord, DocumentRecord.id == ChunkRecord.document_id)
        .where(ChunkRecord.session_id == session_id)
        .order_by(distance)
        .limit(k)
    ).all()
    return [
        Hit(
            document_id=r.id,
            title=r.title,
            page=r.page,
            content=r.content,
            score=round(1 - float(r.distance), 4),
        )
        for r in rows
    ]
