from abc import ABC, abstractmethod

from ..dtos.feature_input_dto import FeatureInputDto
from ..dtos.feature_output_dto import FeatureOutputDto


class FeatureInputPort(ABC):
    @abstractmethod
    def save_data_files(self, files: list[FeatureInputDto]) -> FeatureOutputDto: ...
