from abc import ABC, abstractmethod


class SeoulRepositoryPort(ABC):
    """서울 원본 데이터(xlsx·csv)를 읽어 자치구별 행으로 돌려준다. 형식이 맞지 않으면 ValueError를 올린다."""

    @abstractmethod
    def load_cctv_rows(self) -> list[dict[str, str | int]]:
        """2025년 자치구별 CCTV 수(계 행 제외)."""

    @abstractmethod
    def load_crime_rows(self) -> list[dict[str, str | int]]:
        """2021년 자치구별 5대 범죄 발생·검거 합계."""

    @abstractmethod
    def load_population_rows(self) -> list[dict[str, str | int]]:
        """2025년 자치구별 총 인구수(계 행 제외)."""
