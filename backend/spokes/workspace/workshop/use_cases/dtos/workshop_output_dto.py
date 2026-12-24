from dataclasses import dataclass
from datetime import datetime

from ...domain.vos.room_position_vo import RoomPositionVo


@dataclass(frozen=True)
class TeamAccessOutputDto:
    name: str
    team: str


@dataclass(frozen=True)
class MemberOutputDto:
    """화면에 보여 줄 팀원 에이전트. 실명과 이메일은 담지 않는다."""

    agent_name: str
    role: str
    character: str
    is_me: bool
    is_online: bool
    lounge_position: RoomPositionVo | None
    workshop_position: RoomPositionVo | None


@dataclass(frozen=True)
class LoungeCallOutputDto:
    id: str
    agent_name: str
    is_mine: bool


@dataclass(frozen=True)
class WorkshopOutputDto:
    """작업장·라운지 화면 상태: 팀원 목록과 모임 상태."""

    members: list[MemberOutputDto]
    gathered: bool
    lounge_call: LoungeCallOutputDto | None
    chat_open: bool


@dataclass(frozen=True)
class MessageOutputDto:
    """화면에 보여 줄 채팅 메시지. 이메일은 담지 않는다."""

    id: str
    agent_name: str
    body: str
    is_mine: bool
    created_at: datetime


@dataclass(frozen=True)
class MessageListOutputDto:
    """원탁 채팅 상태. 채팅이 닫혀 있으면 메시지는 비어 있다."""

    chat_open: bool
    messages: list[MessageOutputDto]
