from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class StoryJobBase(BaseModel):
    theme: str


class StoryJobResponse(BaseModel):
    job_id: UUID | None = None
    status: str
    created_at: datetime
    story_id: UUID | None = None
    completed_at: datetime | None = None
    error: str | None = None

    model_config = ConfigDict(from_attributes=True)


class StoryJobCreate(StoryJobBase):
    pass
