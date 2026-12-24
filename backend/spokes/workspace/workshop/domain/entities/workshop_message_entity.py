from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class WorkshopMessageEntity:
    """원탁 채팅 메시지 한 개. 보낸 사람은 이메일로 구분하고 화면에는 에이전트 이름만 보여 준다."""

    id: str
    email: str
    agent_name: str
    body: str
    created_at: datetime
