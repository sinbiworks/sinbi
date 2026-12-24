import os

from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from ......adapter.outbound.repositories.google_login_repository import GoogleLoginRepository
from ......domain.constants.login_constants import LoginConstants
from ......domain.login_error import LoginError
from ......use_cases.dtos.login_input_dto import LoginInputDto
from ......use_cases.interactors.login_interactor import LoginInteractor
from ..presenter.login_presenter import LoginPresenter
from ..schema.login_schema import GoogleUser, LogoutResponse

router = APIRouter(prefix="/auth/google")

ERROR_STATUS = {"invalid": 400, "unauthorized": 401, "misconfigured": 500}
# 다른 기능(이메일 로그인의 로그아웃)도 이 쿠키 이름을 쓴다.
SESSION_COOKIE = LoginConstants.SESSION_COOKIE


def login_interactor() -> LoginInteractor:
    """조립 지점: 인터랙터에 구글 OAuth 저장소를 연결한다."""
    return LoginInteractor(GoogleLoginRepository())


def http_error(error: LoginError) -> HTTPException:
    return HTTPException(ERROR_STATUS[error.code], error.message)


def cookie_secure() -> bool:
    return os.getenv("COOKIE_SECURE", "false").strip().lower() == "true"


def read_google_email(token: str | None) -> str | None:
    """구글 로그인 세션 쿠키의 이메일. 쿠키가 없으면 None, 읽을 수 없으면 HTTPException이다."""
    if not token:
        return None
    try:
        return login_interactor().read_session(token).email
    except LoginError as error:
        raise http_error(error) from error


@router.get("/login")
def google_login(request: Request) -> RedirectResponse:
    try:
        start = login_interactor().start_login(request.headers.get("x-forwarded-host") or request.headers.get("host"))
    except LoginError as error:
        raise http_error(error) from error
    response = RedirectResponse(start.redirect_url, status_code=302)
    if start.state:
        response.set_cookie(
            LoginConstants.STATE_COOKIE, start.state, httponly=True, samesite="lax",
            secure=cookie_secure(), max_age=LoginConstants.STATE_SECONDS,
        )
    return response


@router.get("/callback")
async def google_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    google_oauth_state: str | None = Cookie(default=None),
) -> RedirectResponse:
    data = LoginInputDto(code=code, state=state, error=error, cookie_state=google_oauth_state)
    try:
        result = await login_interactor().finish_login(data)
    except LoginError as login_error:
        raise http_error(login_error) from login_error
    response = RedirectResponse(result.redirect_url, status_code=302)
    response.set_cookie(
        SESSION_COOKIE, result.session_token, httponly=True,
        samesite="lax", secure=cookie_secure(), max_age=LoginConstants.SESSION_SECONDS,
    )
    response.delete_cookie(LoginConstants.STATE_COOKIE)
    return response


@router.get("/me")
def google_me(naebiseo_google_session: str | None = Cookie(default=None)) -> GoogleUser:
    try:
        return LoginPresenter.google_user(login_interactor().read_session(naebiseo_google_session))
    except LoginError as error:
        raise http_error(error) from error


@router.post("/logout")
def google_logout(response: Response) -> LogoutResponse:
    response.delete_cookie(SESSION_COOKIE, httponly=True, samesite="lax", secure=cookie_secure())
    return LogoutResponse(success=True)
