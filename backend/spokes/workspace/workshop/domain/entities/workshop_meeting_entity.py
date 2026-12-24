from dataclasses import dataclass
from datetime import datetime

from ..constants.workshop_constants import WorkshopConstants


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
