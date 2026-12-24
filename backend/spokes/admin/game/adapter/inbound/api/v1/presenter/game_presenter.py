from datetime import datetime, timedelta, timezone

from ......use_cases.dtos.game_output_dto import GameOutputDto, RoutineListOutputDto
from ..schema.game_schema import GameReport, GameReportList, Routine, RoutineList

KST = timezone(timedelta(hours=9))


class GamePresenter:
    """출력 DTO → API 응답. 시각은 한국 시간 'YYYY.MM.DD HH:MM'으로 보여 준다."""

    def __init__(self):
        pass

    @staticmethod
    def kst(value: datetime) -> str:
        return f"{value.astimezone(KST):%Y.%m.%d %H:%M}"

    @staticmethod
    def report_list(output: GameOutputDto) -> GameReportList:
        return GameReportList(reports=[
            GameReport(
                id=report.id, subject=report.subject, from_email=report.from_email,
                body_html=report.body_html, body_text=report.body_text, received_at=GamePresenter.kst(report.received_at),
            )
            for report in output.reports
        ])

    @staticmethod
    def routine_list(output: RoutineListOutputDto) -> RoutineList:
        return RoutineList(routines=[
            Routine(id=routine.id, title=routine.title, content=routine.content, updated_at=GamePresenter.kst(routine.updated_at))
            for routine in output.routines
        ])
