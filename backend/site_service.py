from base64 import b64decode
from datetime import datetime, timedelta, timezone
from email import message_from_bytes, policy as email_policy
from email.message import EmailMessage
import hmac
import os
from pathlib import Path
import re
import secrets
from typing import Annotated, Literal

import httpx
import resend
from fastapi import HTTPException
from pydantic import BaseModel, EmailStr, Field, StringConstraints, UUID4, ValidationError

if __package__:
    from .spokes.workspace.workshop.adapter.outbound.repositories.supabase_workshop_repository import (
        SupabaseWorkshopRepository,
    )
    from .spokes.workspace.workshop.use_cases.interactors.workshop_interactor import WorkshopInteractor
else:
    from spokes.workspace.workshop.adapter.outbound.repositories.supabase_workshop_repository import (
        SupabaseWorkshopRepository,
    )
    from spokes.workspace.workshop.use_cases.interactors.workshop_interactor import WorkshopInteractor


CAPITALS = {
    "한국": "서울",
    "대한민국": "서울",
    "미국": "워싱턴 D.C.",
    "일본": "도쿄",
    "중국": "베이징",
}

PLANETS = {
    "수성": "1번째",
    "금성": "2번째",
    "지구": "3번째",
    "화성": "4번째",
    "목성": "5번째",
    "토성": "6번째",
    "천왕성": "7번째",
    "해왕성": "8번째",
}

CURRENCIES = {
    "한국": "원",
    "미국": "달러",
    "일본": "엔",
    "중국": "위안",
    "영국": "파운드",
}

DEMO_INQUIRIES = [
    {"id": 1, "title": "대화 기록은 어디에서 확인하나요?", "date": "12.07", "status": "답변 대기"},
    {"id": 2, "title": "일정 알림 시간을 바꾸고 싶어요", "date": "12.07", "status": "답변 대기"},
    {"id": 3, "title": "비밀번호 변경은 어떻게 하나요?", "date": "12.06", "status": "답변 완료"},
]

# 수도와 화폐 질문에 공통으로 쓰는 질문 끝맺음
QUESTION_END = (
    r"(?:\s*[는은가])?\s*"
    r"(?:어딘가|어디(?:야|예요|인가|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭔가|뭐(?:야|예요|죠|인가요)?|무엇(?:인가|인가요|입니까)?|알려\s*줘)?"
    r"\s*[?!.]*"
)

CAPITAL_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국)(?:\s*의)?\s*수도" + QUESTION_END
)

PLANET_QUESTION = re.compile(
    r"(수성|금성|지구|화성|목성|토성|천왕성|해왕성)(?:\s*[는은])?\s*"
    r"(?:몇\s*번째(?:\s*행성)?(?:\s*(?:이야|야|예요|인가|인가요|입니까))?|"
    r"어디(?:야|예요|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭐(?:야|예요|죠)?|알려\s*줘)?\s*[?!.]*"
)

CURRENCY_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국|영국)(?:\s*의)?\s*(?:화폐\s*단위|화폐|통화)"
    + QUESTION_END
)


class Credentials(BaseModel):
    email: str = Field(min_length=1)
    password: str = Field(min_length=1)


class SessionUser(BaseModel):
    email: str = Field(min_length=1)
    is_admin: bool = False


class Session(BaseModel):
    access_token: str = Field(min_length=1)
    expires_in: int = Field(gt=0)
    user: SessionUser


class Question(BaseModel):
    question: str


class ChatAnswer(BaseModel):
    answer: str


class SuccessResponse(BaseModel):
    ok: Literal[True]


class Inquiry(BaseModel):
    id: int
    title: str
    date: str
    status: Literal["답변 대기", "답변 완료"]


class InquiryOverview(BaseModel):
    inquiries: list[Inquiry]
    total_count: int
    waiting_count: int


