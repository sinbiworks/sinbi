from typing import Literal

TitanicErrorCode = Literal["failed", "unprocessable"]


class TitanicError(Exception):
    """타이타닉 분석 실패. 라우터가 code를 HTTP 상태코드로 바꾼다(failed 500, unprocessable 422)."""

    def __init__(self, code: TitanicErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
