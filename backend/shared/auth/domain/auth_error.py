from typing import Literal

AuthErrorCode = Literal["invalid", "unauthorized", "forbidden", "rate_limited", "bad_gateway", "unavailable"]


class AuthError(Exception):
    """인증 실패. 라우터가 code를 HTTP 상태코드로 바꾼다."""

    def __init__(self, code: AuthErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
