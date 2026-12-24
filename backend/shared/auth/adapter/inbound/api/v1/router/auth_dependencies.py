import os
from collections.abc import Awaitable
from typing import TypeVar

from fastapi import Cookie, Depends, HTTPException, Request

from .......login.service.login_service import LoginService
from ......adapter.outbound.repositories.supabase_auth_repository import SupabaseAuthRepository
from ......adapter.outbound.repositories.workshop_presence_repository import WorkshopPresenceRepository
from ......domain.auth_error import AuthError
from ......domain.entities.auth_entity import AuthEntity
from ......use_cases.interactors.auth_interactor import AuthInteractor
from ..presenter.auth_presenter import AuthPresenter
from ..schema.auth_schema import SessionUser

ERROR_STATUS = {
    "invalid": 400, "unauthorized": 401, "forbidden": 403, "rate_limited": 429, "bad_gateway": 502, "unavailable": 503,
}
Result = TypeVar("Result")


def auth_interactor() -> AuthInteractor:
    """조립 지점: 인증 인터랙터에 Supabase Auth와 작업장 접속 표시를 연결한다."""
    return AuthInteractor(SupabaseAuthRepository(), WorkshopPresenceRepository())


async def run(call: Awaitable[Result]) -> Result:
    """인증 실패(AuthError)를 HTTP 에러로 바꾼다."""
    try:
        return await call
    except AuthError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error


def frontend_origins() -> list[str]:
    """요청을 허락할 프론트엔드 주소. .env를 읽은 뒤에 불러야 FRONTEND_ORIGIN이 반영된다."""
    origins = ["http://127.0.0.1:5173", "http://localhost:5173", "https://sinbiworks.com", "https://www.sinbiworks.com"]
    extra_origin = os.getenv("FRONTEND_ORIGIN")
    if extra_origin:
        origins.append(extra_origin.rstrip("/"))
    return origins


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
    if origin in frontend_origins() or is_same_origin(request, origin):
        return
    raise HTTPException(403, "허용되지 않은 요청입니다.")


def google_email(naebiseo_google_session: str | None = Cookie(default=None)) -> str | None:
    return LoginService.read_session(naebiseo_google_session).email if naebiseo_google_session else None


def optional_google_email(naebiseo_google_session: str | None = Cookie(default=None)) -> str | None:
    """로그아웃처럼 세션이 만료돼도 진행해야 하는 요청에서 쓴다. 읽을 수 없으면 None이다."""
    try:
        return google_email(naebiseo_google_session)
    except HTTPException:
        return None


async def current_user(
    naebiseo_access: str | None = Cookie(default=None),
    email: str | None = Depends(google_email),
) -> SessionUser:
    return AuthPresenter.session_user(await run(auth_interactor().get_current_user(naebiseo_access, email)))


async def admin_user(user: SessionUser = Depends(current_user)) -> SessionUser:
    try:
        auth_interactor().require_admin(AuthEntity(email=user.email, is_admin=user.is_admin))
    except AuthError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error
    return user


class AuthDependencies:
    def __init__(self):
        pass
