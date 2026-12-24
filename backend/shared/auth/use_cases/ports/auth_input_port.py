from abc import ABC, abstractmethod

from ...domain.entities.auth_entity import AuthEntity
from ..dtos.auth_input_dto import AuthInputDto, PasswordChangeInputDto
from ..dtos.auth_output_dto import AuthOutputDto


class AuthInputPort(ABC):
    @abstractmethod
    async def get_current_user(self, access_token: str | None, google_email: str | None = None) -> AuthEntity: ...

    @abstractmethod
    def require_admin(self, user: AuthEntity) -> AuthEntity: ...

    @abstractmethod
    async def get_session_status(self, access_token: str | None, google_email: str | None) -> AuthEntity | None: ...

    @abstractmethod
    async def sign_in(self, data: AuthInputDto) -> AuthOutputDto: ...

    @abstractmethod
    async def sign_out_user(self, access_token: str | None, google_email: str | None) -> None: ...

    @abstractmethod
    async def change_password(self, access_token: str | None, data: PasswordChangeInputDto) -> None: ...
