from fastapi import APIRouter, HTTPException

from ..schema.cctv_schema import (
    CctvCreateRequest,
    CctvCreateResponse,
    CctvSummary,
    CrimeMap,
)
from ......use_cases.interactors.cctv_interactor import CctvInteractor
from ......use_cases.interactors.folium_interactor import FoliumInteractor

router = APIRouter(prefix="/cctv")


@router.get("")
def get_cctv() -> CctvSummary:
    return CctvSummary(**CctvInteractor.summarize())


@router.get("/map")
def get_crime_map() -> CrimeMap:
    try:
        return CrimeMap(**FoliumInteractor.build_crime_map())
    except (OSError, ValueError, KeyError) as error:
        raise HTTPException(500, "지도 데이터를 만들 수 없습니다.") from error


@router.post("")
def create_cctv(data: CctvCreateRequest) -> CctvCreateResponse:
    try:
        return CctvCreateResponse(**CctvInteractor.create(data.name))
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
