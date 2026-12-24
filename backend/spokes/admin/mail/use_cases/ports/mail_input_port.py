from abc import ABC, abstractmethod

from ..dtos.mail_input_dto import AdminMailInputDto, InboundMailInputDto, MailInputDto, TeamInviteInputDto
from ..dtos.mail_output_dto import MailOutputDto, StudentListOutputDto, TeamInviteOutputDto


class MailInputPort(ABC):
    @abstractmethod
    async def send_contact_mail(self, data: MailInputDto) -> None: ...

    @abstractmethod
    async def receive_inbound_mail(self, data: InboundMailInputDto) -> None: ...

    @abstractmethod
    async def list_mails(self) -> MailOutputDto: ...

    @abstractmethod
    async def list_students(self) -> StudentListOutputDto: ...

    @abstractmethod
    def send_admin_mail(self, data: AdminMailInputDto) -> None: ...

    @abstractmethod
    async def send_team_invites(self, data: TeamInviteInputDto) -> TeamInviteOutputDto: ...
