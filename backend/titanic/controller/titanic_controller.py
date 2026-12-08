from fastapi import APIRouter

from ..model.titanic_model import TitanicSummary

router = APIRouter()


@router.get("/titanic", response_model=TitanicSummary)
def get_titanic() -> TitanicSummary:
    return TitanicSummary(
        steps=["데이터 탐색", "전처리", "모델 학습", "생존 예측"],
        train_count=0,
        test_count=0,
        survivor_count=0,
        survival_rate=0,
    )
