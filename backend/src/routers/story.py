from datetime import datetime
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, BackgroundTasks, Cookie, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from src.core.config import settings
from src.core.story_generator import StoryGenerator
from src.db.database import SessionLocal, get_db
from src.models.job import StoryJob
from src.models.story import Story, StoryNode
from src.schemas.job import StoryJobResponse
from src.schemas.story import (
    CompleteStoryNodeResponse,
    CompleteStoryResponse,
    CreateStoryRequest,
)

router = APIRouter(prefix="/stories", tags=["stories"])


def get_session_id(
    session_id: Annotated[UUID | None, Cookie()] = None,
) -> UUID:
    if not session_id:
        session_id = uuid4()
    return session_id


DbSession = Annotated[Session, Depends(get_db)]
SessionId = Annotated[UUID, Depends(get_session_id)]


@router.post("/create", response_model=StoryJobResponse)
def create_story(
    request: CreateStoryRequest,
    background_task: BackgroundTasks,
    response: Response,
    session_id: SessionId,
    db: DbSession,
):
    response.set_cookie(
        key="session_id",
        value=str(session_id),
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )

    job_id = uuid4()
    job = StoryJob(
        job_id=job_id, session_id=session_id, theme=request.theme, status="pending"
    )
    db.add(job)
    db.commit()

    background_task.add_task(
        generate_story_task, job_id=job_id, theme=request.theme, session_id=session_id
    )

    return job


def generate_story_task(job_id: UUID, theme: str, session_id: UUID):
    db = SessionLocal()

    try:
        job = db.query(StoryJob).filter(StoryJob.job_id == job_id).first()
        if not job:
            return

        try:
            job.status = "processing"
            db.commit()
            story = StoryGenerator.generator_story(db, session_id, theme)
            job.story_id = story.id
            job.status = "completed"
            job.completed_at = datetime.now()
            db.commit()

        except Exception as e:  # noqa: BLE001 - mark the background job failed on any task error
            db.rollback()
            job.status = "failed"
            job.completed_at = datetime.now()
            job.error = str(e)
            db.commit()

    finally:
        db.close()


@router.get("/{story_id}/complete", response_model=CompleteStoryResponse)
def get_complete_story(story_id: UUID, db: DbSession):
    story = db.query(Story).filter(Story.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")
    return build_complete_story_tree(db, story)


def build_complete_story_tree(db: Session, story: Story) -> CompleteStoryResponse:

    nodes = db.query(StoryNode).filter(StoryNode.story_id == story.id).all()
    node_responses = {
        node.id: CompleteStoryNodeResponse.model_validate(node) for node in nodes
    }
    root_node = next((node for node in nodes if node.is_root), None)
    if root_node is None:
        raise HTTPException(status_code=404, detail="Story root node not found")

    return CompleteStoryResponse(
        id=story.id,
        title=story.title,
        session_id=story.session_id,
        created_at=story.created_at,
        root_node=node_responses[root_node.id],
        all_nodes=node_responses,
    )
