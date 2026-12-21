from fastapi import APIRouter, HTTPException

from ...domain.model.cctv_model import AllocationOptimizationResponse, AllocationSettingsRequest
from ...app.service.seoul_service import SeoulService

router = APIRouter(prefix="/seoul")


@router.post("/allocation")
def optimize_allocation(data: AllocationSettingsRequest) -> AllocationOptimizationResponse:
    try:
        return AllocationOptimizationResponse(**SeoulService.optimize_arrest_rate(data))
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    except (OSError, KeyError) as error:
        raise HTTPException(500, "배분안을 계산할 수 없습니다.") from error
