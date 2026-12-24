from collections.abc import Awaitable
from typing import TypeVar

from fastapi import APIRouter, Depends, HTTPException, Response

from ......adapter.outbound.repositories.supabase_game_repository import SupabaseGameRepository
from ......domain.game_error import GameError
from ......use_cases.dtos.game_input_dto import RoutineSaveInputDto
from ......use_cases.interactors.game_interactor import GameInteractor
from ..presenter.game_presenter import GamePresenter
from ..schema.game_schema import GameReportList, GameSuccessResponse, RoutineDelete, RoutineList, RoutineSave

# 공용 인증 의존성. Vercel은 backend 패키지로, 로컬은 backend 폴더를 최상위로 실행한다.
if __package__ and __package__.startswith("backend."):
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_dependencies import admin_user, require_frontend
else:
    from shared.auth.adapter.inbound.api.v1.router.auth_dependencies import admin_user, require_frontend

router = APIRouter()

ERROR_STATUS = {"not_found": 404, "unprocessable": 422, "bad_gateway": 502, "unavailable": 503}
Result = TypeVar("Result")


def game_interactor() -> GameInteractor:
    """조립 지점: 인터랙터에 Supabase 저장소를 연결한다."""
    return GameInteractor(SupabaseGameRepository())


async def run(call: Awaitable[Result]) -> Result:
    """업무 실패(GameError)를 HTTP 에러로 바꾼다."""
    try:
        return await call
    except GameError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error


@router.get("/admin/routines", dependencies=[Depends(admin_user)])
async def admin_routines(response: Response) -> RoutineList:
    response.headers["Cache-Control"] = "no-store"
    return GamePresenter.routine_list(await run(game_interactor().list_routines()))


@router.get("/admin/game-reports", dependencies=[Depends(admin_user)])
async def admin_game_reports(response: Response) -> GameReportList:
    response.headers["Cache-Control"] = "no-store"
    return GamePresenter.report_list(await run(game_interactor().list_reports()))


@router.post("/admin/routines/save", dependencies=[Depends(require_frontend), Depends(admin_user)])
async def admin_routine_save(data: RoutineSave) -> GameSuccessResponse:
    routine = RoutineSaveInputDto(id=str(data.id) if data.id else None, title=data.title, content=data.content)
    await run(game_interactor().save_routine(routine))
    return GameSuccessResponse(ok=True)


@router.post("/admin/routines/delete", dependencies=[Depends(require_frontend), Depends(admin_user)])
async def admin_routine_delete(data: RoutineDelete) -> GameSuccessResponse:
    await run(game_interactor().delete_routine(str(data.id)))
    return GameSuccessResponse(ok=True)
