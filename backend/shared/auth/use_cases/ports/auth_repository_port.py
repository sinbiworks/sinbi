from abc import ABC, abstractmethod


class AuthRepositoryPort(ABC):
    """Supabase Auth. 실패하면 AuthError를 올린다."""

    @abstractmethod
    async def fetch_user_email(self, access_token: str) -> str: ...

    @abstractmethod
    async def sign_in(self, email: str, password: str) -> tuple[str, int, str]:
        """(access_token, expires_in, email)을 돌려준다."""

    @abstractmethod
    async def verify_password(self, email: str, password: str) -> bool: ...

    @abstractmethod
    async def update_password(self, access_token: str, new_password: str) -> None: ...

    @abstractmethod
    async def sign_out(self, access_token: str) -> None: ...

    @abstractmethod
    def admin_emails(self) -> set[str]: ...
