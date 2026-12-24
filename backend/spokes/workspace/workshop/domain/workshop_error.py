from typing import Literal

WorkshopErrorCode = Literal["forbidden", "conflict", "unavailable", "bad_gateway"]


class WorkshopError(Exception):
    """작업장 업무 실패. 안쪽 레이어는 HTTP를 모르므로 라우터가 code를 HTTP 상태코드로 바꾼다."""

    def __init__(self, code: WorkshopErrorCode, message: str):
        super().__init__(message)
        self.code = code
        self.message = message
