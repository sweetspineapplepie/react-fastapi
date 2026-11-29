from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class DocumentResponse(BaseModel):
    id: UUID
    title: str
    source_type: str
    source_url: str | None
    status: str  # processing | ready | failed
    error: str | None
    page_count: int
    chunk_count: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UrlIngestRequest(BaseModel):
    url: HttpUrl


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    k: int = Field(default=4, ge=1, le=10)


class SearchHitResponse(BaseModel):
    document_id: UUID
    title: str
    page: int
    content: str
    score: float
