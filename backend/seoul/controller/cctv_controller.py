from fastapi import APIRouter

from ..model.cctv_model import CctvCreateRequest, CctvCreateResponse, CctvSummary
from ..service.cctv_service import CctvService

router = APIRouter(prefix="/cctv")


@router.get("")
def get_cctv() -> CctvSummary:
    return CctvSummary(**CctvService.summarize())


@router.post("")
def create_cctv(data: CctvCreateRequest) -> CctvCreateResponse:
    return CctvCreateResponse(**CctvService.create(data))
