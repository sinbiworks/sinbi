from typing import Annotated, Literal

from pydantic import UUID4, BaseModel, EmailStr, Field, StringConstraints

# 메일 관리자 API 계약. 필드명은 프론트엔드 lib/api-contract.ts와 같다.
MailSubject = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150, pattern=r"^[^\x00-\x1f\x7f]+$"),
]


class MailSchema:
    def __init__(self):
        pass


# 다른 API의 SuccessResponse와 같은 모양({ok: true})이다.
class MailSuccessResponse(BaseModel):
    ok: Literal[True]


class ContactAttachment(BaseModel):
    filename: str = Field(min_length=1, max_length=120, pattern=r"^[^/\\\x00-\x1f\x7f]+$")
    content: str


class ContactMail(BaseModel):
    reply_to: EmailStr
    subject: MailSubject
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    request_id: UUID4
    attachments: list[ContactAttachment] = Field(default_factory=list)


class AdminMail(BaseModel):
    id: str
    subject: str
    from_email: str
    received_at: str


class AdminMailList(BaseModel):
    mails: list[AdminMail]


class InboundMail(BaseModel):
    subject: Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)] = ""
    from_email: EmailStr
    to_email: EmailStr | None = None
    # 개발일지 메일(game@)일 때만 Worker가 원본 메일을 base64로 보낸다. 원본 2MB까지 받는다.
    raw_base64: Annotated[str, StringConstraints(max_length=2_800_000)] | None = None


class Student(BaseModel):
    id: int
    name: str
    email: str
    team: str
    role: str
    last_login_at: str | None


class StudentList(BaseModel):
    students: list[Student]


class AdminSendMail(BaseModel):
    to: EmailStr
    subject: MailSubject
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)]
    request_id: UUID4


class TeamInviteRequest(BaseModel):
    student_ids: Annotated[list[int], Field(min_length=1, max_length=20)]
    request_id: UUID4


class TeamInviteResult(BaseModel):
    student_id: int
    name: str
    email: str
    ok: bool
    message: str


class TeamInviteResponse(BaseModel):
    results: list[TeamInviteResult]
