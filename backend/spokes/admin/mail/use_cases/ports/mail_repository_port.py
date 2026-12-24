from abc import ABC, abstractmethod

from ...domain.entities.mail_entity import MailEntity
from ...domain.entities.student_entity import StudentEntity


class MailRepositoryPort(ABC):
    """받은 메일·수강생 저장소. 실패하면 MailError를 올린다."""

    @abstractmethod
    async def save_inbound(self, subject: str, from_email: str) -> None: ...

    @abstractmethod
    async def list_inbound(self, limit: int) -> list[MailEntity]: ...

    @abstractmethod
    async def list_students(self) -> list[StudentEntity]: ...

    @abstractmethod
    async def find_team_students(self, team: str, student_ids: list[int]) -> list[StudentEntity]: ...
