from collections.abc import Awaitable
from typing import TypeVar

from fastapi import APIRouter, Depends, HTTPException, Response

from ......adapter.outbound.repositories.supabase_workshop_repository import SupabaseWorkshopRepository
from ......domain.vos.room_position_vo import RoomPositionVo
from ......domain.workshop_error import WorkshopError
from ......use_cases.dtos.workshop_input_dto import AgentSettingInputDto, PositionInputDto, WorkshopInputDto
from ......use_cases.interactors.workshop_interactor import WorkshopInteractor
from ..presenter.workshop_presenter import WorkshopPresenter
from ..schema.workshop_schema import (
    TeamAccess,
    WorkshopAgentRequest,
    WorkshopMeetingRequest,
    WorkshopMessageList,
    WorkshopMessageRequest,
    WorkshopPositionRequest,
    WorkshopRoleList,
    WorkshopRoleRequest,
    WorkshopSuccessResponse,
)

# 공용 인증 의존성. Vercel은 backend 패키지로, 로컬은 backend 폴더를 최상위로 실행한다.
if __package__ and __package__.startswith("backend."):
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_dependencies import (
        SessionUser,
        admin_user,
        current_user,
        require_frontend,
    )
else:
    from shared.auth.adapter.inbound.api.v1.router.auth_dependencies import (
        SessionUser,
        admin_user,
        current_user,
        require_frontend,
    )

router = APIRouter()

ERROR_STATUS = {"forbidden": 403, "conflict": 409, "unavailable": 503, "bad_gateway": 502}
Result = TypeVar("Result")


def workshop_interactor() -> WorkshopInteractor:
    """조립 지점: 인터랙터에 Supabase 저장소를 연결한다."""
    return WorkshopInteractor(SupabaseWorkshopRepository())


def caller(user: SessionUser) -> WorkshopInputDto:
    return WorkshopInputDto(email=user.email, is_admin=user.is_admin)


async def run(call: Awaitable[Result]) -> Result:
    """업무 실패(WorkshopError)를 HTTP 에러로 바꾼다."""
    try:
        return await call
    except WorkshopError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error


@router.get("/team-access")
async def team_access(response: Response, user: SessionUser = Depends(current_user)) -> TeamAccess:
    response.headers["Cache-Control"] = "no-store"
    output = await run(workshop_interactor().get_team_access(caller(user)))
    return WorkshopPresenter.team_access(output)


@router.post("/workshop/agent", dependencies=[Depends(require_frontend)])
async def workshop_agent(
    data: WorkshopAgentRequest, user: SessionUser = Depends(current_user),
) -> WorkshopSuccessResponse:
    setting = AgentSettingInputDto(agent_name=data.agent_name, role=data.role, character=data.character)
    await run(workshop_interactor().save_agent(caller(user), setting))
    return WorkshopSuccessResponse(ok=True)


@router.post("/workshop/role", dependencies=[Depends(require_frontend)])
async def workshop_role(
    data: WorkshopRoleRequest, user: SessionUser = Depends(current_user),
) -> WorkshopSuccessResponse:
    await run(workshop_interactor().change_role(caller(user), data.role))
    return WorkshopSuccessResponse(ok=True)


@router.post("/workshop/meeting", dependencies=[Depends(require_frontend)])
async def workshop_meeting(
    data: WorkshopMeetingRequest, user: SessionUser = Depends(admin_user),
) -> WorkshopSuccessResponse:
    await run(workshop_interactor().set_meeting(caller(user), data.gathered))
    return WorkshopSuccessResponse(ok=True)


@router.post("/workshop/lounge-call", dependencies=[Depends(require_frontend)])
async def workshop_lounge_call(user: SessionUser = Depends(current_user)) -> WorkshopSuccessResponse:
    await run(workshop_interactor().call_lounge(caller(user)))
    return WorkshopSuccessResponse(ok=True)


@router.post("/workshop/position", dependencies=[Depends(require_frontend)])
async def workshop_position(
    data: WorkshopPositionRequest, user: SessionUser = Depends(current_user),
) -> WorkshopSuccessResponse:
    position = PositionInputDto(room=data.room, position=RoomPositionVo(x=data.x, y=data.y, spot=data.spot))
    await run(workshop_interactor().save_position(caller(user), position))
    return WorkshopSuccessResponse(ok=True)


@router.get("/workshop/messages")
async def workshop_messages(
    response: Response, user: SessionUser = Depends(current_user),
) -> WorkshopMessageList:
    response.headers["Cache-Control"] = "no-store"
    output = await run(workshop_interactor().list_messages(caller(user)))
    return WorkshopPresenter.message_list(output)


@router.post("/workshop/messages/send", dependencies=[Depends(require_frontend)])
async def workshop_send_message(
    data: WorkshopMessageRequest, user: SessionUser = Depends(current_user),
) -> WorkshopSuccessResponse:
    await run(workshop_interactor().send_message(caller(user), data.body))
    return WorkshopSuccessResponse(ok=True)


@router.get("/workshop/roles")
async def workshop_roles(
    response: Response, user: SessionUser = Depends(current_user),
) -> WorkshopRoleList:
    response.headers["Cache-Control"] = "no-store"
    interactor = workshop_interactor()
    output = await run(interactor.list_team(caller(user)))
    try:
        return WorkshopPresenter.role_list(output)
    except WorkshopError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error
