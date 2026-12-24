from datetime import datetime, timezone
from uuid import uuid4

from ...domain.constants.workshop_constants import WorkshopConstants
from ...domain.entities.team_member_entity import TeamMemberEntity
from ...domain.entities.workshop_meeting_entity import WorkshopMeetingEntity
from ...domain.workshop_error import WorkshopError
from ..dtos.workshop_input_dto import AgentSettingInputDto, PositionInputDto, WorkshopInputDto
from ..dtos.workshop_output_dto import (
    LoungeCallOutputDto,
    MemberOutputDto,
    MessageListOutputDto,
    MessageOutputDto,
    TeamAccessOutputDto,
    WorkshopOutputDto,
)
from ..ports.workshop_input_port import WorkshopInputPort
from ..ports.workshop_repository_port import WorkshopRepositoryPort

NO_AGENT = "에이전트를 먼저 설정해 주세요."
CHAT_CLOSED = "접속한 팀원이 모두 원탁에 모이면 채팅할 수 있어요."


def normalize_email(email: str) -> str:
    return email.strip().lower()


class WorkshopInteractor(WorkshopInputPort):
    """1팀 라운지·작업장의 입장, 에이전트, 위치, 모임 흐름을 조립한다."""

    def __init__(self, repository: WorkshopRepositoryPort):
        self.repository = repository

    async def mark_presence(self, email: str, online: bool) -> None:
        """접속 표시는 부가 정보라서 실패해도 로그인·로그아웃·입장 요청은 막지 않고 서버 로그만 남긴다."""
        try:
            await self.repository.mark_presence(normalize_email(email), online, datetime.now(timezone.utc))
        except WorkshopError as error:
            print(f"[presence] 접속 상태 저장 실패: {error.message}")

    async def admit(self, user: WorkshopInputDto) -> TeamMemberEntity:
        """1팀이거나 관리자일 때만 라운지·작업장에 들여보내고 접속 표시를 남긴다."""
        student = await self.repository.find_student(normalize_email(user.email))
        member = TeamMemberEntity.admit(student, user.is_admin)
        if member is None:
            raise WorkshopError("forbidden", "1팀 팀원만 들어올 수 있습니다.")
        await self.mark_presence(user.email, True)
        return member

    async def get_team_access(self, user: WorkshopInputDto) -> TeamAccessOutputDto:
        member = await self.admit(user)
        return TeamAccessOutputDto(name=member.name, team=member.team)

    async def save_agent(self, user: WorkshopInputDto, data: AgentSettingInputDto) -> None:
        """에이전트(이름·역할·캐릭터)를 저장한다. 다시 설정하면 덮어쓴다."""
        member = await self.admit(user)
        await self.repository.save_agent(
            normalize_email(user.email), member, data.agent_name, data.role, data.character, datetime.now(timezone.utc),
        )

    async def change_role(self, user: WorkshopInputDto, role: str) -> None:
        """작업장에서 내 에이전트를 다른 역할 구역으로 옮겼을 때 역할만 바꾼다."""
        await self.admit(user)
        if not await self.repository.update_role(normalize_email(user.email), role, datetime.now(timezone.utc)):
            raise WorkshopError("conflict", NO_AGENT)

    async def set_meeting(self, user: WorkshopInputDto, gathered: bool) -> None:
        """관리자가 팀 에이전트를 가운데로 모이게 하거나 자리로 돌려보낸다.
        모이거나 자리로 돌아가면 작업장에서 돌아다니던 에이전트는 모두 역할 책상 자리로 정리한다."""
        member = await self.admit(user)
        await self.repository.save_gathered(member.team, gathered, datetime.now(timezone.utc))
        await self.repository.clear_workshop_positions(member.team)

    async def call_lounge(self, user: WorkshopInputDto) -> None:
        """다른 팀원들에게 라운지로 모이자고 요청한다. 화면에는 실명 대신 에이전트 이름을 보여 준다."""
        member = await self.admit(user)
        email = normalize_email(user.email)
        agent_name = await self.repository.find_agent_name(email)
        if agent_name is None:
            raise WorkshopError("conflict", NO_AGENT)
        await self.repository.save_lounge_call(member.team, str(uuid4()), email, agent_name, datetime.now(timezone.utc))

    async def save_position(self, user: WorkshopInputDto, data: PositionInputDto) -> None:
        """라운지나 작업장에서 내 에이전트가 걸어간 위치와 상호작용 중인 물건을 저장한다."""
        await self.admit(user)
        if not await self.repository.update_position(normalize_email(user.email), data.room, data.position):
            raise WorkshopError("conflict", NO_AGENT)

    async def list_team(self, user: WorkshopInputDto) -> WorkshopOutputDto:
        """같은 팀 에이전트(설정한 순서)와 모임 상태를 돌려준다. 실명과 이메일은 내보내지 않는다."""
        member = await self.admit(user)
        my_email = normalize_email(user.email)
        agents = await self.repository.list_team_members(member.team)
        now = datetime.now(timezone.utc)
        members = [
            MemberOutputDto(
                agent_name=agent.agent_name, role=agent.role, character=agent.character,
                is_me=agent.email == my_email, is_online=agent.is_present(now),
                lounge_position=agent.lounge_position, workshop_position=agent.workshop_position,
            )
            for agent in agents
        ]
        meeting = await self.repository.find_meeting(member.team)
        gathered = meeting.gathered if meeting else False
        chat_open = WorkshopMeetingEntity.is_chat_open(gathered, agents, now)
        lounge_call = None
        if meeting and meeting.has_active_lounge_call(now):
            lounge_call = LoungeCallOutputDto(
                id=str(meeting.lounge_call_id), agent_name=str(meeting.lounge_call_agent),
                is_mine=meeting.lounge_call_email == my_email,
            )
        return WorkshopOutputDto(members=members, gathered=gathered, lounge_call=lounge_call, chat_open=chat_open)

    async def is_chat_open(self, team: str) -> bool:
        meeting = await self.repository.find_meeting(team)
        agents = await self.repository.list_team_members(team)
        return WorkshopMeetingEntity.is_chat_open(meeting.gathered if meeting else False, agents, datetime.now(timezone.utc))

    async def list_messages(self, user: WorkshopInputDto) -> MessageListOutputDto:
        """원탁 채팅이 열려 있을 때만 팀의 최근 메시지를 돌려준다. 메시지는 지우지 않고 계속 남는다."""
        member = await self.admit(user)
        if not await self.is_chat_open(member.team):
            return MessageListOutputDto(chat_open=False, messages=[])
        my_email = normalize_email(user.email)
        messages = await self.repository.list_messages(member.team, WorkshopConstants.CHAT_HISTORY_LIMIT)
        return MessageListOutputDto(
            chat_open=True,
            messages=[
                MessageOutputDto(
                    id=message.id, agent_name=message.agent_name, body=message.body,
                    is_mine=message.email == my_email, created_at=message.created_at,
                )
                for message in messages
            ],
        )

    async def send_message(self, user: WorkshopInputDto, body: str) -> None:
        """원탁 채팅이 열려 있을 때만 내 에이전트 이름으로 메시지를 남긴다."""
        member = await self.admit(user)
        email = normalize_email(user.email)
        agent_name = await self.repository.find_agent_name(email)
        if agent_name is None:
            raise WorkshopError("conflict", NO_AGENT)
        if not await self.is_chat_open(member.team):
            raise WorkshopError("conflict", CHAT_CLOSED)
        await self.repository.save_message(member.team, email, agent_name, body, datetime.now(timezone.utc))
