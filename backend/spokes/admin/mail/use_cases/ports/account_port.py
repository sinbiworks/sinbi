from abc import ABC, abstractmethod


class AccountPort(ABC):
    """로그인 계정 관리. 실패하면 MailError를 올린다."""

    @abstractmethod
    async def set_password(self, email: str, password: str) -> None:
        """계정을 만들거나, 이미 있으면 비밀번호를 바꾼다."""
