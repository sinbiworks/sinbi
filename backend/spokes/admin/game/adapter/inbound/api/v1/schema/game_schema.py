from typing import Annotated, Literal

from pydantic import UUID4, BaseModel, StringConstraints

# 게임 관리자 API 계약. 필드명은 프론트엔드 lib/api-contract.ts와 같다.
RoutineTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
RoutineContent = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]


class GameSchema:
    def __init__(self):
        pass


# 다른 API의 SuccessResponse와 같은 모양({ok: true})이다.
class GameSuccessResponse(BaseModel):
    ok: Literal[True]


class GameReport(BaseModel):
    id: str
    subject: str
    from_email: str
    body_html: str
    body_text: str
    received_at: str


class GameReportList(BaseModel):
    reports: list[GameReport]


class RoutineSave(BaseModel):
    id: UUID4 | None = None
    title: RoutineTitle
    content: RoutineContent


class RoutineDelete(BaseModel):
    id: UUID4


class Routine(BaseModel):
    id: str
    title: str
    content: str
    updated_at: str


class RoutineList(BaseModel):
    routines: list[Routine]
