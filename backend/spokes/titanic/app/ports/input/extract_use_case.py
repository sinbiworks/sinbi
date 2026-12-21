from abc import ABC, abstractmethod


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
