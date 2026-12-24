from datetime import datetime

from ....domain.entities.team_member_entity import TeamMemberEntity
from ....domain.entities.workshop_entity import WorkshopEntity
from ....domain.entities.workshop_meeting_entity import WorkshopMeetingEntity
from ....domain.entities.workshop_message_entity import WorkshopMessageEntity
from ....domain.vos.room_position_vo import RoomPositionVo


class WorkshopMapper:
    """Supabase 행 ↔ 도메인 객체 변환. 형식이 맞지 않으면 ValueError·KeyError·TypeError를 올린다."""

    def __init__(self):
        pass

    @staticmethod
    def to_team_member(row: dict[str, object]) -> TeamMemberEntity:
        return TeamMemberEntity(name=str(row["name"]), team=str(row["team"]))

    @staticmethod
    def to_room_position(row: dict[str, object], room: str) -> RoomPositionVo | None:
        x, y, spot = row[f"{room}_x"], row[f"{room}_y"], row[f"{room}_spot"]
        if x is None or y is None:
            return None
        if not isinstance(x, (int, float)) or not isinstance(y, (int, float)) or not (spot is None or isinstance(spot, str)):
            raise TypeError(f"{room} position")
        return RoomPositionVo(x=float(x), y=float(y), spot=spot)

    @staticmethod
    def to_datetime(value: object) -> datetime | None:
        return datetime.fromisoformat(value) if isinstance(value, str) else None

    @staticmethod
    def to_workshop(row: dict[str, object]) -> WorkshopEntity:
        return WorkshopEntity(
            email=str(row["email"]), agent_name=str(row["agent_name"]),
            role=str(row["role"]), character=str(row["character"]),
            online=row["online"] is True, last_seen_at=WorkshopMapper.to_datetime(row["last_seen_at"]),
            lounge_position=WorkshopMapper.to_room_position(row, "lounge"),
            workshop_position=WorkshopMapper.to_room_position(row, "workshop"),
        )

    @staticmethod
    def to_meeting(row: dict[str, object]) -> WorkshopMeetingEntity:
        gathered = row["gathered"]
        if not isinstance(gathered, bool):
            raise TypeError("gathered")
        return WorkshopMeetingEntity(
            gathered=gathered,
            lounge_call_id=str(row["lounge_call_id"]) if row["lounge_call_id"] else None,
            lounge_call_email=str(row["lounge_call_email"]) if row["lounge_call_email"] is not None else None,
            lounge_call_agent=str(row["lounge_call_agent"]) if row["lounge_call_agent"] is not None else None,
            lounge_call_at=WorkshopMapper.to_datetime(row["lounge_call_at"]) if row["lounge_call_at"] else None,
        )

    @staticmethod
    def to_message(row: dict[str, object]) -> WorkshopMessageEntity:
        created_at = row["created_at"]
        if not isinstance(created_at, str):
            raise TypeError("created_at")
        return WorkshopMessageEntity(
            id=str(row["id"]), email=str(row["email"]), agent_name=str(row["agent_name"]),
            body=str(row["body"]), created_at=datetime.fromisoformat(created_at),
        )

    @staticmethod
    def position_row(room: str, position: RoomPositionVo) -> dict[str, object]:
        return {f"{room}_x": position.x, f"{room}_y": position.y, f"{room}_spot": position.spot}
