from abc import ABC, abstractmethod
from datetime import datetime

from ...domain.entities.game_entity import GameEntity
from ...domain.entities.routine_entity import RoutineEntity
from ...domain.vos.report_body_vo import ReportBodyVo


class GameRepositoryPort(ABC):
    """개발일지·루틴 저장소. 실패하면 GameError를 올린다."""

    @abstractmethod
    async def save_report(self, subject: str, from_email: str, body: ReportBodyVo) -> None: ...

    @abstractmethod
    async def list_reports(self, limit: int) -> list[GameEntity]: ...

    @abstractmethod
    async def list_routines(self) -> list[RoutineEntity]: ...

    @abstractmethod
    async def create_routine(self, title: str, content: str, now: datetime) -> int:
        """만든 행 수를 돌려준다."""

    @abstractmethod
    async def update_routine(self, routine_id: str, title: str, content: str, now: datetime) -> int:
        """고친 행 수를 돌려준다."""

    @abstractmethod
    async def delete_routine(self, routine_id: str) -> int:
        """지운 행 수를 돌려준다."""
