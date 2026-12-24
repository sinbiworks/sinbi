from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from ......domain.constants.workshop_constants import WorkshopConstants

# 작업장·라운지 API 계약. 필드명은 프론트엔드 lib/api-contract.ts와 같다.
WorkshopRoleId = Literal["aa", "dba", "dev", "fe"]
WorkshopCharacterId = Literal[
    "publisher", "developer", "architect", "dba", "stargazer", "barista",
    "gamer", "gardener", "detective", "guitarist", "dreamer", "photographer",
]


class WorkshopSchema:
    def __init__(self):
        pass


# 다른 API의 SuccessResponse와 같은 모양({ok: true})이다.
class WorkshopSuccessResponse(BaseModel):
    ok: Literal[True]


class TeamAccess(BaseModel):
    name: str
    team: str


class WorkshopAgentRequest(BaseModel):
    agent_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20)]
    role: WorkshopRoleId
    character: WorkshopCharacterId


class WorkshopRoleRequest(BaseModel):
    role: WorkshopRoleId


class RoomPosition(BaseModel):
    x: float = Field(ge=0, le=WorkshopConstants.ROOM_WIDTH)
    y: float = Field(ge=0, le=WorkshopConstants.ROOM_HEIGHT)
    spot: Annotated[str, StringConstraints(pattern=r"^[a-z0-9-]{1,40}$")] | None = None


class WorkshopPositionRequest(RoomPosition):
    room: Literal["lounge", "workshop"]


class WorkshopMeetingRequest(BaseModel):
    gathered: bool


class WorkshopMember(BaseModel):
    agent_name: str
    role: WorkshopRoleId
    character: WorkshopCharacterId
    is_me: bool
    is_online: bool
    lounge_position: RoomPosition | None
    workshop_position: RoomPosition | None


class LoungeCall(BaseModel):
    id: str
    agent_name: str
    is_mine: bool


class WorkshopRoleList(BaseModel):
    members: list[WorkshopMember]
    gathered: bool
    lounge_call: LoungeCall | None
    chat_open: bool


class WorkshopMessageRequest(BaseModel):
    body: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=WorkshopConstants.CHAT_MESSAGE_MAX_LENGTH),
    ]


class WorkshopMessage(BaseModel):
    id: str
    agent_name: str
    body: str
    is_mine: bool
    created_at: datetime


class WorkshopMessageList(BaseModel):
    chat_open: bool
    messages: list[WorkshopMessage]
