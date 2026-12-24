from datetime import datetime

from ....domain.entities.mail_entity import MailEntity
from ....domain.entities.student_entity import StudentEntity


class MailMapper:
    """Supabase 행 → 도메인 객체. 형식이 맞지 않으면 ValueError·KeyError·TypeError를 올린다."""

    def __init__(self):
        pass

    @staticmethod
    def text(value: object) -> str:
        if not isinstance(value, str):
            raise TypeError("text")
        return value

    @staticmethod
    def to_mail(row: dict[str, object]) -> MailEntity:
        return MailEntity(
            id=MailMapper.text(row["id"]), subject=MailMapper.text(row["subject"]),
            from_email=MailMapper.text(row["from_email"]),
            received_at=datetime.fromisoformat(MailMapper.text(row["received_at"])),
        )

    @staticmethod
    def to_student(row: dict[str, object]) -> StudentEntity:
        last_login_at = row["last_login_at"]
        student_id = row["id"]
        if not isinstance(student_id, int):
            raise TypeError("id")
        return StudentEntity(
            id=student_id, name=MailMapper.text(row["name"]), email=MailMapper.text(row["email"]),
            team=MailMapper.text(row["team"]), role=MailMapper.text(row["role"]),
            last_login_at=None if last_login_at is None else datetime.fromisoformat(MailMapper.text(last_login_at)),
        )

    @staticmethod
    def to_invitee(row: dict[str, object]) -> StudentEntity:
        """초대할 사람. 이메일은 소문자로 맞춘다."""
        return StudentEntity(id=int(str(row["id"])), name=str(row["name"]), email=str(row["email"]).strip().lower())
