from fastapi import APIRouter, Cookie, Depends, Request, Response

from .......login.adapter.inbound.api.v1.router import login_router
from ......use_cases.dtos.auth_input_dto import AuthInputDto, PasswordChangeInputDto
from ..presenter.auth_presenter import AuthPresenter
from ..schema.auth_schema import AuthSuccessResponse, Credentials, PasswordChange, SessionUser
from .auth_dependencies import auth_interactor, current_user, google_email, optional_google_email, require_frontend, run

router = APIRouter()

COOKIE = "naebiseo_access"


def is_https(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    return proto == "https"


@router.post("/login", dependencies=[Depends(require_frontend)])
async def login(data: Credentials, request: Request, response: Response) -> SessionUser:
    session = await run(auth_interactor().sign_in(AuthInputDto(email=data.email, password=data.password)))
    response.set_cookie(
        COOKIE, session.access_token, httponly=True, samesite="lax",
        secure=is_https(request), max_age=session.expires_in,
    )
    return AuthPresenter.session_user(session.user)


@router.get("/me")
async def me(user: SessionUser = Depends(current_user)) -> SessionUser:
    return user


@router.get("/session")
async def session_status(
    response: Response,
    naebiseo_access: str | None = Cookie(default=None),
    email: str | None = Depends(google_email),
) -> SessionUser | None:
    response.headers["Cache-Control"] = "no-store"
    user = await run(auth_interactor().get_session_status(naebiseo_access, email))
    return AuthPresenter.session_user(user) if user else None


@router.post("/account/password", dependencies=[Depends(require_frontend), Depends(current_user)])
async def account_password(
    data: PasswordChange, naebiseo_access: str | None = Cookie(default=None),
) -> AuthSuccessResponse:
    change = PasswordChangeInputDto(current_password=data.current_password, new_password=data.new_password)
    await run(auth_interactor().change_password(naebiseo_access, change))
    return AuthSuccessResponse(ok=True)


@router.post("/logout", dependencies=[Depends(require_frontend)])
async def logout(
    request: Request,
    response: Response,
    naebiseo_access: str | None = Cookie(default=None),
    email: str | None = Depends(optional_google_email),
) -> AuthSuccessResponse:
    await run(auth_interactor().sign_out_user(naebiseo_access, email))
    response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=is_https(request))
    response.delete_cookie(
        login_router.SESSION_COOKIE, httponly=True, samesite="lax", secure=login_router.cookie_secure(),
    )
    return AuthSuccessResponse(ok=True)
