from collections.abc import Callable
from typing import TypeVar

from fastapi import APIRouter, HTTPException

from ..schema.titanic_schema import (
    TitanicDerivedFeature,
    TitanicFeature,
    TitanicModelScores,
    TitanicPassenger,
    TitanicPrediction,
    TitanicPreprocessRequest,
    TitanicPreprocessResult,
    TitanicSummary,
)
from ......domain.titanic_error import TitanicError
from ......use_cases.dtos.titanic_input_dto import TitanicPassengerDto
from ......use_cases.interactors.extract_interactor import ExtractInteractor
from ......use_cases.interactors.predict_interactor import PredictInteractor
from ......use_cases.interactors.preprocess_interactor import PreprocessInteractor
from ......use_cases.interactors.titanic_interactor import TitanicInteractor

router = APIRouter()

ERROR_STATUS = {"failed": 500, "unprocessable": 422}
Result = TypeVar("Result")


def run(call: Callable[[], Result]) -> Result:
    """분석 실패(TitanicError)를 HTTP 에러로 바꾼다."""
    try:
        return call()
    except TitanicError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error


@router.get("/titanic")
def get_titanic() -> TitanicSummary:
    return TitanicSummary(**run(ExtractInteractor().summarize_data))

@router.get("/titanic/model-scores")
def get_model_scores() -> TitanicModelScores:
    return TitanicModelScores(**run(TitanicInteractor.model_scores))

@router.get("/titanic/features")
def get_features() -> list[TitanicFeature]:
    return [TitanicFeature(**feature) for feature in run(ExtractInteractor().summarize_features)]

@router.get("/titanic/derived-features")
def get_derived_features() -> list[TitanicDerivedFeature]:
    return [TitanicDerivedFeature(**feature) for feature in ExtractInteractor().summarize_derived_features()]

@router.post("/titanic/preprocess")
def preprocess(data: TitanicPreprocessRequest) -> TitanicPreprocessResult:
    selections = [(feature.name, feature.handling) for feature in data.features]
    return TitanicPreprocessResult(**run(lambda: PreprocessInteractor().preprocess(selections)))

@router.get("/titanic/train")
def get_train_passengers():
    return None

@router.get("/titanic/test")
def get_test_passengers():
    return None

@router.get("/titanic/survivors")
def get_survivors():
    return None

@router.post("/titanic/predict")
def predict(data: TitanicPassenger) -> TitanicPrediction:
    passenger = TitanicPassengerDto(**data.model_dump())
    return TitanicPrediction(**run(lambda: PredictInteractor().predict_survival(passenger)))