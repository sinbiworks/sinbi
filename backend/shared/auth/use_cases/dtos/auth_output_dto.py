from dataclasses import dataclass

from ...domain.entities.auth_entity import AuthEntity


@dataclass(frozen=True)
class AuthOutputDto:
    """로그인 결과: 쿠키에 넣을 토큰과 만료 시간, 로그인한 사람."""

    access_token: str
    expires_in: int
    user: AuthEntity
