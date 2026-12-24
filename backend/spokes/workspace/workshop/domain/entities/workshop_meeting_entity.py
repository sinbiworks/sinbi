from dataclasses import dataclass
from datetime import datetime

from ..constants.workshop_constants import WorkshopConstants
from .workshop_entity import WorkshopEntity


@dataclass(frozen=True)
class WorkshopMeetingEntity:
    """팀의 모임 상태와 마지막 라운지 모임 요청."""

    gathered: bool
    lounge_call_id: str | None
    lounge_call_email: str | None
    lounge_call_agent: str | None
    lounge_call_at: datetime | None

    def has_active_lounge_call(self, now: datetime) -> bool:
        """라운지 모임 요청은 유효 시간 안에서만 다른 팀원에게 보인다."""
        if not self.lounge_call_id or self.lounge_call_at is None:
            return False
        return now - self.lounge_call_at <= WorkshopConstants.LOUNGE_CALL_TTL

    @staticmethod
    def is_chat_open(gathered: bool, agents: list[WorkshopEntity], now: datetime) -> bool:
        """원탁 채팅은 관리자가 모두 모았거나, 접속한 팀원(최소 인원 이상)이 모두 원탁 의자에 앉았을 때 열린다."""
        if gathered:
            return True
        present = [agent for agent in agents if agent.is_present(now)]
        return len(present) >= WorkshopConstants.CHAT_MIN_MEMBERS and all(agent.is_at_meeting_table() for agent in present)
