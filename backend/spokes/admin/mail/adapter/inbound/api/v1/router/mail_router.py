import hmac
import os
from collections.abc import Awaitable
from typing import TypeVar

from fastapi import APIRouter, Depends, Header, HTTPException

from ......adapter.outbound.repositories.game_report_repository import GameReportRepository
from ......adapter.outbound.repositories.resend_mail_repository import ResendMailRepository
from ......adapter.outbound.repositories.supabase_account_repository import SupabaseAccountRepository
from ......adapter.outbound.repositories.supabase_mail_repository import SupabaseMailRepository
from ......domain.mail_error import MailError
from ......domain.vos.contact_attachment_vo import ContactAttachmentVo
from ......use_cases.dtos.mail_input_dto import AdminMailInputDto, InboundMailInputDto, MailInputDto, TeamInviteInputDto
from ......use_cases.interactors.mail_interactor import MailInteractor
from ..presenter.mail_presenter import MailPresenter
from ..schema.mail_schema import (
    AdminMailList, AdminSendMail, ContactMail, InboundMail, MailSuccessResponse, StudentList,
    TeamInviteRequest, TeamInviteResponse,
)

# 공용 인증 의존성. Vercel은 backend 패키지로, 로컬은 backend 폴더를 최상위로 실행한다.
if __package__ and __package__.startswith("backend."):
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_dependencies import admin_user, require_frontend
else:
    from shared.auth.adapter.inbound.api.v1.router.auth_dependencies import admin_user, require_frontend

router = APIRouter()

ERROR_STATUS = {
    "invalid": 400, "unauthorized": 401, "too_large": 413, "unprocessable": 422,
    "rate_limited": 429, "bad_gateway": 502, "unavailable": 503,
}
Result = TypeVar("Result")


def mail_interactor() -> MailInteractor:
    """조립 지점: 인터랙터에 Supabase·Resend 저장소와 게임 관리자(개발일지)를 연결한다."""
    return MailInteractor(SupabaseMailRepository(), ResendMailRepository(), SupabaseAccountRepository(), GameReportRepository())


async def run(call: Awaitable[Result]) -> Result:
    """업무 실패(MailError)를 HTTP 에러로 바꾼다."""
    try:
        return await call
    except MailError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error


async def inbound_secret(x_inbound_secret: str | None = Header(default=None)) -> None:
    """Cloudflare Email Worker가 보낸 요청인지 공유 비밀값으로 확인한다."""
    expected = os.getenv("INBOUND_MAIL_SECRET")
    if not expected:
        raise HTTPException(503, "INBOUND_MAIL_SECRET 설정이 필요합니다.")
    if not x_inbound_secret or not hmac.compare_digest(x_inbound_secret, expected):
        raise HTTPException(401, "허용되지 않은 요청입니다.")


@router.post("/contact-mail", dependencies=[Depends(require_frontend)])
async def send_contact_mail(data: ContactMail) -> MailSuccessResponse:
    mail = MailInputDto(
        reply_to=str(data.reply_to), subject=data.subject, message=data.message, request_id=str(data.request_id),
        attachments=[ContactAttachmentVo(filename=item.filename, content=item.content) for item in data.attachments],
    )
    await run(mail_interactor().send_contact_mail(mail))
    return MailSuccessResponse(ok=True)


@router.get("/admin/mails", dependencies=[Depends(admin_user)])
async def admin_mails() -> AdminMailList:
    return MailPresenter.mail_list(await run(mail_interactor().list_mails()))


@router.get("/admin/students", dependencies=[Depends(admin_user)])
async def admin_students() -> StudentList:
    return MailPresenter.student_list(await run(mail_interactor().list_students()))


@router.post("/admin/team-invites", dependencies=[Depends(require_frontend), Depends(admin_user)])
async def team_invites(data: TeamInviteRequest) -> TeamInviteResponse:
    invite = TeamInviteInputDto(student_ids=data.student_ids, request_id=str(data.request_id))
    return MailPresenter.invite_response(await run(mail_interactor().send_team_invites(invite)))


@router.post("/inbound-mail", dependencies=[Depends(inbound_secret)])
async def inbound_mail(data: InboundMail) -> MailSuccessResponse:
    mail = InboundMailInputDto(
        subject=data.subject, from_email=str(data.from_email),
        to_email=str(data.to_email) if data.to_email else None, raw_base64=data.raw_base64,
    )
    await run(mail_interactor().receive_inbound_mail(mail))
    return MailSuccessResponse(ok=True)


@router.post("/send-email", dependencies=[Depends(require_frontend), Depends(admin_user)])
def send_email(data: AdminSendMail) -> MailSuccessResponse:
    mail = AdminMailInputDto(to=str(data.to), subject=data.subject, message=data.message, request_id=str(data.request_id))
    try:
        mail_interactor().send_admin_mail(mail)
    except MailError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error
    return MailSuccessResponse(ok=True)
