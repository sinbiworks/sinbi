from abc import ABC, abstractmethod

from ...dtos.titanic_dto import TitanicPassengerDto


class PredictUseCase(ABC):
    @abstractmethod
    def predict_survival(self, passenger: TitanicPassengerDto) -> dict[str, bool]:
        ...
