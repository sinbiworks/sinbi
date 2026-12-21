from fastapi import APIRouter

from ..schema.titanic_schema import (
    TitanicDerivedFeature,
    TitanicFeature,
    TitanicModelScores,
    TitanicPassenger,
    TitanicPrediction,
    TitanicSummary,
)
from ......app.dtos.titanic_dto import TitanicPassengerDto
from ......app.use_cases.extract_interactor import ExtractInteractor
from ......app.use_cases.predict_interactor import PredictInteractor
from ......app.use_cases.titanic_interactor import TitanicInteractor

router = APIRouter()


@router.get("/titanic")
def get_titanic() -> TitanicSummary:
    return TitanicSummary(**ExtractInteractor().summarize_data())

@router.get("/titanic/model-scores")
def get_model_scores() -> TitanicModelScores:
    return TitanicModelScores(**TitanicInteractor.model_scores())

@router.get("/titanic/features")
def get_features() -> list[TitanicFeature]:
    return [TitanicFeature(**feature) for feature in ExtractInteractor().summarize_features()]

@router.get("/titanic/derived-features")
def get_derived_features() -> list[TitanicDerivedFeature]:
    return [TitanicDerivedFeature(**feature) for feature in ExtractInteractor().summarize_derived_features()]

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
    return TitanicPrediction(**PredictInteractor().predict_survival(passenger))