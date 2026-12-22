from ..dtos.titanic_input_dto import TitanicPassengerDto
from ..ports.titanic_input_port import PredictUseCase


class PredictInteractor(PredictUseCase):
    def __init__(self):
        pass

    def predict_survival(self, passenger: TitanicPassengerDto) -> dict[str, bool]:
        """여성, 18세 미만, 1등석 중 두 가지 이상에 해당하면 생존으로 판정한다."""
        factors = (
            passenger.sex == "female",
            passenger.age < 18,
            passenger.passenger_class == 1,
        )
        return {"survives": sum(factors) >= 2}
