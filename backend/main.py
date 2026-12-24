from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

if __package__:
    from .spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router import router as cctv_router
    from .spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router import router as seoul_router
    from .spokes.launcher.feature.controller.feature_controller import router as feature_router
    from .shared.login.controller.login_controller import google_router
    from .spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router
    from .shared.auth.controller.auth_controller import router as auth_router
    from .spokes.admin.controller.admin_controller import router as admin_router
    from .spokes.workspace.workshop.adapter.inbound.api.v1.router.workshop_router import router as workshop_router
    from .shared.auth.adapter.inbound.api.v1.router.auth_dependencies import frontend_origins
    from .shared.auth.adapter.inbound.api.v1.router.auth_router import router as session_router
    from .spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import router as mail_router
    from .spokes.admin.game.adapter.inbound.api.v1.router.game_router import router as game_router
    from .spokes.admin.inquiry.adapter.inbound.api.v1.router.inquiry_router import router as inquiry_router
    from .spokes.guest.chat.adapter.inbound.api.v1.router.chat_router import router as chat_router
else:
    from spokes.workspace.seoul.adapter.inbound.api.v1.router.cctv_router import router as cctv_router
    from spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_router import router as seoul_router
    from spokes.launcher.feature.controller.feature_controller import router as feature_router
    from shared.login.controller.login_controller import google_router
    from spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router
    from shared.auth.controller.auth_controller import router as auth_router
    from spokes.admin.controller.admin_controller import router as admin_router
    from spokes.workspace.workshop.adapter.inbound.api.v1.router.workshop_router import router as workshop_router
    from shared.auth.adapter.inbound.api.v1.router.auth_dependencies import frontend_origins
    from shared.auth.adapter.inbound.api.v1.router.auth_router import router as session_router
    from spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import router as mail_router
    from spokes.admin.game.adapter.inbound.api.v1.router.game_router import router as game_router
    from spokes.admin.inquiry.adapter.inbound.api.v1.router.inquiry_router import router as inquiry_router
    from spokes.guest.chat.adapter.inbound.api.v1.router.chat_router import router as chat_router


# 로컬 실행은 main:app, Vercel 진입점은 backend.main:app을 가져옵니다.
if __name__ == "main":
    load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI()
router = APIRouter()
FRONTEND_ORIGINS = frontend_origins()

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


router.include_router(session_router)
router.include_router(mail_router)
router.include_router(inquiry_router)
router.include_router(game_router)
router.include_router(chat_router)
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
