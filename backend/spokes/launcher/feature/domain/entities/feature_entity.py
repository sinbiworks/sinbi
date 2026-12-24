from dataclasses import dataclass

from ..vos.feature_preview_vo import FeaturePreviewVo


@dataclass(frozen=True)
class FeatureEntity:
    """저장한 피처 파일 한 개와 그 미리보기."""

    filename: str
    size: int
    preview: FeaturePreviewVo | None
    preview_error: str | None
