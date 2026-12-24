from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class RoutineEntity:
    """게임 관리자 페이지에 저장한 루틴 지시문. 저장만 하고 실행하거나 예약하지 않는다."""

    id: str
    title: str
    content: str
    updated_at: datetime
