from pydantic import BaseModel


class TitanicModel():
    pass


class TitanicSummary(BaseModel):
    steps: list[str]
    train_count: int
    test_count: int
    survivor_count: int
    survival_rate: float
