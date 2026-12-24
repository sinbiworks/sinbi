from abc import ABC, abstractmethod

from ..dtos.game_input_dto import GameInputDto, RoutineSaveInputDto
from ..dtos.game_output_dto import GameOutputDto, RoutineListOutputDto


class GameInputPort(ABC):
    """게임 관리자 유스케이스: 개발일지 받기·보기, 루틴 저장·보기·지우기."""

    @abstractmethod
    async def save_report(self, data: GameInputDto) -> None: ...

    @abstractmethod
    async def list_reports(self) -> GameOutputDto: ...

    @abstractmethod
    async def list_routines(self) -> RoutineListOutputDto: ...

    @abstractmethod
    async def save_routine(self, data: RoutineSaveInputDto) -> None: ...

    @abstractmethod
    async def delete_routine(self, routine_id: str) -> None: ...
