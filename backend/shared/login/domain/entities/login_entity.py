from dataclasses import dataclass


@dataclass(frozen=True)
class LoginEntity:
    """구글 로그인으로 확인한 사용자."""

    email: str
    name: str = ""
    picture: str = ""
