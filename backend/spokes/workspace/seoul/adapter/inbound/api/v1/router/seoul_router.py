from fastapi import APIRouter, HTTPException

from ..schema.cctv_schema import AllocationOptimizationResponse, AllocationSettingsRequest
from ......use_cases.dtos.seoul_input_dto import AllocationSettingsDto
from ......use_cases.interactors.seoul_interactor import SeoulInteractor

router = APIRouter(prefix="/seoul")


@router.post("/allocation")
def optimize_allocation(data: AllocationSettingsRequest) -> AllocationOptimizationResponse:
    try:
        settings = AllocationSettingsDto(**data.model_dump())
        return AllocationOptimizationResponse(**SeoulInteractor.optimize_arrest_rate(settings))
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    except (OSError, KeyError) as error:
        raise HTTPException(500, "배분안을 계산할 수 없습니다.") from error
