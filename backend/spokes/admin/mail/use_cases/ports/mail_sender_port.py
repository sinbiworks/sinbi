from abc import ABC, abstractmethod

from ...domain.vos.team_invite_vo import TeamInviteVo
from ..dtos.mail_input_dto import AdminMailInputDto, MailInputDto


class MailSenderPort(ABC):
    """메일 발송. 실패하면 MailError를 올린다(초대 메일은 성공 여부만 돌려준다)."""

    @abstractmethod
    async def send_contact(self, data: MailInputDto) -> None: ...

    @abstractmethod
    def send_admin(self, data: AdminMailInputDto) -> None: ...

    @abstractmethod
    def require_configured(self) -> None:
        """발송 설정이 없으면 MailError(unavailable)를 올린다."""

    @abstractmethod
    def send_invite(self, invite: TeamInviteVo, idempotency_key: str) -> bool: ...
