from fastapi import APIRouter

from ..model.auth_model import AuthCreateRequest, AuthCreateResponse, AuthSummary
from ..service.auth_service import AuthService

router = APIRouter(prefix="/auth")


@router.get("")
def get_auth() -> AuthSummary:
    return AuthSummary(**AuthService.summarize())


@router.post("")
def create_auth(data: AuthCreateRequest) -> AuthCreateResponse:
    return AuthCreateResponse(**AuthService.create(data))
