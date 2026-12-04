from uuid import UUID

from langchain_core.output_parsers import PydanticOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_groq import ChatGroq
from sqlalchemy.orm import Session
from src.core.config import settings
from src.core.models import StoryLLMResponse, StoryNodeLLM
from src.core.prompts import STORY_PROMPT
from src.models.story import Story, StoryNode


class StoryGenerator:
    @classmethod
    def _get_llm(cls):
        return ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model=settings.BOT_MODEL,
            temperature=settings.BOT_TEMPERATURE,
            max_tokens=settings.BOT_MAX_TOKENS,
        )

    @classmethod
    def generator_story(
        cls, db: Session, session_id: UUID, theme: str = "fantasy"
    ) -> Story:
        llm = cls._get_llm()
        story_parser = PydanticOutputParser(pydantic_object=StoryLLMResponse)
        prompt = ChatPromptTemplate.from_messages(
            [
                ("system", STORY_PROMPT),
                ("human", f"create the story with this theme: {theme}"),
            ]
        ).partial(format_instructions=story_parser.get_format_instructions())
        story_chain = (prompt | llm | story_parser).with_retry(
            stop_after_attempt=3,
            wait_exponential_jitter=False,
        )
        story_structure = story_chain.invoke({})
        story_db = Story(title=story_structure.title, session_id=session_id)
        db.add(story_db)
        db.flush()

        cls._process_story_node(db, story_db.id, story_structure.rootNode, is_root=True)
        db.commit()
        return story_db

    @classmethod
    def _process_story_node(
        cls, db: Session, story_id: UUID, node_data: StoryNodeLLM, is_root: bool = False
    ) -> StoryNode:
        node = StoryNode(
            story_id=story_id,
            content=node_data.content,
            is_root=is_root,
            is_ending=node_data.isEnding,
            is_winning_ending=node_data.isWinningEnding,
            options=[],
        )
        db.add(node)
        db.flush()

        if not node.is_ending and node_data.options:
            options_list = []
            for option_data in node_data.options:
                child_node = cls._process_story_node(
                    db, story_id, option_data.nextNode, False
                )
                options_list.append(
                    {"text": option_data.text, "node_id": str(child_node.id)}
                )
            node.options = options_list
        db.flush()
        return node
