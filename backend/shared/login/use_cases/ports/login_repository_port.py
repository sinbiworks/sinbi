from abc import ABC, abstractmethod

from ...domain.entities.login_entity import LoginEntity


class LoginRepositoryPort(ABC):
    """구글 OAuth·세션 토큰·로그인 설정. 실패하면 LoginError를 올린다."""

    @abstractmethod
    def new_state(self) -> str: ...

    @abstractmethod
    def authorize_url(self, state: str) -> str: ...

    @abstractmethod
    def callback_host_login_url(self, request_host: str | None) -> str | None:
        """요청 호스트가 콜백 호스트와 다르면 콜백 호스트의 로그인 주소를, 같으면 None을 돌려준다."""

    @abstractmethod
    async def fetch_user(self, code: str) -> LoginEntity: ...

    @abstractmethod
    def encode_session(self, user: LoginEntity) -> str: ...

    @abstractmethod
    def decode_session(self, token: str) -> LoginEntity: ...

    @abstractmethod
    def frontend_url(self) -> str: ...
