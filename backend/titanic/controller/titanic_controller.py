from fastapi import APIRouter

from ..model.titanic_model import TitanicSummary
from ..service.titanic_service import TitanicService

router = APIRouter()


@router.get("/titanic", response_model=TitanicSummary)
def get_titanic() -> TitanicSummary:
    summary = TitanicService.summarize_data()
    return TitanicSummary(
        steps=["데이터 탐색", "전처리", "모델 학습", "생존 예측"],
        **summary,
    )
