import os

import httpx
import resend

from ....domain.constants.mail_constants import MailConstants
from ....domain.mail_error import MailError
from ....domain.vos.team_invite_vo import TeamInviteVo
from ....use_cases.dtos.mail_input_dto import AdminMailInputDto, MailInputDto
from ....use_cases.ports.mail_sender_port import MailSenderPort


class ResendMailRepository(MailSenderPort):
    """Resend로 메일을 보낸다. 같은 요청 번호로 다시 보내면 Resend가 한 번만 보낸다(idempotency)."""

    def __init__(self):
        pass

    async def send_contact(self, data: MailInputDto) -> None:
        api_key = os.getenv("RESEND_API_KEY")
        if not api_key:
            raise MailError("unavailable", "직접 발송 설정이 필요합니다. 메일 앱을 이용해 주세요.")
        error_message = MailConstants.CONTACT_SEND_ERROR
        try:
            async with httpx.AsyncClient(timeout=12) as client:
                result = await client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {api_key}", "Idempotency-Key": f"contact-mail/{data.request_id}"},
                    json={
                        "from": os.getenv("CONTACT_FROM_EMAIL") or MailConstants.CONTACT_FROM_DEFAULT,
                        "to": [MailConstants.CONTACT_TO_EMAIL],
                        "reply_to": data.reply_to,
                        "subject": f"[Sinbi] {data.subject}",
                        "text": data.message,
                        "attachments": [
                            {"filename": attachment.filename, "content": attachment.content}
                            for attachment in data.attachments
                        ],
                    },
                )
        except httpx.RequestError as error:
            raise MailError("bad_gateway", error_message) from error
        if result.status_code == 429:
            raise MailError("rate_limited", "발송 요청이 많습니다. 잠시 후 다시 시도해 주세요.")
        if not result.is_success:
            print(f"[contact-mail] Resend {result.status_code}: {result.text[:300]}")
            raise MailError("bad_gateway", error_message)
        try:
            payload = result.json()
        except ValueError as error:
            raise MailError("bad_gateway", error_message) from error
        if not isinstance(payload, dict) or not isinstance(payload.get("id"), str):
            raise MailError("bad_gateway", error_message)

    def require_configured(self) -> None:
        api_key = os.getenv("RESEND_API_KEY")
        if not api_key:
            raise MailError("unavailable", "RESEND_API_KEY 설정이 필요합니다.")
        resend.api_key = api_key

    def send_admin(self, data: AdminMailInputDto) -> None:
        self.require_configured()
        try:
            result = resend.Emails.send(
                {
                    "from": f"Sinbi <{MailConstants.CONTACT_TO_EMAIL}>",
                    "to": [data.to],
                    "reply_to": MailConstants.CONTACT_TO_EMAIL,
                    "subject": data.subject,
                    "text": data.message,
                },
                {"idempotency_key": f"admin-mail/{data.request_id}"},
            )
        except resend.exceptions.RateLimitError as error:
            raise MailError("rate_limited", "발송 요청이 많습니다. 잠시 후 다시 시도해 주세요.") from error
        except resend.exceptions.ResendError as error:
            print(f"[send-email] Resend 오류: {error}")
            raise MailError("bad_gateway", "메일을 보내지 못했습니다. 받는 주소를 확인하고 다시 시도해 주세요.") from error
        if not isinstance(result.get("id"), str):
            raise MailError("bad_gateway", "메일을 보내지 못했습니다.")

    def send_invite(self, invite: TeamInviteVo, idempotency_key: str) -> bool:
        try:
            sent = resend.Emails.send(
                {
                    "from": f"Sinbi <{MailConstants.CONTACT_TO_EMAIL}>",
                    "to": [invite.email],
                    "reply_to": MailConstants.CONTACT_TO_EMAIL,
                    "subject": MailConstants.TEAM_INVITE_SUBJECT,
                    "text": invite.text(),
                },
                {"idempotency_key": idempotency_key},
            )
        except resend.exceptions.ResendError as error:
            print(f"[team-invite] Resend 오류: {error}")
            return False
        return isinstance(sent.get("id"), str)
