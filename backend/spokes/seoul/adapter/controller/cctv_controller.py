from fastapi import APIRouter, HTTPException

from ...domain.model.cctv_model import (
    CctvCreateRequest,
    CctvCreateResponse,
    CctvSummary,
    CrimeMap,
)
from ...app.service.cctv_service import CctvService
from ...app.service.folium_service import FoliumService

router = APIRouter(prefix="/cctv")


@router.get("")
def get_cctv() -> CctvSummary:
    return CctvSummary(**CctvService.summarize())


@router.get("/map")
def get_crime_map() -> CrimeMap:
    try:
        return CrimeMap(**FoliumService.build_crime_map())
    except (OSError, ValueError, KeyError) as error:
        raise HTTPException(500, "지도 데이터를 만들 수 없습니다.") from error


@router.post("")
def create_cctv(data: CctvCreateRequest) -> CctvCreateResponse:
    return CctvCreateResponse(**CctvService.create(data))
