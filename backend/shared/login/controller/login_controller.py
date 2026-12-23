from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from ..model.login_model import GoogleUser, LogoutResponse
from ..service.login_service import SESSION_SECONDS, STATE_SECONDS, LoginService

router = APIRouter(prefix="/login")

@router.get("")
def login():
    return {"message": "Login successful"}


google_router = APIRouter(prefix="/auth/google")


@google_router.get("/login")
def google_login(request: Request) -> RedirectResponse:
    callback_host_login = LoginService.login_url_on_callback_host(
        request.headers.get("x-forwarded-host") or request.headers.get("host")
    )
    if callback_host_login:
        return RedirectResponse(callback_host_login, status_code=302)
    url, state = LoginService.build_login_url()
    response = RedirectResponse(url, status_code=302)
    response.set_cookie(
        LoginService.STATE_COOKIE, state, httponly=True, samesite="lax",
        secure=LoginService.cookie_secure(), max_age=STATE_SECONDS,
    )
    return response


@google_router.get("/callback")
async def google_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    google_oauth_state: str | None = Cookie(default=None),
) -> RedirectResponse:
    if error:
        raise HTTPException(400, f"구글 로그인이 취소되었거나 실패했습니다: {error}")
    if not code or not state or state != google_oauth_state:
        raise HTTPException(400, "로그인 요청이 올바르지 않습니다. 다시 로그인해 주세요.")

    user = await LoginService.fetch_google_user(code)
    response = RedirectResponse(LoginService.after_login_url(), status_code=302)
    response.set_cookie(
        LoginService.SESSION_COOKIE, LoginService.create_session_token(user), httponly=True,
        samesite="lax", secure=LoginService.cookie_secure(), max_age=SESSION_SECONDS,
    )
    response.delete_cookie(LoginService.STATE_COOKIE)
    return response


@google_router.get("/me")
def google_me(naebiseo_google_session: str | None = Cookie(default=None)) -> GoogleUser:
    return LoginService.read_session(naebiseo_google_session)


@google_router.post("/logout")
def google_logout(response: Response) -> LogoutResponse:
    response.delete_cookie(
        LoginService.SESSION_COOKIE, httponly=True, samesite="lax", secure=LoginService.cookie_secure(),
    )
    return LogoutResponse(success=True)
