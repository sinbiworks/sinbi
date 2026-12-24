from abc import ABC, abstractmethod


class FeatureRepositoryPort(ABC):
    """피처 파일 저장소. 저장하지 못하면 FeatureError(failed)를 올린다."""

    @abstractmethod
    def save(self, filename: str, content: bytes) -> None: ...
