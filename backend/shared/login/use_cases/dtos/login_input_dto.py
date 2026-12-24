from dataclasses import dataclass


@dataclass(frozen=True)
class LoginInputDto:
    """구글 콜백으로 받은 값과, 로그인 시작 때 쿠키에 넣어 둔 state."""

    code: str | None
    state: str | None
    error: str | None
    cookie_state: str | None
