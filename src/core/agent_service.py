import threading
from collections.abc import Iterator
from contextlib import contextmanager
from uuid import UUID

from langchain.agents import create_agent
from langchain.agents.middleware import SummarizationMiddleware
from langchain_core.messages import HumanMessage, RemoveMessage
from langchain_core.runnables import RunnableConfig
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langchain_tavily import TavilySearch
from langgraph.checkpoint.postgres import PostgresSaver
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from pydantic import BaseModel, Field
from src.core.config import settings


class SessionBusyError(Exception):
    """Sesi ini masih memproses pesan sebelumnya."""


class User(BaseModel):
    name: str | None = Field(default=None, description="The name of the user")
    age: int | None = Field(default=None, description="Age, null if not stated")
    companies: list[str] = Field(default_factory=list)
    net_worth: str | None = Field(default=None, description="Null if not stated")


def _to_text(content: object) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            b.get("text", "") if isinstance(b, dict) else str(b) for b in content
        )
    return str(content)


class AgentService:
    def __init__(self) -> None:
        self._pool: ConnectionPool | None = None
        self._checkpointer: PostgresSaver | None = None
        self._agent = None
        self._busy: set[str] = set()
        self._busy_lock = threading.Lock()

    # ---------- lifecycle ----------
    def start(self) -> None:
        self._pool = ConnectionPool(
            conninfo=settings.psycopg_url,
            max_size=5,
            kwargs={
                "autocommit": True,  # wajib untuk PostgresSaver
                "row_factory": dict_row,  # wajib untuk PostgresSaver
                "prepare_threshold": None,  # aman untuk pooler Supabase
            },
            open=True,
        )
        self._checkpointer = PostgresSaver(self._pool)  # type: ignore[arg-type]
        self._checkpointer.setup()

        client = ChatGroq(
            model=settings.BOT_MODEL,
            temperature=settings.BOT_TEMPERATURE,
            max_tokens=settings.BOT_MAX_TOKENS,
            api_key=settings.GROQ_API_KEY,  # type: ignore[arg-type]
        )
        search_tool = TavilySearch(
            max_results=3,
            tavily_api_key=settings.TAVILY_API_KEY,  # type: ignore[arg-type]
        )
        structured_llm = client.with_structured_output(User, method="json_schema")

        @tool
        def get_user_profile(name: str) -> dict:
            """Get the structured profile (name, age, companies, net worth) of a
            well-known public figure. For any other question use the search tool."""
            results = search_tool.invoke({"query": f"{name} age companies net worth"})
            profile = structured_llm.invoke(
                f"Extract the profile of {name} from the search results below. "
                f"Use null when a value is not stated; do not guess.\n\n{results}"
            )
            return User.model_validate(profile).model_dump()

        self._agent = create_agent(
            model=client,
            tools=[search_tool, get_user_profile],
            system_prompt=settings.BOT_SYSTEM_PROMPT,
            checkpointer=self._checkpointer,
            middleware=[
                SummarizationMiddleware(
                    model=client, trigger=("tokens", 4000), keep=("messages", 10)
                )
            ],
        )

    def stop(self) -> None:
        if self._pool is not None:
            self._pool.close()

    # ---------- guard: satu request aktif per sesi ----------
    @contextmanager
    def _session_guard(self, key: str) -> Iterator[None]:
        with self._busy_lock:
            if key in self._busy:
                raise SessionBusyError(key)
            self._busy.add(key)
        try:
            yield
        finally:
            with self._busy_lock:
                self._busy.discard(key)

    # ---------- API ----------
    def reply(self, session_id: UUID, message: str) -> str:
        if self._agent is None:
            raise RuntimeError("AgentService.start() belum dipanggil")

        key = str(session_id)
        config: RunnableConfig = {
            "configurable": {"thread_id": key},
            "recursion_limit": settings.BOT_RECURSION_LIMIT,
        }

        with self._session_guard(key):
            before = len(self._agent.get_state(config).values.get("messages", []))
            try:
                response = self._agent.invoke(
                    {"messages": [HumanMessage(content=message)]}, config=config
                )
            except Exception:
                # Batalkan giliran yang gagal agar tool call tanpa jawaban
                # tidak merusak giliran berikutnya.
                extra = self._agent.get_state(config).values.get("messages", [])[
                    before:
                ]
                if extra:
                    self._agent.update_state(
                        config,
                        {"messages": [RemoveMessage(id=m.id) for m in extra if m.id]},
                    )
                raise

        text = _to_text(response["messages"][-1].content).strip()
        if not text:
            raise ValueError("Empty response from LLM")
        return text

    def delete_thread(self, session_id: UUID) -> None:
        if self._checkpointer is not None:
            self._checkpointer.delete_thread(str(session_id))


agent_service = AgentService()
