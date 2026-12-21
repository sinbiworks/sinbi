from fastapi import APIRouter

from ..model.admin_model import AdminCreateRequest, AdminCreateResponse, AdminSummary
from ..service.admin_service import AdminService

router = APIRouter(prefix="/admin")


@router.get("")
def get_admin() -> AdminSummary:
    return AdminSummary(**AdminService.summarize())


@router.post("")
def create_admin(data: AdminCreateRequest) -> AdminCreateResponse:
    return AdminCreateResponse(**AdminService.create(data))
