from dataclasses import dataclass
from typing import Literal


class TitanicInputDto:
    def __init__(self):
        pass


@dataclass(frozen=True)
class TitanicPassengerDto:
    """생존 예측 use case에 넘기는 승객 정보. 라우터가 요청 schema에서 바꿔 넘긴다."""

    sex: Literal["female", "male"]
    age: float
    passenger_class: int
