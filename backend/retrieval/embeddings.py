"""Optional sentence embeddings. Without them, search uses words only."""

import logging
from typing import Protocol

logger = logging.getLogger(__name__)


class Embedder(Protocol):
    name: str

    def embed(self, texts: list[str]) -> list[bytes]: ...

    def similarities(self, query: str, vectors: list[bytes]) -> list[float]: ...


class FastEmbedder:
    """Runs a fastembed model on this computer. The first use downloads the model."""

    def __init__(self, model: str) -> None:
        from fastembed import TextEmbedding

        self.name = model
        self._model = TextEmbedding(model_name=model)

    def embed(self, texts: list[str]) -> list[bytes]:
        return [_unit(vector).tobytes() for vector in self._model.passage_embed(texts)]

    def similarities(self, query: str, vectors: list[bytes]) -> list[float]:
        import numpy

        matrix = numpy.frombuffer(b"".join(vectors), dtype="float32").reshape(len(vectors), -1)
        return (matrix @ _unit(next(iter(self._model.query_embed(query))))).tolist()


def _unit(vector):
    import numpy

    return (vector / numpy.linalg.norm(vector)).astype("float32")


def load_embedder(model: str) -> Embedder | None:
    if not model:
        return None
    try:
        return FastEmbedder(model)
    except Exception as error:  # a missing package, an unknown name or a failed download
        logger.warning(
            "Embedding model not available (%s). Using word search only.", type(error).__name__
        )
        return None
