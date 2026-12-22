from typing import Literal

from pydantic import BaseModel, Field


class TitanicSchema:
    def __init__(self):
        pass

class TitanicModelAccuracy(BaseModel):
    name: str
    accuracy: int

class TitanicModelScore(BaseModel):
    rank: int
    name: str
    accuracy: float

class TitanicSummary(BaseModel):
    steps: list[str]
    train_count: int
    test_count: int
    survivor_count: int
    survival_rate: float
    model_accuracies: list[TitanicModelAccuracy]
    
class TitanicModelScores(BaseModel):
    model_scores: list[TitanicModelScore]
    baseline_accuracy: float
    
class TitanicFeature(BaseModel):
    name: str
    label: str
    data_type: Literal["integer", "float", "string"]
    scale: Literal["nominal", "ordinal", "interval", "ratio"]
    missing_count: int
    outlier_count: int | None
    
class TitanicDerivedFeature(BaseModel):
    name: str
    label: str
    data_type: Literal["integer", "float", "string"]
    scale: Literal["nominal", "ordinal", "interval", "ratio"]
    method: str | None
    
TitanicFeatureName = Literal[
    "PassengerId", "Pclass", "Name", "Gender", "Age", "SibSp", "Parch", "Ticket", "Fare", "Cabin", "Embarked",
]
TitanicHandling = Literal[
    "keep", "fill_mean", "fill_median", "fill_mode", "drop_missing_rows", "remove_outliers", "clip_outliers",
    "binning", "standardize", "label_encode", "one_hot_encode", "extract",
]

class TitanicFeatureHandling(BaseModel):
    name: TitanicFeatureName
    handling: TitanicHandling

class TitanicPreprocessRequest(BaseModel):
    features: list[TitanicFeatureHandling] = Field(min_length=1, max_length=11)

class TitanicExcludedFeature(BaseModel):
    name: str
    label: str

class TitanicPreprocessFeatureResult(BaseModel):
    name: str
    label: str
    handling: TitanicHandling
    missing_before: int
    missing_after: int
    outlier_before: int | None
    outlier_after: int | None
    result_columns: list[str]

class TitanicPreprocessPreview(BaseModel):
    column_total: int
    columns: list[str]
    rows: list[list[str]]

class TitanicPreprocessResult(BaseModel):
    row_count_before: int
    row_count_after: int
    column_count: int
    missing_count_after: int
    excluded_features: list[TitanicExcludedFeature]
    feature_results: list[TitanicPreprocessFeatureResult]
    preview: TitanicPreprocessPreview

class TitanicPrediction(BaseModel):
    survives: bool
    
class TitanicPassenger(BaseModel):
    sex: Literal["female", "male"]
    age: float = Field(ge=0, le=120, strict=True)
    passenger_class: int = Field(ge=1, le=3, strict=True)