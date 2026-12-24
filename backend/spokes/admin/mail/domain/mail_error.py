from typing import Literal

MailErrorCode = Literal[
    "invalid", "unauthorized", "too_large", "unprocessable", "rate_limited", "bad_gateway", "unavailable",
]


class MailError(Exception):
    """메일 업무 실패. 라우터가 code를 HTTP 상태코드로 바꾼다."""

    def __init__(self, code: MailErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
