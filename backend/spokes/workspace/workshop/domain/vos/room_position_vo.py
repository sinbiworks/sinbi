import re
from dataclasses import dataclass

from ..constants.workshop_constants import WorkshopConstants

SPOT_PATTERN = re.compile(r"^[a-z0-9-]{1,40}$")


@dataclass(frozen=True)
class RoomPositionVo:
    """방 안의 좌표와 상호작용 중인 물건(spot). 범위를 벗어나면 만들 수 없다."""

    x: float
    y: float
    spot: str | None = None

    def __post_init__(self):
        if not 0 <= self.x <= WorkshopConstants.ROOM_WIDTH or not 0 <= self.y <= WorkshopConstants.ROOM_HEIGHT:
            raise ValueError("방 좌표가 범위를 벗어났습니다.")
        if self.spot is not None and not SPOT_PATTERN.fullmatch(self.spot):
            raise ValueError("물건 이름 형식이 올바르지 않습니다.")
