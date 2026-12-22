from abc import ABC, abstractmethod
from pathlib import Path

from ...domain.strategies.learning_strategy import LearningStrategy
from ..dtos.titanic_input_dto import TitanicPassengerDto


class ExtractUseCase(ABC):
    @abstractmethod
    def summarize_data(self) -> dict[str, list[str] | list[dict[str, str | int]] | int | float]:
        ...

    @abstractmethod
    def summarize_features(self) -> list[dict[str, str | int | None]]:
        ...

    @abstractmethod
    def summarize_derived_features(self) -> list[dict[str, str | None]]:
        ...


class PreprocessUseCase(ABC):
    @abstractmethod
    def preprocess(self, selections: list[tuple[str, str]]) -> dict:
        ...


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


class PredictUseCase(ABC):
    @abstractmethod
    def predict_survival(self, passenger: TitanicPassengerDto) -> dict[str, bool]:
        ...
