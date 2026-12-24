from dataclasses import dataclass

from ...domain.entities.mail_entity import MailEntity
from ...domain.entities.student_entity import StudentEntity


@dataclass(frozen=True)
class MailOutputDto:
    mails: list[MailEntity]


@dataclass(frozen=True)
class StudentListOutputDto:
    students: list[StudentEntity]


@dataclass(frozen=True)
class TeamInviteResultDto:
    student_id: int
    name: str
    email: str
    ok: bool
    message: str


@dataclass(frozen=True)
class TeamInviteOutputDto:
    results: list[TeamInviteResultDto]