CONTACT_ATTACHMENT_LIMIT = 3 * 1024 * 1024
CONTACT_ATTACHMENT_EXTENSIONS = {
    ".avif", ".bmp", ".gif", ".heic", ".heif", ".jpeg", ".jpg", ".png",
    ".tif", ".tiff", ".webp", ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
}
CONTACT_TO_EMAIL = "hello@sinbiworks.com"
# Resend에서 인증한 sinbiworks.com 도메인 주소로 보낸다. CONTACT_FROM_EMAIL로 바꿀 수 있다.
CONTACT_FROM_DEFAULT = "Sinbi <noreply@sinbiworks.com>"
CONTACT_SEND_ERROR = "메일을 발송하지 못했습니다. 잠시 후 다시 시도하거나 메일 앱을 이용해 주세요."


class ContactAttachment(BaseModel):
    filename: str = Field(min_length=1, max_length=120, pattern=r"^[^/\\\x00-\x1f\x7f]+$")
    content: str


class ContactMail(BaseModel):
    reply_to: EmailStr
    subject: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150, pattern=r"^[^\x00-\x1f\x7f]+$")]
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    request_id: UUID4
    attachments: list[ContactAttachment] = Field(default_factory=list)


async def send_contact_mail(data: ContactMail) -> SuccessResponse:
    if len(data.attachments) > 3:
        raise HTTPException(422, "첨부파일은 최대 3개까지 보낼 수 있습니다.")

    total_bytes = 0
    for attachment in data.attachments:
        if Path(attachment.filename).suffix.lower() not in CONTACT_ATTACHMENT_EXTENSIONS:
            raise HTTPException(422, "지원하지 않는 첨부파일 형식입니다.")
        if len(attachment.content) > (CONTACT_ATTACHMENT_LIMIT // 3) * 4:
            raise HTTPException(413, "첨부파일의 총 용량은 3MB까지입니다.")
        try:
            decoded = b64decode(attachment.content, validate=True)
        except ValueError as error:
            raise HTTPException(422, "첨부파일을 읽을 수 없습니다.") from error
        if not decoded:
            raise HTTPException(422, "빈 파일은 첨부할 수 없습니다.")
        total_bytes += len(decoded)
        if total_bytes > CONTACT_ATTACHMENT_LIMIT:
            raise HTTPException(413, "첨부파일의 총 용량은 3MB까지입니다.")

    api_key = os.getenv("RESEND_API_KEY")
    if not api_key:
        raise HTTPException(503, "직접 발송 설정이 필요합니다. 메일 앱을 이용해 주세요.")

    try:
        async with httpx.AsyncClient(timeout=12) as client:
            result = await client.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Idempotency-Key": f"contact-mail/{data.request_id}",
                },
                json={
                    "from": os.getenv("CONTACT_FROM_EMAIL") or CONTACT_FROM_DEFAULT,
                    "to": [CONTACT_TO_EMAIL],
                    "reply_to": data.reply_to,
                    "subject": f"[Sinbi] {data.subject}",
                    "text": data.message,
                    "attachments": [attachment.model_dump() for attachment in data.attachments],
                },
            )
    except httpx.RequestError as error:
        raise HTTPException(502, CONTACT_SEND_ERROR) from error

    if result.status_code == 429:
        raise HTTPException(429, "발송 요청이 많습니다. 잠시 후 다시 시도해 주세요.")
    if not result.is_success:
        print(f"[contact-mail] Resend {result.status_code}: {result.text[:300]}")
        raise HTTPException(502, CONTACT_SEND_ERROR)
    try:
        payload = result.json()
    except ValueError as error:
        raise HTTPException(502, CONTACT_SEND_ERROR) from error
    if not isinstance(payload, dict) or not isinstance(payload.get("id"), str):
        raise HTTPException(502, CONTACT_SEND_ERROR)
    return SuccessResponse(ok=True)


KST = timezone(timedelta(hours=9))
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


GAME_REPORT_EMAIL = "game@sinbiworks.com"


