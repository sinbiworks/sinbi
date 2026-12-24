from dataclasses import dataclass


@dataclass(frozen=True)
class AuthInputDto:
    """이메일 로그인 정보."""

    email: str
    password: str


@dataclass(frozen=True)
class PasswordChangeInputDto:
    current_password: str
    new_password: str
