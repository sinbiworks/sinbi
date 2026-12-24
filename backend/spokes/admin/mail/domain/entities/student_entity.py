from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class StudentEntity:
    """수강생 명단의 한 사람. 비밀번호 해시는 다루지 않는다."""

    id: int
    name: str
    email: str
    team: str = ""
    role: str = ""
    last_login_at: datetime | None = None
