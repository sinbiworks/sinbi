from abc import ABC, abstractmethod
from pathlib import Path

from ....domain.strategies.learning_strategy import LearningStrategy


class TitanicUseCase(ABC):
    @abstractmethod
    def preprocess(self) -> None:
        ...

    @abstractmethod
    def modeling(self, strategy: LearningStrategy) -> None:
        ...

    @abstractmethod
    def learning(self, strategy: LearningStrategy | None = None) -> dict[str, float]:
        ...

    @abstractmethod
    def postprocessing(self, strategy: LearningStrategy | None = None) -> list[int]:
        ...

    @abstractmethod
    def submit(self, output_path: str | Path | None = None) -> list[dict[str, int]]:
        ...

    @classmethod
    @abstractmethod
    def model_scores(cls) -> dict:
        ...
