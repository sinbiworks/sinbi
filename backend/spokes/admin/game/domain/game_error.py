from typing import Literal

GameErrorCode = Literal["not_found", "unprocessable", "bad_gateway", "unavailable"]


class GameError(Exception):
    """게임 관리자 업무 실패. 라우터가 code를 HTTP 상태코드로 바꾼다."""

    def __init__(self, code: GameErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
