from dataclasses import dataclass


@dataclass(frozen=True)
class FeatureInputDto:
    """업로드한 파일 한 개. content는 base64 문자열이다."""

    filename: str
    content: str
