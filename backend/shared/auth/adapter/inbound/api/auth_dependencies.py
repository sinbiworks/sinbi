import os

from fastapi import Cookie, Depends, HTTPException, Request

from .....login.service.login_service import LoginService

# Vercel은 backend.main으로, 로컬은 backend 폴더 안의 main으로 실행한다(main.py와 같은 방식).
if __package__ and __package__.startswith("backend."):
    from backend import site_service
else:
    import site_service

SessionUser = site_service.SessionUser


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
    return await site_service.get_current_user(naebiseo_access, email)


async def admin_user(user: SessionUser = Depends(current_user)) -> SessionUser:
    return site_service.require_admin(user)


class AuthDependencies:
    def __init__(self):
        pass
