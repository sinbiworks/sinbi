
from ..model.processing_model import TitanicPassenger


class PredictService:
    def __init__(self):
        pass

    @staticmethod
    def predict_survival(passenger: TitanicPassenger) -> dict[str, bool]:
        """여성, 18세 미만, 1등석 중 두 가지 이상에 해당하면 생존으로 판정한다."""
        factors = (
            passenger.sex == "female",
            passenger.age < 18,
            passenger.passenger_class == 1,
        )
        return {"survives": sum(factors) >= 2}
