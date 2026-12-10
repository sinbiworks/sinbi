from base64 import b64decode
from datetime import datetime
import os
from pathlib import Path
import re
from typing import Annotated, Literal

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Cookie, Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field, StringConstraints, UUID4, ValidationError

if __package__:
    from .titanic.controller.titanic_controller import router as titanic_router
else:
    from titanic.controller.titanic_controller import router as titanic_router

# 로컬 실행은 main:app, Vercel 진입점은 backend.main:app을 가져옵니다.
if __name__ == "main":
    load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI()
router = APIRouter()
FRONTEND_ORIGINS = ["http://127.0.0.1:5173", "http://localhost:5173", "https://sinbiworks.com", "https://www.sinbiworks.com"]
extra_origin = os.getenv("FRONTEND_ORIGIN")
if extra_origin:
    FRONTEND_ORIGINS.append(extra_origin.rstrip("/"))
COOKIE = "naebiseo_access"
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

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


class Session(BaseModel):
    access_token: str = Field(min_length=1)
    expires_in: int = Field(gt=0)
    user: SessionUser


class Question(BaseModel):
    question: str


class TitanicPassenger(BaseModel):
    sex: Literal["female", "male"]
    age: float = Field(ge=0, le=120, strict=True)
    passenger_class: int = Field(ge=1, le=3, strict=True)


class TitanicPrediction(BaseModel):
    survives: bool


CONTACT_ATTACHMENT_LIMIT = 3 * 1024 * 1024
CONTACT_ATTACHMENT_EXTENSIONS = {
    ".avif", ".bmp", ".gif", ".heic", ".heif", ".jpeg", ".jpg", ".png",
    ".tif", ".tiff", ".webp", ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
}
CONTACT_SEND_ERROR = "메일을 발송하지 못했습니다. 잠시 후 다시 시도하거나 메일 앱을 이용해 주세요."


class ContactAttachment(BaseModel):
    filename: str = Field(min_length=1, max_length=120, pattern=r"^[^/\\\x00-\x1f\x7f]+$")
    content: str


class ContactMail(BaseModel):
    reply_to: EmailStr
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    request_id: UUID4
    attachments: list[ContactAttachment] = Field(default_factory=list)


def is_https(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    return proto == "https"


def is_same_origin(request: Request, origin: str) -> bool:
    host = request.headers.get("x-forwarded-host") or request.headers.get("host")
    if not host:
        return False
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    return origin == f"{proto}://{host}"


def require_frontend(request: Request):
    origin = request.headers.get("origin")
    if not origin:
        raise HTTPException(403, "허용되지 않은 요청입니다.")
    if origin in FRONTEND_ORIGINS or is_same_origin(request, origin):
        return
    raise HTTPException(403, "허용되지 않은 요청입니다.")


@router.post("/contact-mail", dependencies=[Depends(require_frontend)])
async def send_contact_mail(data: ContactMail):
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

    url = os.getenv("SUPABASE_URL")
    key = os.getenv("CONTACT_MAIL_KEY")
    if not url or not key:
        raise HTTPException(503, "직접 발송 설정이 필요합니다. 메일 앱을 이용해 주세요.")

    try:
        async with httpx.AsyncClient(timeout=12) as client:
            result = await client.post(
                f"{url.rstrip('/')}/functions/v1/contact-mail",
                headers={"x-contact-mail-key": key},
                json=data.model_dump(mode="json"),
            )
    except httpx.RequestError as error:
        raise HTTPException(502, CONTACT_SEND_ERROR) from error

    if result.status_code == 429:
        raise HTTPException(429, "발송 요청이 많습니다. 잠시 후 다시 시도해 주세요.")
    if result.status_code == 503:
        raise HTTPException(503, "직접 발송 설정이 필요합니다. 메일 앱을 이용해 주세요.")
    try:
        sent = result.is_success and result.json() == {"ok": True}
    except ValueError:
        sent = False
    if not sent:
        raise HTTPException(502, CONTACT_SEND_ERROR)
    return {"ok": True}


async def auth_request(method: str, path: str, *, token=None, body=None):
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


async def current_user(naebiseo_access: str | None = Cookie(default=None)) -> SessionUser:
    if not naebiseo_access:
        raise HTTPException(401, "로그인해 주세요.")
    result = await auth_request("GET", "user", token=naebiseo_access)
    if not result.is_success:
        raise HTTPException(401, "다시 로그인해 주세요.")
    try:
        return SessionUser.model_validate_json(result.content)
    except ValidationError as error:
        raise HTTPException(502, "인증 서버의 사용자 응답이 올바르지 않습니다.") from error


@router.post("/login", dependencies=[Depends(require_frontend)])
async def login(data: Credentials, request: Request, response: Response):
    #프론트에서 넘어온 이메일과 진입시간을 작성하는 로그
    print(f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {data.email}")
    result = await auth_request(
        "POST", "token?grant_type=password", body=data.model_dump()
    )
    if not result.is_success:
        raise HTTPException(401, "이메일 또는 비밀번호를 확인하세요.")
    try:
        session = Session.model_validate_json(result.content)
    except ValidationError as error:
        raise HTTPException(502, "인증 서버의 로그인 응답이 올바르지 않습니다.") from error
    response.set_cookie(
        COOKIE, session.access_token, httponly=True, samesite="lax",
        secure=is_https(request), max_age=session.expires_in,
    )
    return session.user


@router.get("/me")
async def me(user: SessionUser = Depends(current_user)):
    return user


@router.get("/admin/inquiries", dependencies=[Depends(current_user)])
def inquiries():
    return DEMO_INQUIRIES


@router.post("/logout", dependencies=[Depends(require_frontend)])
async def logout(
    request: Request,
    response: Response,
    naebiseo_access: str | None = Cookie(default=None),
):
    if naebiseo_access:
        result = await auth_request("POST", "logout?scope=local", token=naebiseo_access)
        if not result.is_success and result.status_code not in (401, 403):
            raise HTTPException(502, "로그아웃에 실패했습니다. 다시 시도하세요.")
    response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=is_https(request))
    return {"ok": True}


@router.post("/chat", dependencies=[Depends(require_frontend), Depends(current_user)])
def chat(data: Question):
    question = data.question.strip()

    match = CAPITAL_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        return {"answer": f"{CAPITALS[country]}입니다."}

    match = PLANET_QUESTION.fullmatch(question)
    if match:
        planet = match.group(1)
        return {"answer": f"태양에서 {PLANETS[planet]} 행성입니다."}

    match = CURRENCY_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        if country == "대한민국":
            country = "한국"
        return {"answer": f"{CURRENCIES[country]}입니다."}

    return {"answer": "해당 정보가 없습니다."}


@router.post("/titanic/predict", dependencies=[Depends(require_frontend)])
def predict_titanic(data: TitanicPassenger) -> TitanicPrediction:
    factors = (data.sex == "female", data.age < 18, data.passenger_class == 1)
    return TitanicPrediction(survives=sum(factors) >= 2)


router.include_router(titanic_router)
app.include_router(router)
app.include_router(router, prefix="/api")
