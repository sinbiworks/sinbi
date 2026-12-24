from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, Cookie, Depends, FastAPI, Header, Request, Response
from fastapi.middleware.cors import CORSMiddleware

if __package__:
    from . import site_service
    from .spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router import router as cctv_router
    from .spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router import router as seoul_router
    from .spokes.launcher.feature.controller.feature_controller import router as feature_router
    from .shared.login.controller.login_controller import google_router
    from .shared.login.service.login_service import LoginService
    from .spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router
    from .shared.auth.controller.auth_controller import router as auth_router
    from .spokes.admin.controller.admin_controller import router as admin_router
    from .spokes.workspace.workshop.adapter.inbound.api.v1.router.workshop_router import router as workshop_router
    from .shared.auth.adapter.inbound.api.auth_dependencies import (
        admin_user, current_user, frontend_origins, google_email, optional_google_email, require_frontend,
    )
else:
    import site_service
    from spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router import router as cctv_router
    from spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router import router as seoul_router
    from spokes.launcher.feature.controller.feature_controller import router as feature_router
    from shared.login.controller.login_controller import google_router
    from shared.login.service.login_service import LoginService
    from spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router
    from shared.auth.controller.auth_controller import router as auth_router
    from spokes.admin.controller.admin_controller import router as admin_router
    from spokes.workspace.workshop.adapter.inbound.api.v1.router.workshop_router import router as workshop_router
    from shared.auth.adapter.inbound.api.auth_dependencies import (
        admin_user, current_user, frontend_origins, google_email, optional_google_email, require_frontend,
    )


# 로컬 실행은 main:app, Vercel 진입점은 backend.main:app을 가져옵니다.
if __name__ == "main":
    load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI()
router = APIRouter()
FRONTEND_ORIGINS = frontend_origins()

COOKIE = "naebiseo_access"
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def is_https(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto") or request.url.scheme
    return proto == "https"


@router.post("/contact-mail", dependencies=[Depends(require_frontend)])
async def send_contact_mail(data: site_service.ContactMail) -> site_service.SuccessResponse:
    return await site_service.send_contact_mail(data)


@router.post("/login", dependencies=[Depends(require_frontend)])
async def login(data: site_service.Credentials, request: Request, response: Response) -> site_service.SessionUser:
    session = await site_service.sign_in(data)
    response.set_cookie(
        COOKIE, session.access_token, httponly=True, samesite="lax",
        secure=is_https(request), max_age=session.expires_in,
    )
    return session.user


@router.get("/me")
async def me(user: site_service.SessionUser = Depends(current_user)) -> site_service.SessionUser:
    return user


@router.get("/session")
async def session_status(
    response: Response,
    naebiseo_access: str | None = Cookie(default=None),
    email: str | None = Depends(google_email),
) -> site_service.SessionUser | None:
    response.headers["Cache-Control"] = "no-store"
    return await site_service.get_session_status(naebiseo_access, email)


@router.get("/admin/inquiries", dependencies=[Depends(admin_user)])
def inquiries() -> list[site_service.Inquiry]:
    return site_service.list_inquiries()


@router.get("/admin/inquiries/overview", dependencies=[Depends(admin_user)])
def inquiry_overview() -> site_service.InquiryOverview:
    return site_service.get_inquiry_overview()


@router.get("/admin/mails", dependencies=[Depends(admin_user)])
async def admin_mails() -> site_service.AdminMailList:
    return await site_service.list_contact_mails()


@router.get("/admin/students", dependencies=[Depends(admin_user)])
async def admin_students() -> site_service.StudentList:
    return await site_service.list_students()


@router.get("/admin/routines", dependencies=[Depends(admin_user)])
async def admin_routines(response: Response) -> site_service.RoutineList:
    response.headers["Cache-Control"] = "no-store"
    return await site_service.list_routines()


@router.get("/admin/game-reports", dependencies=[Depends(admin_user)])
async def admin_game_reports(response: Response) -> site_service.GameReportList:
    response.headers["Cache-Control"] = "no-store"
    return await site_service.list_game_reports()


@router.post("/admin/routines/save", dependencies=[Depends(require_frontend), Depends(admin_user)])
async def admin_routine_save(data: site_service.RoutineSave) -> site_service.SuccessResponse:
    return await site_service.save_routine(data)


@router.post("/admin/routines/delete", dependencies=[Depends(require_frontend), Depends(admin_user)])
async def admin_routine_delete(data: site_service.RoutineDelete) -> site_service.SuccessResponse:
    return await site_service.delete_routine(data)


@router.post("/admin/team-invites", dependencies=[Depends(require_frontend), Depends(admin_user)])
async def team_invites(data: site_service.TeamInviteRequest) -> site_service.TeamInviteResponse:
    return await site_service.send_team_invites(data)


@router.post("/account/password", dependencies=[Depends(require_frontend), Depends(current_user)])
async def account_password(
    data: site_service.PasswordChange, naebiseo_access: str | None = Cookie(default=None),
) -> site_service.SuccessResponse:
    return await site_service.change_password(naebiseo_access, data)


async def inbound_secret(x_inbound_secret: str | None = Header(default=None)) -> None:
    site_service.require_inbound_secret(x_inbound_secret)


@router.post("/inbound-mail", dependencies=[Depends(inbound_secret)])
async def inbound_mail(data: site_service.InboundMail) -> site_service.SuccessResponse:
    return await site_service.save_inbound_mail(data)


@router.post("/send-email", dependencies=[Depends(require_frontend), Depends(admin_user)])
def send_email(data: site_service.AdminSendMail) -> site_service.SuccessResponse:
    return site_service.send_admin_mail(data)


@router.post("/logout", dependencies=[Depends(require_frontend)])
async def logout(
    request: Request,
    response: Response,
    naebiseo_access: str | None = Cookie(default=None),
    email: str | None = Depends(optional_google_email),
) -> site_service.SuccessResponse:
    result = await site_service.sign_out_user(naebiseo_access, email)
    response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=is_https(request))
    response.delete_cookie(
        LoginService.SESSION_COOKIE, httponly=True, samesite="lax", secure=LoginService.cookie_secure(),
    )
    return result


@router.post("/chat", dependencies=[Depends(require_frontend), Depends(current_user)])
def chat(data: site_service.Question) -> site_service.ChatAnswer:
    return site_service.answer_question(data)


router.include_router(titanic_router)
router.include_router(feature_router)
router.include_router(cctv_router)
router.include_router(seoul_router)
router.include_router(google_router)
router.include_router(auth_router)
router.include_router(admin_router)
router.include_router(workshop_router)
app.include_router(router)
app.include_router(router, prefix="/api")
