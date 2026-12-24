from datetime import datetime

from ....domain.entities.game_entity import GameEntity
from ....domain.entities.routine_entity import RoutineEntity


class GameMapper:
    """Supabase 행 → 도메인 객체. 형식이 맞지 않으면 ValueError·KeyError·TypeError를 올린다."""

    def __init__(self):
        pass

    @staticmethod
    def text(value: object) -> str:
        if not isinstance(value, str):
            raise TypeError("text")
        return value

    @staticmethod
    def to_report(row: dict[str, object]) -> GameEntity:
        return GameEntity(
            id=str(row["id"]), subject=GameMapper.text(row["subject"]), from_email=GameMapper.text(row["from_email"]),
            body_html=GameMapper.text(row["body_html"]), body_text=GameMapper.text(row["body_text"]),
            received_at=datetime.fromisoformat(GameMapper.text(row["received_at"])),
        )

    @staticmethod
    def to_routine(row: dict[str, object]) -> RoutineEntity:
        return RoutineEntity(
            id=str(row["id"]), title=GameMapper.text(row["title"]), content=GameMapper.text(row["content"]),
            updated_at=datetime.fromisoformat(GameMapper.text(row["updated_at"])),
        )
