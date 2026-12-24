from pydantic import ValidationError

from ......domain.vos.room_position_vo import RoomPositionVo
from ......domain.workshop_error import WorkshopError
from ......use_cases.dtos.workshop_output_dto import MessageListOutputDto, TeamAccessOutputDto, WorkshopOutputDto
from ..schema.workshop_schema import (
    LoungeCall,
    RoomPosition,
    TeamAccess,
    WorkshopMember,
    WorkshopMessage,
    WorkshopMessageList,
    WorkshopRoleList,
)


class WorkshopPresenter:
    """유스케이스 출력 DTO를 API 응답 모델로 바꾼다."""

    def __init__(self):
        pass

    @staticmethod
    def room_position(position: RoomPositionVo | None) -> RoomPosition | None:
        return RoomPosition(x=position.x, y=position.y, spot=position.spot) if position else None

    @staticmethod
    def team_access(output: TeamAccessOutputDto) -> TeamAccess:
        return TeamAccess(name=output.name, team=output.team)

    @staticmethod
    def role_list(output: WorkshopOutputDto) -> WorkshopRoleList:
        try:
            members = [
                WorkshopMember.model_validate({
                    "agent_name": member.agent_name, "role": member.role, "character": member.character,
                    "is_me": member.is_me, "is_online": member.is_online,
                    "lounge_position": WorkshopPresenter.room_position(member.lounge_position),
                    "workshop_position": WorkshopPresenter.room_position(member.workshop_position),
                })
                for member in output.members
            ]
        except ValidationError as error:
            # 저장소에 계약에 없는 역할·캐릭터 값이 있으면 저장소 형식 오류로 본다.
            raise WorkshopError("bad_gateway", "팀 에이전트 목록 형식이 올바르지 않습니다.") from error
        lounge_call = output.lounge_call
        return WorkshopRoleList(
            members=members, gathered=output.gathered,
            lounge_call=LoungeCall(id=lounge_call.id, agent_name=lounge_call.agent_name, is_mine=lounge_call.is_mine)
            if lounge_call else None,
            chat_open=output.chat_open,
        )

    @staticmethod
    def message_list(output: MessageListOutputDto) -> WorkshopMessageList:
        return WorkshopMessageList(
            chat_open=output.chat_open,
            messages=[
                WorkshopMessage(
                    id=message.id, agent_name=message.agent_name, body=message.body,
                    is_mine=message.is_mine, created_at=message.created_at,
                )
                for message in output.messages
            ],
        )
