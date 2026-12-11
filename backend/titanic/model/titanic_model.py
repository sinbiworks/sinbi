from typing import Literal

from pydantic import BaseModel, Field


class TitanicModel():
    pass


class TitanicModelAccuracy(BaseModel):
    name: str
    accuracy: int


class TitanicSummary(BaseModel):
    steps: list[str]
    train_count: int
    test_count: int
    survivor_count: int
    survival_rate: float
    model_accuracies: list[TitanicModelAccuracy]


class TitanicPassenger(BaseModel):
    sex: Literal["female", "male"]
    age: float = Field(ge=0, le=120, strict=True)
    passenger_class: int = Field(ge=1, le=3, strict=True)


class TitanicPrediction(BaseModel):
    survives: bool