class GameReport(BaseModel):
    id: str
    subject: str
    from_email: str
    body_html: str
    body_text: str
    received_at: str


class GameReportList(BaseModel):
    reports: list[GameReport]


def require_inbound_secret(secret: str | None) -> None:
    """Cloudflare Email Worker가 보낸 요청인지 공유 비밀값으로 확인한다."""
    expected = os.getenv("INBOUND_MAIL_SECRET")
    if not expected:
        raise HTTPException(503, "INBOUND_MAIL_SECRET 설정이 필요합니다.")
    if not secret or not hmac.compare_digest(secret, expected):
        raise HTTPException(401, "허용되지 않은 요청입니다.")


async def inbound_mails_request(method: str, *, params: dict[str, str] | None = None, body: dict[str, str] | None = None) -> httpx.Response:
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise HTTPException(503, "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.request(
                method, f"{url.rstrip('/')}/rest/v1/inbound_mails",
                headers={"apikey": key, "Prefer": "return=minimal"}, params=params, json=body,
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "메일 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "메일 저장소 요청에 실패했습니다.")
    return result


async def save_inbound_mail(data: InboundMail) -> SuccessResponse:
    """game@로 온 메일은 개발일지로, 나머지는 hello@ 받은 메일 목록으로 저장한다."""
    if data.to_email and str(data.to_email).lower() == GAME_REPORT_EMAIL:
        return await save_game_report(data)
    await inbound_mails_request("POST", body={"subject": data.subject, "from_email": str(data.from_email)})
    return SuccessResponse(ok=True)


def parse_report_body(raw_base64: str) -> tuple[str, str]:
    """원본 메일에서 HTML 본문과 텍스트 본문을 꺼낸다. 없는 쪽은 빈 문자열이다."""
    try:
        raw = b64decode(raw_base64, validate=True)
    except ValueError as error:
        raise HTTPException(422, "메일 원본 형식이 올바르지 않습니다.") from error
    message = message_from_bytes(raw, policy=email_policy.default)
    if not isinstance(message, EmailMessage):
        raise HTTPException(422, "메일 원본을 읽을 수 없습니다.")
    bodies = []
    for kind in ("html", "plain"):
        part = message.get_body(preferencelist=(kind,))
        try:
            content = part.get_content() if isinstance(part, EmailMessage) else ""
        except (LookupError, ValueError, KeyError):
            content = ""
        bodies.append(content if isinstance(content, str) else "")
    return bodies[0], bodies[1]


async def save_game_report(data: InboundMail) -> SuccessResponse:
    if not data.raw_base64:
        raise HTTPException(422, "개발일지 메일 본문이 없습니다.")
    body_html, body_text = parse_report_body(data.raw_base64)
    if not body_html.strip() and not body_text.strip():
        raise HTTPException(422, "개발일지 메일에서 본문을 찾지 못했습니다.")
    endpoint, headers = workshop_table_endpoint("game_reports")
    row = {"subject": data.subject, "from_email": str(data.from_email), "body_html": body_html, "body_text": body_text}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.post(endpoint, headers={**headers, "Prefer": "return=minimal"}, json=row)
    except httpx.RequestError as error:
        raise HTTPException(502, "개발일지 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "개발일지를 저장하지 못했습니다.")
    return SuccessResponse(ok=True)


async def list_game_reports() -> GameReportList:
    """game@sinbiworks.com으로 받은 개발일지를 최근 순으로 30건까지 돌려준다."""
    endpoint, headers = workshop_table_endpoint("game_reports")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.get(endpoint, headers=headers, params={
                "select": "id,subject,from_email,body_html,body_text,received_at",
                "order": "received_at.desc", "limit": "30",
            })
    except httpx.RequestError as error:
        raise HTTPException(502, "개발일지 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "개발일지 목록 요청에 실패했습니다.")
    try:
        reports = [
            GameReport(
                id=str(row["id"]), subject=row["subject"], from_email=row["from_email"],
                body_html=row["body_html"], body_text=row["body_text"],
                received_at=f"{datetime.fromisoformat(row['received_at']).astimezone(KST):%Y.%m.%d %H:%M}",
            )
            for row in result.json()
        ]
    except (ValueError, KeyError, TypeError, ValidationError) as error:
        raise HTTPException(502, "개발일지 목록 형식이 올바르지 않습니다.") from error
    return GameReportList(reports=reports)


async def list_contact_mails() -> AdminMailList:
    """hello@sinbiworks.com으로 받은 메일을 최근 순으로 100건까지 돌려준다."""
    result = await inbound_mails_request("GET", params={
        "select": "id,subject,from_email,received_at", "order": "received_at.desc", "limit": "100",
    })
    try:
        mails = []
        for row in result.json():
            received_at = datetime.fromisoformat(row["received_at"]).astimezone(KST)
            mails.append(AdminMail(
                id=row["id"],
                subject=row["subject"],
                from_email=row["from_email"],
                received_at=f"{received_at:%Y.%m.%d %H:%M}",
            ))
    except (ValueError, KeyError, TypeError) as error:
        raise HTTPException(502, "메일 목록 형식이 올바르지 않습니다.") from error
    return AdminMailList(mails=mails)


class Student(BaseModel):
    id: int
    name: str
    email: str
    team: str
    role: str
    last_login_at: str | None


class StudentList(BaseModel):
    students: list[Student]


async def list_students() -> StudentList:
    """주소록에 보여 줄 students 테이블의 수강생 목록을 번호 순으로 돌려준다. password_hash는 읽지 않는다."""
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise HTTPException(503, "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.get(
                f"{url.rstrip('/')}/rest/v1/students",
                headers={"apikey": key},
                params={"select": "id,name,email,team,role,last_login_at", "order": "id.asc"},
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "수강생 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "수강생 목록 요청에 실패했습니다.")
    try:
        students = []
        for row in result.json():
            last_login_at = row["last_login_at"]
            if last_login_at is not None:
                last_login_at = f"{datetime.fromisoformat(last_login_at).astimezone(KST):%Y.%m.%d %H:%M}"
            students.append(Student(
                id=row["id"], name=row["name"], email=row["email"],
                team=row["team"], role=row["role"], last_login_at=last_login_at,
            ))
    except (ValueError, KeyError, TypeError, ValidationError) as error:
        raise HTTPException(502, "수강생 목록 형식이 올바르지 않습니다.") from error
    return StudentList(students=students)


TEAM_ONE = "1팀"


# Supabase 테이블 주소. 루틴·개발일지가 쓴다. 작업장·라운지는 spokes/workspace/workshop으로 옮겼다.
def workshop_table_endpoint(table: str) -> tuple[str, dict[str, str]]:
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise HTTPException(503, "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
    return f"{url.rstrip('/')}/rest/v1/{table}", {"apikey": key}


async def mark_presence(email: str, online: bool) -> None:
    """로그인·로그아웃·세션 확인 때 작업장 에이전트의 접속 상태를 갱신한다. 실패해도 막지 않는다."""
    await WorkshopInteractor(SupabaseWorkshopRepository()).mark_presence(email, online)


class AdminSendMail(BaseModel):
    to: EmailStr
    subject: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150, pattern=r"^[^\x00-\x1f\x7f]+$")]
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)]
    request_id: UUID4


def send_admin_mail(data: AdminSendMail) -> SuccessResponse:
    """관리자가 메일 관리 화면에서 쓴 메일을 hello@sinbiworks.com 이름으로 보낸다. 답장도 같은 주소로 온다."""
    api_key = os.getenv("RESEND_API_KEY")
    if not api_key:
        raise HTTPException(503, "RESEND_API_KEY 설정이 필요합니다.")
    resend.api_key = api_key
    try:
        result = resend.Emails.send(
            {
                "from": f"Sinbi <{CONTACT_TO_EMAIL}>",
                "to": [data.to],
                "reply_to": CONTACT_TO_EMAIL,
                "subject": data.subject,
                "text": data.message,
            },
            {"idempotency_key": f"admin-mail/{data.request_id}"},
        )
    except resend.exceptions.RateLimitError as error:
        raise HTTPException(429, "발송 요청이 많습니다. 잠시 후 다시 시도해 주세요.") from error
    except resend.exceptions.ResendError as error:
        print(f"[send-email] Resend 오류: {error}")
        raise HTTPException(502, "메일을 보내지 못했습니다. 받는 주소를 확인하고 다시 시도해 주세요.") from error
    if not isinstance(result.get("id"), str):
        raise HTTPException(502, "메일을 보내지 못했습니다.")
    return SuccessResponse(ok=True)


TEAM_INVITE_LOGIN_URL = "https://sinbiworks.com/login"
TEAM_INVITE_CONTACT_NAME = "김경식"
TEMP_PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"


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


def new_temporary_password() -> str:
    return "".join(secrets.choice(TEMP_PASSWORD_ALPHABET) for _ in range(16))


async def find_auth_user_id(client: httpx.AsyncClient, base: str, headers: dict[str, str], email: str) -> str | None:
    """Supabase Auth 사용자 목록에서 이메일이 같은 사용자의 id를 찾는다."""
    for page in range(1, 51):
        result = await client.get(f"{base}/auth/v1/admin/users", headers=headers, params={"page": page, "per_page": 200})
        if not result.is_success:
            raise HTTPException(502, "인증 사용자 목록을 읽지 못했습니다.")
        users = result.json().get("users", [])
        for user in users:
            if str(user.get("email", "")).lower() == email:
                return str(user["id"])
        if len(users) < 200:
            return None
    return None


async def set_auth_password(email: str, password: str) -> None:
    """이메일로 로그인할 수 있는 Supabase Auth 계정을 만들거나, 이미 있으면 비밀번호를 바꾼다."""
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise HTTPException(503, "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
    base, headers = url.rstrip("/"), {"apikey": key}
    email = email.strip().lower()
    async with httpx.AsyncClient(timeout=15) as client:
        created = await client.post(
            f"{base}/auth/v1/admin/users", headers=headers,
            json={"email": email, "password": password, "email_confirm": True},
        )
        if created.is_success:
            return
        error_code = created.json().get("error_code") if created.headers.get("content-type", "").startswith("application/json") else None
        if error_code != "email_exists":
            raise HTTPException(502, "로그인 계정을 만들지 못했습니다.")
        user_id = await find_auth_user_id(client, base, headers, email)
        if user_id is None:
            raise HTTPException(502, "기존 로그인 계정을 찾지 못했습니다.")
        updated = await client.put(f"{base}/auth/v1/admin/users/{user_id}", headers=headers, json={"password": password})
        if not updated.is_success:
            raise HTTPException(502, "기존 계정의 비밀번호를 바꾸지 못했습니다.")


def team_invite_text(name: str, email: str, password: str) -> str:
    return (
        f"{name}님, 안녕하세요.\n\n"
        "1팀 프로젝트 작업장에 초대합니다.\n\n"
        f"로그인 주소: {TEAM_INVITE_LOGIN_URL}\n"
        f"아이디: {email}\n"
        f"임시 비밀번호: {password}\n\n"
        "로그인하면 라운지로 바로 들어갑니다. 에이전트 이름과 역할, 캐릭터를 정하고 작업장 이동을 눌러 주세요.\n"
        "처음 로그인한 뒤에는 왼쪽 위 메뉴의 '비밀번호 변경'에서 비밀번호를 꼭 바꿔 주세요.\n\n"
        "이 비밀번호는 다른 사람에게 알려 주지 마세요.\n"
        f"궁금한 점은 이 메일에 답장하거나 {TEAM_INVITE_CONTACT_NAME}에게 물어봐 주세요.\n"
    )


async def send_team_invites(data: TeamInviteRequest) -> TeamInviteResponse:
    """고른 1팀 팀원마다 임시 비밀번호로 로그인 계정을 준비하고 초대 메일을 보낸다. 결과는 사람별로 돌려준다."""
    api_key = os.getenv("RESEND_API_KEY")
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SECRET_KEY")
    if not api_key:
        raise HTTPException(503, "RESEND_API_KEY 설정이 필요합니다.")
    if not url or not key:
        raise HTTPException(503, "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
    ids = sorted(set(data.student_ids))
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.get(
                f"{url.rstrip('/')}/rest/v1/students",
                headers={"apikey": key},
                params={"select": "id,name,email", "team": f"eq.{TEAM_ONE}", "id": f"in.({','.join(map(str, ids))})", "order": "id.asc"},
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "수강생 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "수강생 정보 요청에 실패했습니다.")
    try:
        students = [(int(row["id"]), str(row["name"]), str(row["email"]).strip().lower()) for row in result.json()]
    except (ValueError, KeyError, TypeError) as error:
        raise HTTPException(502, "수강생 정보 형식이 올바르지 않습니다.") from error
    if len(students) != len(ids):
        raise HTTPException(400, "1팀 팀원이 아닌 사람이 포함되어 있습니다.")

    resend.api_key = api_key
    results: list[TeamInviteResult] = []
    for student_id, name, email in students:
        password = new_temporary_password()
        try:
            await set_auth_password(email, password)
        except (HTTPException, httpx.RequestError, ValueError) as error:
            detail = str(error.detail) if isinstance(error, HTTPException) else "인증 서버에 연결할 수 없습니다."
            results.append(TeamInviteResult(student_id=student_id, name=name, email=email, ok=False, message=detail))
            continue
        try:
            sent = resend.Emails.send(
                {
                    "from": f"Sinbi <{CONTACT_TO_EMAIL}>",
                    "to": [email],
                    "reply_to": CONTACT_TO_EMAIL,
                    "subject": "[Sinbi] 1팀 작업장 로그인 안내",
                    "text": team_invite_text(name, email, password),
                },
                {"idempotency_key": f"team-invite/{data.request_id}/{student_id}"},
            )
            ok = isinstance(sent.get("id"), str)
        except resend.exceptions.ResendError as error:
            print(f"[team-invite] Resend 오류: {error}")
            ok = False
        results.append(TeamInviteResult(
            student_id=student_id, name=name, email=email, ok=ok,
            message="초대 메일을 보냈습니다." if ok else "비밀번호는 새로 정해졌지만 메일을 보내지 못했습니다. 다시 보내 주세요.",
        ))
    return TeamInviteResponse(results=results)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=72)


async def change_password(access_token: str | None, data: PasswordChange) -> SuccessResponse:
    """이메일로 로그인한 사람이 현재 비밀번호를 확인한 뒤 새 비밀번호로 바꾼다."""
    if not access_token:
        raise HTTPException(400, "이메일·비밀번호로 로그인한 계정만 비밀번호를 바꿀 수 있습니다.")
    if data.current_password == data.new_password:
        raise HTTPException(400, "새 비밀번호가 현재 비밀번호와 같습니다.")
    user = await get_current_user(access_token)
    checked = await auth_request(
        "POST", "token?grant_type=password", body={"email": user.email, "password": data.current_password},
    )
    if not checked.is_success:
        raise HTTPException(400, "현재 비밀번호가 맞지 않습니다.")
    result = await auth_request("PUT", "user", token=access_token, body={"password": data.new_password})
    if result.status_code == 422:
        raise HTTPException(400, "사용할 수 없는 비밀번호입니다. 더 길고 복잡하게 정해 주세요.")
    if not result.is_success:
        raise HTTPException(502, "비밀번호를 바꾸지 못했습니다.")
    return SuccessResponse(ok=True)


async def auth_request(
    method: str, path: str, *, token: str | None = None, body: dict[str, str] | None = None,
) -> httpx.Response:
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise HTTPException(503, "백엔드의 Supabase 환경 변수를 확인하세요.")

    headers = {"apikey": key}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.request(
                method, f"{url.rstrip('/')}/auth/v1/{path}",
                headers=headers, json=body,
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "인증 서버에 연결할 수 없습니다.") from error
    if result.status_code == 429:
        raise HTTPException(429, "잠시 후 다시 시도해 주세요.")
    if result.status_code >= 500:
        raise HTTPException(502, "인증 서버 오류입니다.")
    return result


def admin_emails() -> set[str]:
    """ADMIN_EMAILS(쉼표 구분)에 적힌 이메일만 관리자다. 값이 없으면 관리자도 없다."""
    return {email.strip().lower() for email in os.getenv("ADMIN_EMAILS", "").split(",") if email.strip()}


def to_session_user(email: str) -> SessionUser:
    return SessionUser(email=email, is_admin=email.strip().lower() in admin_emails())


def require_admin(user: SessionUser) -> SessionUser:
    if not user.is_admin:
        raise HTTPException(403, "관리자 권한이 없습니다.")
    return user


async def get_current_user(access_token: str | None, google_email: str | None = None) -> SessionUser:
    """이메일 로그인(Supabase 토큰)을 먼저 보고, 없으면 구글 로그인 세션의 이메일을 쓴다."""
    if not access_token:
        if google_email:
            return to_session_user(google_email)
        raise HTTPException(401, "로그인해 주세요.")
    result = await auth_request("GET", "user", token=access_token)
    if not result.is_success:
        raise HTTPException(401, "다시 로그인해 주세요.")
    try:
        user = SessionUser.model_validate_json(result.content)
    except ValidationError as error:
        raise HTTPException(502, "인증 서버의 사용자 응답이 올바르지 않습니다.") from error
    return to_session_user(user.email)


async def get_session_status(access_token: str | None, google_email: str | None = None) -> SessionUser | None:
    if not access_token and not google_email:
        return None
    user = await get_current_user(access_token, google_email)
    await mark_presence(user.email, True)
    return user


async def sign_in(data: Credentials) -> Session:
    #프론트에서 넘어온 이메일과 진입시간을 작성하는 로그
    print(f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {data.email}")
    result = await auth_request("POST", "token?grant_type=password", body=data.model_dump())
    if not result.is_success:
        raise HTTPException(401, "이메일 또는 비밀번호를 확인하세요.")
    try:
        session = Session.model_validate_json(result.content)
    except ValidationError as error:
        raise HTTPException(502, "인증 서버의 로그인 응답이 올바르지 않습니다.") from error
    session.user = to_session_user(session.user.email)
    await mark_presence(session.user.email, True)
    return session


async def sign_out_user(access_token: str | None, google_email: str | None) -> SuccessResponse:
    """로그아웃하면서 그 사람의 에이전트를 오프라인으로 바꾼다. 이미 끝난 세션이면 접속 표시는 건너뛴다."""
    try:
        user = await get_current_user(access_token, google_email)
    except HTTPException:
        user = None
    if user is not None:
        await mark_presence(user.email, False)
    return await sign_out(access_token)


async def sign_out(access_token: str | None) -> SuccessResponse:
    if access_token:
        result = await auth_request("POST", "logout?scope=local", token=access_token)
        if result.status_code in (401, 403):
            raise HTTPException(result.status_code, "다시 로그인해 주세요.")
        if not result.is_success:
            raise HTTPException(502, "로그아웃에 실패했습니다. 다시 시도하세요.")
    return SuccessResponse(ok=True)


def list_inquiries() -> list[Inquiry]:
    return [Inquiry.model_validate(inquiry) for inquiry in DEMO_INQUIRIES]


def get_inquiry_overview() -> InquiryOverview:
    inquiries = list_inquiries()
    return InquiryOverview(
        inquiries=inquiries,
        total_count=len(inquiries),
        waiting_count=sum(inquiry.status == "답변 대기" for inquiry in inquiries),
    )


def answer_question(data: Question) -> ChatAnswer:
    question = data.question.strip()

    match = CAPITAL_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        return ChatAnswer(answer=f"{CAPITALS[country]}입니다.")

    match = PLANET_QUESTION.fullmatch(question)
    if match:
        planet = match.group(1)
        return ChatAnswer(answer=f"태양에서 {PLANETS[planet]} 행성입니다.")

    match = CURRENCY_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        if country == "대한민국":
            country = "한국"
        return ChatAnswer(answer=f"{CURRENCIES[country]}입니다.")

    return ChatAnswer(answer="해당 정보가 없습니다.")


# 게임 관리자 페이지의 루틴 지시문. 저장·수정·삭제만 하고, 실행하거나 예약하지 않는다.
RoutineTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
RoutineContent = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]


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


async def list_routines() -> RoutineList:
    """저장된 루틴을 최근에 고친 순서로 돌려준다."""
    endpoint, headers = workshop_table_endpoint("admin_routines")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.get(
                endpoint, headers=headers,
                params={"select": "id,title,content,updated_at", "order": "updated_at.desc"},
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "루틴 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "루틴 목록 요청에 실패했습니다.")
    try:
        routines = [
            Routine(
                id=str(row["id"]), title=row["title"], content=row["content"],
                updated_at=f"{datetime.fromisoformat(row['updated_at']).astimezone(KST):%Y.%m.%d %H:%M}",
            )
            for row in result.json()
        ]
    except (ValueError, KeyError, TypeError, ValidationError) as error:
        raise HTTPException(502, "루틴 목록 형식이 올바르지 않습니다.") from error
    return RoutineList(routines=routines)


async def save_routine(data: RoutineSave) -> SuccessResponse:
    """id가 없으면 새 루틴을 만들고, 있으면 그 루틴을 고친다. 고칠 루틴이 없으면 404를 돌려준다."""
    endpoint, headers = workshop_table_endpoint("admin_routines")
    row = {"title": data.title, "content": data.content, "updated_at": datetime.now(timezone.utc).isoformat()}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            if data.id is None:
                result = await client.post(endpoint, headers={**headers, "Prefer": "return=representation"}, json=row)
            else:
                result = await client.patch(
                    endpoint, headers={**headers, "Prefer": "return=representation"},
                    params={"id": f"eq.{data.id}", "select": "id"}, json=row,
                )
    except httpx.RequestError as error:
        raise HTTPException(502, "루틴 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "루틴을 저장하지 못했습니다.")
    try:
        changed = len(result.json())
    except (ValueError, TypeError) as error:
        raise HTTPException(502, "루틴 저장 응답 형식이 올바르지 않습니다.") from error
    if changed == 0:
        raise HTTPException(404, "고칠 루틴을 찾을 수 없습니다.")
    return SuccessResponse(ok=True)


async def delete_routine(data: RoutineDelete) -> SuccessResponse:
    """루틴을 지운다. 지울 루틴이 없으면 404를 돌려준다."""
    endpoint, headers = workshop_table_endpoint("admin_routines")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            result = await client.delete(
                endpoint, headers={**headers, "Prefer": "return=representation"},
                params={"id": f"eq.{data.id}", "select": "id"},
            )
    except httpx.RequestError as error:
        raise HTTPException(502, "루틴 저장소에 연결할 수 없습니다.") from error
    if not result.is_success:
        raise HTTPException(502, "루틴을 지우지 못했습니다.")
    try:
        changed = len(result.json())
    except (ValueError, TypeError) as error:
        raise HTTPException(502, "루틴 삭제 응답 형식이 올바르지 않습니다.") from error
    if changed == 0:
        raise HTTPException(404, "지울 루틴을 찾을 수 없습니다.")
    return SuccessResponse(ok=True)
