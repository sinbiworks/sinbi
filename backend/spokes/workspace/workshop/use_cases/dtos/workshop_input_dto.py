from dataclasses import dataclass

from ...domain.vos.room_position_vo import RoomPositionVo


@dataclass(frozen=True)
class WorkshopInputDto:
    """요청한 사람. 로그인 확인을 통과한 이메일과 관리자 여부."""

    email: str
    is_admin: bool


@dataclass(frozen=True)
class AgentSettingInputDto:
    agent_name: str
    role: str
    character: str


@dataclass(frozen=True)
class PositionInputDto:
    room: str
    position: RoomPositionVo
