from dataclasses import dataclass, field

from ...domain.vos.contact_attachment_vo import ContactAttachmentVo


@dataclass(frozen=True)
class MailInputDto:
    """사이트 메일 창에서 hello@로 보내는 연락 메일."""

    reply_to: str
    subject: str
    message: str
    request_id: str
    attachments: list[ContactAttachmentVo] = field(default_factory=list)


@dataclass(frozen=True)
class InboundMailInputDto:
    """Cloudflare Email Worker가 알려 준 받은 메일."""

    subject: str
    from_email: str
    to_email: str | None
    raw_base64: str | None


@dataclass(frozen=True)
class AdminMailInputDto:
    """관리자가 메일 쓰기 화면에서 보내는 메일."""

    to: str
    subject: str
    message: str
    request_id: str


@dataclass(frozen=True)
class TeamInviteInputDto:
    student_ids: list[int]
    request_id: str
