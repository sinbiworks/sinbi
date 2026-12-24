from dataclasses import dataclass

from ...domain.entities.feature_entity import FeatureEntity


@dataclass(frozen=True)
class FeatureOutputDto:
    saved_files: list[FeatureEntity]
