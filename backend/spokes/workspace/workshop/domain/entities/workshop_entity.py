from dataclasses import dataclass
from datetime import datetime

from ..constants.workshop_constants import WorkshopConstants
from ..vos.room_position_vo import RoomPositionVo


@dataclass(frozen=True)
class WorkshopEntity:
    """팀원 한 명의 에이전트. 이메일로 구분한다."""

    email: str
    agent_name: str
    role: str
    character: str
    online: bool
    last_seen_at: datetime | None
    lounge_position: RoomPositionVo | None
    workshop_position: RoomPositionVo | None

    def is_present(self, now: datetime) -> bool:
        """접속 중으로 표시돼 있고 마지막 활동이 접속 판정 시간 안이면 접속 중이다."""
        if not self.online or self.last_seen_at is None:
            return False
        return now - self.last_seen_at <= WorkshopConstants.PRESENCE_TIMEOUT

    def is_at_meeting_table(self) -> bool:
        """작업장 가운데 원탁 의자에 앉아 있으면 True다."""
        return self.workshop_position is not None and self.workshop_position.spot in WorkshopConstants.MEETING_SPOTS
