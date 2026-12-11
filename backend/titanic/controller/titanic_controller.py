from fastapi import APIRouter

from ..model.titanic_model import TitanicSummary
from ..service.titanic_service import TitanicService

router = APIRouter()


@router.get("/titanic")
def get_titanic() -> TitanicSummary:
    return TitanicSummary(**TitanicService.summarize_data())

@router.get("/titanic/train")
def get_train_passengers():
    return None

@router.get("/titanic/test")
def get_test_passengers():
    return None

@router.get("/titanic/survivors")
def get_survivors():
    return None