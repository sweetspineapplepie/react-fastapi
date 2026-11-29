from contextlib import asynccontextmanager

import src.models.document  # noqa: F401  (daftarkan model sebelum create_all)
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text
from src.core.agent_service import agent_service
from src.core.config import settings
from src.core.embedding_service import embedding_service
from src.core.ingest_service import fail_interrupted
from src.core.limiter import limiter
from src.db.database import Base, engine
from src.routers import chat, job, story
from src.routers.documents import router as documents_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=engine)
    fail_interrupted()
    embedding_service.warmup()
    agent_service.start()
    yield
    agent_service.stop()

app = FastAPI(
    title="Game story",
    description="API to generate awesome stories",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

origins = [
    "http://localhost: 5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(story.router, prefix=settings.API_PREFIX)
app.include_router(job.router, prefix=settings.API_PREFIX)
app.include_router(chat.router, prefix=settings.API_PREFIX)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]
app.include_router(documents_router, prefix=settings.API_PREFIX)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
