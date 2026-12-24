from typing import Literal

FeatureErrorCode = Literal["unprocessable", "too_large", "failed"]


class FeatureError(Exception):
    """피처 파일 업로드 실패. 라우터가 code를 HTTP 상태코드로 바꾼다."""

    def __init__(self, code: FeatureErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
