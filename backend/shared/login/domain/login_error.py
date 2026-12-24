from typing import Literal

LoginErrorCode = Literal["invalid", "unauthorized", "misconfigured"]


class LoginError(Exception):
    """구글 로그인 실패. 라우터가 code를 HTTP 상태코드로 바꾼다."""

    def __init__(self, code: LoginErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
