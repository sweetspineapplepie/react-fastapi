from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class StoryOptionsSchema(BaseModel):
    text: str
    node_id: UUID | None = None


class StoryNodeBase(BaseModel):
    content: str
    is_ending: bool = False
    is_winning_ending: bool = False


class CompleteStoryNodeResponse(StoryNodeBase):
    id: UUID
    options: list[StoryOptionsSchema] = []

    model_config = ConfigDict(from_attributes=True)

class StoryBase(BaseModel):
    title: str
    session_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)

class CreateStoryRequest(BaseModel):
    theme: str


class CompleteStoryResponse(StoryBase):
    id: UUID
    created_at: datetime
    root_node: CompleteStoryNodeResponse
    all_nodes: dict[UUID, CompleteStoryNodeResponse]

    model_config = ConfigDict(from_attributes=True)