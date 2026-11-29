import threading

from fastembed import TextEmbedding
from src.core.config import settings


class EmbeddingService:
    def __init__(self) -> None:
        self._model: TextEmbedding | None = None
        self._lock = threading.Lock()

    def _get(self) -> TextEmbedding:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    self._model = TextEmbedding(model_name=settings.EMBEDDING_MODEL)
        return self._model

    def warmup(self) -> None:
        self._get()

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [v.tolist() for v in self._get().embed(texts, batch_size=32)]

    def embed_query(self, text: str) -> list[float]:
        return next(iter(self._get().embed([text]))).tolist()


embedding_service = EmbeddingService()
