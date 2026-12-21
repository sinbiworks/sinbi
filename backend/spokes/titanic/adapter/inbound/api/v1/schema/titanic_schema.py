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
    
class TitanicPrediction(BaseModel):
    survives: bool
    
class TitanicPassenger(BaseModel):
    sex: Literal["female", "male"]
    age: float = Field(ge=0, le=120, strict=True)
    passenger_class: int = Field(ge=1, le=3, strict=True)