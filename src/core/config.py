import re
from typing import Annotated, Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )

    API_PREFIX: str = "/api"
    DEBUG: bool = False
    DATABASE_URL: str
    ALLOWED_ORIGINS: Annotated[list[str], NoDecode] = []

    # Provider
    GROQ_API_KEY: str
    TAVILY_API_KEY: str
    BOT_MODEL: str = "openai/gpt-oss-120b"
    BOT_TEMPERATURE: float = 0.7
    BOT_MAX_TOKENS: int = 1024
    BOT_RECURSION_LIMIT: int = 10
    BOT_SYSTEM_PROMPT: str = (
        "You are a helpful assistant. Use provider tools whenever needed. "
        "For a person's profile call get_user_profile and reply with its JSON as is."
    )

    # Cookie sesi anonim
    COOKIE_NAME: str = "chat_sid"
    COOKIE_MAX_AGE_DAYS: int = 30
    COOKIE_SECURE: bool = False  # True di production (https)
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"  # "none" bila beda domain

    # Pembatasan
    MAX_INPUT_CHARS: int = 2000
    MAX_MESSAGES_PER_SESSION: int = 100
    DAILY_GLOBAL_LIMIT: int = 2000
    RATE_LIMIT_MESSAGES: str = "10/minute"
    RATE_LIMIT_NEW_SESSION: str = "10/hour"
    SESSION_TTL_DAYS: int = 30

    # Opsional
    TURNSTILE_SECRET: str = ""  # kosong = captcha dimatikan
    ADMIN_TOKEN: str = ""  # kosong = endpoint purge dimatikan

    # RAG
    EMBEDDING_MODEL: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    EMBEDDING_DIM: int = 384
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 80
    MAX_PDF_MB: int = 10
    MAX_PDF_PAGES: int = 200
    MAX_DOCS_PER_SESSION: int = 5
    MAX_CHUNKS_PER_DOC: int = 2000
    URL_FETCH_TIMEOUT_S: int = 20
    RATE_LIMIT_UPLOAD: str = "10/hour"

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_allowed_origins(cls, v):
        if isinstance(v, str):
            return [o.strip() for o in v.split(",") if o.strip()]
        return v

    @property
    def psycopg_url(self) -> str:
        # SQLAlchemy: "postgresql+psycopg://", psycopg murni: "postgresql://"
        return re.sub(r"^postgresql\+\w+://", "postgresql://", self.DATABASE_URL)


settings = Settings()  # type: ignore[call-arg]
