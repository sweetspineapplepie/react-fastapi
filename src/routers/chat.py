import hmac
import logging
from datetime import UTC, datetime, timedelta
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from src.core.agent_service import SessionBusyError, agent_service
from src.core.config import settings
from src.core.limiter import limiter
from src.db.database import get_db
from src.models.chat import ChatMessageRecord, ChatSessionRecord
from src.schemas.chat import (
    ChatMessageResponse,
    ChatSessionDetailResponse,
    ChatSessionResponse,
    ChatTurnResponse,
    SendChatMessageRequest,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])
DbSession = Annotated[Session, Depends(get_db)]


# ---------------------------------------------------------------- helpers
def _read_session_id(request: Request) -> UUID | None:
    raw = request.cookies.get(settings.COOKIE_NAME)
    if not raw:
        return None
    try:
        return UUID(raw)
    except ValueError:
        return None


def _cookie_options() -> dict:
    return {
        "httponly": True,
        "secure": settings.COOKIE_SECURE,
        "samesite": settings.COOKIE_SAMESITE,
        "path": "/",
    }


def current_session(request: Request, db: DbSession) -> ChatSessionRecord:
    sid = _read_session_id(request)
    session = db.get(ChatSessionRecord, sid) if sid else None
    if session is None:
        raise HTTPException(status_code=401, detail="No active chat session")
    return session


CurrentSession = Annotated[ChatSessionRecord, Depends(current_session)]


def verify_turnstile(token: str | None, ip: str | None) -> None:
    """Dilewati bila TURNSTILE_SECRET kosong."""
    if not settings.TURNSTILE_SECRET:
        return
    if not token:
        raise HTTPException(status_code=400, detail="Captcha token required")
    try:
        r = httpx.post(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            data={
                "secret": settings.TURNSTILE_SECRET,
                "response": token,
                "remoteip": ip or "",
            },
            timeout=5,
        )
        ok = r.json().get("success", False)
    except httpx.HTTPError:
        logger.exception("Turnstile verification failed")
        raise HTTPException(status_code=503, detail="Captcha service unavailable")
    if not ok:
        raise HTTPException(status_code=400, detail="Captcha verification failed")


def enforce_quota(db: Session, session_id: UUID) -> None:
    per_session = db.scalar(
        select(func.count(ChatMessageRecord.id)).where(
            ChatMessageRecord.session_id == session_id,
            ChatMessageRecord.role == "user",
        )
    )
    if (per_session or 0) >= settings.MAX_MESSAGES_PER_SESSION:
        raise HTTPException(status_code=429, detail="Session message limit reached")

    today = datetime.now(UTC).replace(hour=0, minute=0, second=0, microsecond=0)
    global_today = db.scalar(
        select(func.count(ChatMessageRecord.id)).where(
            ChatMessageRecord.role == "user",
            ChatMessageRecord.created_at >= today,
        )
    )
    if (global_today or 0) >= settings.DAILY_GLOBAL_LIMIT:
        raise HTTPException(
            status_code=503, detail="Daily capacity reached, try again tomorrow"
        )


# -------------------------------------------------------------- endpoints
@router.post("/session", response_model=ChatSessionResponse, status_code=201)
@limiter.limit(settings.RATE_LIMIT_NEW_SESSION)
def start_session(
    request: Request,
    response: Response,
    db: DbSession,
    x_turnstile_token: Annotated[str | None, Header()] = None,
) -> ChatSessionRecord:
    """Buat sesi anonim baru. Bila cookie sesi masih valid, sesi itu dipakai ulang."""
    sid = _read_session_id(request)
    existing = db.get(ChatSessionRecord, sid) if sid else None
    if existing is not None:
        response.status_code = 200
        return existing

    verify_turnstile(x_turnstile_token, request.client.host if request.client else None)

    session = ChatSessionRecord()
    db.add(session)
    db.commit()
    db.refresh(session)
    response.set_cookie(
        settings.COOKIE_NAME,
        str(session.id),
        max_age=60 * 60 * 24 * settings.COOKIE_MAX_AGE_DAYS,
        **_cookie_options(),
    )
    return session


@router.get("/me", response_model=ChatSessionDetailResponse)
def get_my_session(session: CurrentSession) -> ChatSessionDetailResponse:
    return ChatSessionDetailResponse.model_validate(session)


@router.delete("/me", status_code=204)
def delete_my_session(
    response: Response, session: CurrentSession, db: DbSession
) -> None:
    """Mulai dari awal: hapus sesi, riwayat UI, dan memori agent."""
    sid = session.id
    try:
        agent_service.delete_thread(sid)
    except Exception:
        logger.exception("Could not delete checkpoint thread %s", sid)
    db.delete(session)
    db.commit()
    response.delete_cookie(settings.COOKIE_NAME, **_cookie_options())


@router.post("/messages", response_model=ChatTurnResponse, status_code=201)
@limiter.limit(settings.RATE_LIMIT_MESSAGES)
def send_chat_message(
    request: Request,
    body: SendChatMessageRequest,
    session: CurrentSession,
    db: DbSession,
) -> ChatTurnResponse:
    session_id = session.id
    enforce_quota(db, session_id)

    try:
        reply = agent_service.reply(session_id, body.content)
    except SessionBusyError:
        raise HTTPException(
            status_code=409, detail="Previous message is still being processed"
        )
    except Exception as error:
        logger.exception("Agent call failed for session %s", session_id)
        raise HTTPException(
            status_code=502, detail="Chat provider could not generate a response"
        ) from error

    user_message = ChatMessageRecord(
        session_id=session_id, role="user", content=body.content
    )
    assistant_message = ChatMessageRecord(
        session_id=session_id, role="assistant", content=reply
    )
    db.add_all([user_message, assistant_message])
    if session.title == "New chat":
        session.title = body.content[:120]
    session.updated_at = datetime.now(UTC)
    try:
        db.commit()
    except SQLAlchemyError as error:
        db.rollback()
        logger.exception("Could not save messages for session %s", session_id)
        raise HTTPException(
            status_code=500, detail="Could not save the chat messages"
        ) from error
    db.refresh(user_message)
    db.refresh(assistant_message)

    return ChatTurnResponse(
        session_id=session_id,
        user_message=ChatMessageResponse.model_validate(user_message),
        assistant_message=ChatMessageResponse.model_validate(assistant_message),
    )


@router.post("/internal/purge")
def purge_stale_sessions(
    db: DbSession,
    x_admin_token: Annotated[str | None, Header()] = None,
) -> dict[str, int]:
    """Dipanggil cron eksternal. Menghapus sesi tak aktif > SESSION_TTL_DAYS."""
    if not settings.ADMIN_TOKEN:
        raise HTTPException(status_code=404, detail="Not found")
    if not x_admin_token or not hmac.compare_digest(
        x_admin_token, settings.ADMIN_TOKEN
    ):
        raise HTTPException(status_code=401, detail="Invalid token")

    cutoff = datetime.now(UTC) - timedelta(days=settings.SESSION_TTL_DAYS)
    stale = db.scalars(
        select(ChatSessionRecord).where(ChatSessionRecord.updated_at < cutoff)
    ).all()
    for s in stale:
        try:
            agent_service.delete_thread(s.id)
        except Exception:
            logger.exception("Could not delete checkpoint thread %s", s.id)
        db.delete(s)
    db.commit()
    return {"deleted": len(stale)}
