from dataclasses import dataclass


@dataclass(frozen=True)
class AuthEntity:
    """로그인한 사람. 관리자 명단에 있는 이메일이면 관리자다."""

    email: str
    is_admin: bool

    @staticmethod
    def of(email: str, admin_emails: set[str]) -> "AuthEntity":
        return AuthEntity(email=email, is_admin=email.strip().lower() in admin_emails)
