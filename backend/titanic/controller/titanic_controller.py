from fastapi import APIRouter

from ..model.processing_model import TitanicDerivedFeature, TitanicFeature, TitanicSummary
from ..service.extract_service import ExtractService

router = APIRouter()


@router.get("/titanic")
def get_titanic() -> TitanicSummary:
    return TitanicSummary(**ExtractService.summarize_data())

@router.get("/titanic/features")
def get_features() -> list[TitanicFeature]:
    return [TitanicFeature(**feature) for feature in ExtractService.summarize_features()]

@router.get("/titanic/derived-features")
def get_derived_features() -> list[TitanicDerivedFeature]:
    return [TitanicDerivedFeature(**feature) for feature in ExtractService.summarize_derived_features()]

@router.get("/titanic/train")
def get_train_passengers():
    return None

@router.get("/titanic/test")
def get_test_passengers():
    return None

@router.get("/titanic/survivors")
def get_survivors():
    return None