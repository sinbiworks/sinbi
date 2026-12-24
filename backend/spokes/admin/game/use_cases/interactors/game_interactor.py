from datetime import datetime, timezone

from ...domain.constants.game_constants import GameConstants
from ...domain.game_error import GameError
from ...domain.vos.report_body_vo import ReportBodyVo
from ..dtos.game_input_dto import GameInputDto, RoutineSaveInputDto
from ..dtos.game_output_dto import GameOutputDto, RoutineListOutputDto
from ..ports.game_input_port import GameInputPort
from ..ports.game_repository_port import GameRepositoryPort


class GameInteractor(GameInputPort):
    """개발일지(아침 보고)와 루틴 지시문 흐름. 루틴은 저장만 하고 실행하거나 예약하지 않는다."""

    def __init__(self, repository: GameRepositoryPort):
        self.repository = repository

    async def save_report(self, data: GameInputDto) -> None:
        if not data.raw_base64:
            raise GameError("unprocessable", "개발일지 메일 본문이 없습니다.")
        body = ReportBodyVo.from_base64(data.raw_base64)
        await self.repository.save_report(data.subject, data.from_email, body)

    async def list_reports(self) -> GameOutputDto:
        """game@sinbiworks.com으로 받은 개발일지를 최근 순으로 돌려준다."""
        return GameOutputDto(reports=await self.repository.list_reports(GameConstants.REPORT_LIST_LIMIT))

    async def list_routines(self) -> RoutineListOutputDto:
        """저장된 루틴을 최근에 고친 순서로 돌려준다."""
        return RoutineListOutputDto(routines=await self.repository.list_routines())

    async def save_routine(self, data: RoutineSaveInputDto) -> None:
        """id가 없으면 새 루틴을 만들고, 있으면 그 루틴을 고친다. 고칠 루틴이 없으면 not_found다."""
        now = datetime.now(timezone.utc)
        if data.id is None:
            changed = await self.repository.create_routine(data.title, data.content, now)
        else:
            changed = await self.repository.update_routine(data.id, data.title, data.content, now)
        if changed == 0:
            raise GameError("not_found", "고칠 루틴을 찾을 수 없습니다.")

    async def delete_routine(self, routine_id: str) -> None:
        if await self.repository.delete_routine(routine_id) == 0:
            raise GameError("not_found", "지울 루틴을 찾을 수 없습니다.")
