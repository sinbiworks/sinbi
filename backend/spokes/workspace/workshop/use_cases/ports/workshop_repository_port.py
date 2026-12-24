from abc import ABC, abstractmethod
from datetime import datetime

from ...domain.entities.team_member_entity import TeamMemberEntity
from ...domain.entities.workshop_entity import WorkshopEntity
from ...domain.entities.workshop_meeting_entity import WorkshopMeetingEntity
from ...domain.entities.workshop_message_entity import WorkshopMessageEntity
from ...domain.vos.room_position_vo import RoomPositionVo


class WorkshopRepositoryPort(ABC):
    """작업장 저장소. 실패하면 WorkshopError를 올린다."""

    @abstractmethod
    async def find_student(self, email: str) -> TeamMemberEntity | None: ...

    @abstractmethod
    async def mark_presence(self, email: str, online: bool, now: datetime) -> None: ...

    @abstractmethod
    async def find_agent_name(self, email: str) -> str | None: ...

    @abstractmethod
    async def save_agent(
        self, email: str, member: TeamMemberEntity, agent_name: str, role: str, character: str, now: datetime,
    ) -> None: ...

    @abstractmethod
    async def update_role(self, email: str, role: str, now: datetime) -> bool:
        """바뀐 에이전트가 있으면 True다."""

    @abstractmethod
    async def update_position(self, email: str, room: str, position: RoomPositionVo) -> bool:
        """바뀐 에이전트가 있으면 True다."""

    @abstractmethod
    async def clear_workshop_positions(self, team: str) -> None: ...

    @abstractmethod
    async def list_team_members(self, team: str) -> list[WorkshopEntity]: ...

    @abstractmethod
    async def find_meeting(self, team: str) -> WorkshopMeetingEntity | None: ...

    @abstractmethod
    async def save_gathered(self, team: str, gathered: bool, now: datetime) -> None: ...

    @abstractmethod
    async def save_lounge_call(self, team: str, call_id: str, email: str, agent_name: str, now: datetime) -> None: ...

    @abstractmethod
    async def list_messages(self, team: str, limit: int) -> list[WorkshopMessageEntity]:
        """팀의 최근 메시지를 오래된 것부터 돌려준다."""

    @abstractmethod
    async def save_message(self, team: str, email: str, agent_name: str, body: str, now: datetime) -> None: ...
