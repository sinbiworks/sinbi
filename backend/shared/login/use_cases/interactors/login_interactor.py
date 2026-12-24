from ...domain.entities.login_entity import LoginEntity
from ...domain.login_error import LoginError
from ..dtos.login_input_dto import LoginInputDto
from ..dtos.login_output_dto import LoginOutputDto, LoginStartOutputDto
from ..ports.login_input_port import LoginInputPort
from ..ports.login_repository_port import LoginRepositoryPort


class LoginInteractor(LoginInputPort):
    """구글 로그인 흐름: 시작(state 발급) → 콜백(state 확인·사용자 확인·세션 발급) → 세션 읽기."""

    def __init__(self, repository: LoginRepositoryPort):
        self.repository = repository

    def start_login(self, request_host: str | None) -> LoginStartOutputDto:
        """콜백과 다른 호스트(예: 127.0.0.1과 localhost)에서 시작하면 state 쿠키가 콜백에 전달되지 않으므로
        콜백 호스트에서 다시 시작하게 한다."""
        callback_host_login = self.repository.callback_host_login_url(request_host)
        if callback_host_login:
            return LoginStartOutputDto(redirect_url=callback_host_login, state=None)
        state = self.repository.new_state()
        return LoginStartOutputDto(redirect_url=self.repository.authorize_url(state), state=state)

    async def finish_login(self, data: LoginInputDto) -> LoginOutputDto:
        """구글 로그인 뒤에는 로그인 화면으로 보내 이메일 로그인과 같은 규칙(관리실·라운지·메인)으로 이동시킨다."""
        if data.error:
            raise LoginError("invalid", f"구글 로그인이 취소되었거나 실패했습니다: {data.error}")
        if not data.code or not data.state or data.state != data.cookie_state:
            raise LoginError("invalid", "로그인 요청이 올바르지 않습니다. 다시 로그인해 주세요.")
        user = await self.repository.fetch_user(data.code)
        return LoginOutputDto(
            redirect_url=f"{self.repository.frontend_url().rstrip('/')}/login",
            session_token=self.repository.encode_session(user),
        )

    def read_session(self, token: str | None) -> LoginEntity:
        if not token:
            raise LoginError("unauthorized", "로그인이 필요합니다.")
        return self.repository.decode_session(token)
