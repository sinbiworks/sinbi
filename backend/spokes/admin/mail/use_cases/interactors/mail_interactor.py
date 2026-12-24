from ...domain.constants.mail_constants import MailConstants
from ...domain.mail_error import MailError
from ...domain.vos.contact_attachment_vo import ContactAttachmentVo
from ...domain.vos.team_invite_vo import TeamInviteVo
from ..dtos.mail_input_dto import AdminMailInputDto, InboundMailInputDto, MailInputDto, TeamInviteInputDto
from ..dtos.mail_output_dto import MailOutputDto, StudentListOutputDto, TeamInviteOutputDto, TeamInviteResultDto
from ..ports.account_port import AccountPort
from ..ports.mail_input_port import MailInputPort
from ..ports.mail_repository_port import MailRepositoryPort
from ..ports.mail_sender_port import MailSenderPort
from ..ports.report_inbox_port import ReportInboxPort


class MailInteractor(MailInputPort):
    """사이트로 들어오고 나가는 메일 흐름: 연락 메일, 받은 메일, 주소록, 메일 쓰기, 1팀 초대."""

    def __init__(
        self, repository: MailRepositoryPort, sender: MailSenderPort, accounts: AccountPort, reports: ReportInboxPort,
    ):
        self.repository = repository
        self.sender = sender
        self.accounts = accounts
        self.reports = reports

    async def send_contact_mail(self, data: MailInputDto) -> None:
        ContactAttachmentVo.validate_all(data.attachments)
        await self.sender.send_contact(data)

    async def receive_inbound_mail(self, data: InboundMailInputDto) -> None:
        """game@로 온 메일은 개발일지로, 나머지는 hello@ 받은 메일 목록으로 저장한다."""
        if data.to_email and data.to_email.lower() == MailConstants.GAME_REPORT_EMAIL:
            await self.reports.save_report(data.subject, data.from_email, data.raw_base64)
            return
        await self.repository.save_inbound(data.subject, data.from_email)

    async def list_mails(self) -> MailOutputDto:
        """hello@sinbiworks.com으로 받은 메일을 최근 순으로 돌려준다."""
        return MailOutputDto(mails=await self.repository.list_inbound(MailConstants.INBOX_LIST_LIMIT))

    async def list_students(self) -> StudentListOutputDto:
        """주소록에 보여 줄 수강생 목록을 번호 순으로 돌려준다."""
        return StudentListOutputDto(students=await self.repository.list_students())

    def send_admin_mail(self, data: AdminMailInputDto) -> None:
        """관리자가 쓴 메일을 hello@sinbiworks.com 이름으로 보낸다. 답장도 같은 주소로 온다."""
        self.sender.send_admin(data)

    async def send_team_invites(self, data: TeamInviteInputDto) -> TeamInviteOutputDto:
        """고른 1팀 팀원마다 임시 비밀번호로 로그인 계정을 준비하고 초대 메일을 보낸다. 결과는 사람별로 돌려준다."""
        self.sender.require_configured()
        ids = sorted(set(data.student_ids))
        students = await self.repository.find_team_students(MailConstants.TEAM_ONE, ids)
        if len(students) != len(ids):
            raise MailError("invalid", "1팀 팀원이 아닌 사람이 포함되어 있습니다.")
        results: list[TeamInviteResultDto] = []
        for student in students:
            invite = TeamInviteVo(name=student.name, email=student.email, password=TeamInviteVo.new_password())
            try:
                await self.accounts.set_password(invite.email, invite.password)
            except MailError as error:
                results.append(TeamInviteResultDto(student.id, student.name, student.email, False, error.message))
                continue
            ok = self.sender.send_invite(invite, f"team-invite/{data.request_id}/{student.id}")
            message = "초대 메일을 보냈습니다." if ok else "비밀번호는 새로 정해졌지만 메일을 보내지 못했습니다. 다시 보내 주세요."
            results.append(TeamInviteResultDto(student.id, student.name, student.email, ok, message))
        return TeamInviteOutputDto(results=results)
