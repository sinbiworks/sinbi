from .....game.adapter.outbound.repositories.supabase_game_repository import SupabaseGameRepository
from .....game.domain.game_error import GameError
from .....game.use_cases.dtos.game_input_dto import GameInputDto
from .....game.use_cases.interactors.game_interactor import GameInteractor
from ....domain.mail_error import MailError
from ....use_cases.ports.report_inbox_port import ReportInboxPort


class GameReportRepository(ReportInboxPort):
    """개발일지 메일을 게임 관리자 스포크에 넘긴다. 게임 쪽 실패는 같은 의미의 MailError로 바꾼다."""

    def __init__(self):
        pass

    async def save_report(self, subject: str, from_email: str, raw_base64: str | None) -> None:
        try:
            await GameInteractor(SupabaseGameRepository()).save_report(
                GameInputDto(subject=subject, from_email=from_email, raw_base64=raw_base64),
            )
        except GameError as error:
            code = "unprocessable" if error.code == "unprocessable" else "unavailable" if error.code == "unavailable" else "bad_gateway"
            raise MailError(code, error.message) from error
