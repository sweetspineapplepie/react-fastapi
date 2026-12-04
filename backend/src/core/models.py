from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class StoryNodeLLM(BaseModel):
    content: str = Field(description="the main content of story node")
    isEnding: bool = Field(description="whether this node is an ending node")
    isWinningEnding: bool = Field(
        description="whether this node is a winning ending node"
    )
    options: list[StoryOptionLLM] = Field(
        default_factory=list,
        description="2-3 choices for a non-ending node, or an empty list for an ending",
    )

    @model_validator(mode="before")
    @classmethod
    def fill_missing_flags(cls, data):
        # LLMs often omit the flags on leaf nodes: a node with no options is an ending.
        if isinstance(data, dict):
            data = dict(data)
            if not data.get("options"):
                data.setdefault("isEnding", True)
                data["options"] = []
            data.setdefault("isWinningEnding", False)
        return data

    @model_validator(mode="after")
    def validate_options(self) -> StoryNodeLLM:
        if self.isEnding and self.options:
            raise ValueError("Ending nodes must not have options")
        if not self.isEnding and len(self.options) not in (2, 3):
            raise ValueError("Non-ending nodes must have 2 or 3 options")
        if self.isWinningEnding and not self.isEnding:
            raise ValueError("Only ending nodes can be winning endings")
        return self


class StoryOptionLLM(BaseModel):
    text: str = Field(description="the choice shown to the user")
    nextNode: StoryNodeLLM = Field(
        description="A complete next story node with content, ending flags, and options"
    )


class StoryLLMResponse(BaseModel):
    title: str = Field(description="the title of the story")
    rootNode: StoryNodeLLM = Field(description="the root node of the story")


StoryNodeLLM.model_rebuild()
