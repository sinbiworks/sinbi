from abc import ABC, abstractmethod

from ..dtos.workshop_input_dto import AgentSettingInputDto, PositionInputDto, WorkshopInputDto
from ..dtos.workshop_output_dto import MessageListOutputDto, TeamAccessOutputDto, WorkshopOutputDto


class WorkshopInputPort(ABC):
    """작업장·라운지 유스케이스."""

    @abstractmethod
    async def mark_presence(self, email: str, online: bool) -> None: ...

    @abstractmethod
    async def get_team_access(self, user: WorkshopInputDto) -> TeamAccessOutputDto: ...

    @abstractmethod
    async def save_agent(self, user: WorkshopInputDto, data: AgentSettingInputDto) -> None: ...

    @abstractmethod
    async def change_role(self, user: WorkshopInputDto, role: str) -> None: ...

    @abstractmethod
    async def set_meeting(self, user: WorkshopInputDto, gathered: bool) -> None: ...

    @abstractmethod
    async def call_lounge(self, user: WorkshopInputDto) -> None: ...

    @abstractmethod
    async def save_position(self, user: WorkshopInputDto, data: PositionInputDto) -> None: ...

    @abstractmethod
    async def list_team(self, user: WorkshopInputDto) -> WorkshopOutputDto: ...

    @abstractmethod
    async def list_messages(self, user: WorkshopInputDto) -> MessageListOutputDto: ...

    @abstractmethod
    async def send_message(self, user: WorkshopInputDto, body: str) -> None: ...
