from abc import ABC, abstractmethod

from ...domain.entities.login_entity import LoginEntity
from ..dtos.login_input_dto import LoginInputDto
from ..dtos.login_output_dto import LoginOutputDto, LoginStartOutputDto


class LoginInputPort(ABC):
    @abstractmethod
    def start_login(self, request_host: str | None) -> LoginStartOutputDto: ...

    @abstractmethod
    async def finish_login(self, data: LoginInputDto) -> LoginOutputDto: ...

    @abstractmethod
    def read_session(self, token: str | None) -> LoginEntity: ...
