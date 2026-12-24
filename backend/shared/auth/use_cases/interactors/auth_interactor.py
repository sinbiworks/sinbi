from datetime import datetime

from ...domain.auth_error import AuthError
from ...domain.entities.auth_entity import AuthEntity
from ..dtos.auth_input_dto import AuthInputDto, PasswordChangeInputDto
from ..dtos.auth_output_dto import AuthOutputDto
from ..ports.auth_input_port import AuthInputPort
from ..ports.auth_repository_port import AuthRepositoryPort
from ..ports.presence_port import PresencePort


class AuthInteractor(AuthInputPort):
    """이메일 로그인(Supabase)과 구글 로그인 세션을 하나의 로그인 사용자로 다룬다."""

    def __init__(self, repository: AuthRepositoryPort, presence: PresencePort):
        self.repository = repository
        self.presence = presence

    async def get_current_user(self, access_token: str | None, google_email: str | None = None) -> AuthEntity:
        """이메일 로그인(Supabase 토큰)을 먼저 보고, 없으면 구글 로그인 세션의 이메일을 쓴다."""
        if not access_token:
            if google_email:
                return AuthEntity.of(google_email, self.repository.admin_emails())
            raise AuthError("unauthorized", "로그인해 주세요.")
        email = await self.repository.fetch_user_email(access_token)
        return AuthEntity.of(email, self.repository.admin_emails())

    def require_admin(self, user: AuthEntity) -> AuthEntity:
        if not user.is_admin:
            raise AuthError("forbidden", "관리자 권한이 없습니다.")
        return user

    async def get_session_status(self, access_token: str | None, google_email: str | None) -> AuthEntity | None:
        if not access_token and not google_email:
            return None
        user = await self.get_current_user(access_token, google_email)
        await self.presence.mark_presence(user.email, True)
        return user

    async def sign_in(self, data: AuthInputDto) -> AuthOutputDto:
        # 프론트에서 넘어온 이메일과 진입 시간을 남기는 로그
        print(f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {data.email}")
        access_token, expires_in, email = await self.repository.sign_in(data.email, data.password)
        user = AuthEntity.of(email, self.repository.admin_emails())
        await self.presence.mark_presence(user.email, True)
        return AuthOutputDto(access_token=access_token, expires_in=expires_in, user=user)

    async def sign_out_user(self, access_token: str | None, google_email: str | None) -> None:
        """로그아웃하면서 그 사람의 에이전트를 오프라인으로 바꾼다. 이미 끝난 세션이면 접속 표시는 건너뛴다."""
        try:
            user: AuthEntity | None = await self.get_current_user(access_token, google_email)
        except AuthError:
            user = None
        if user is not None:
            await self.presence.mark_presence(user.email, False)
        if access_token:
            await self.repository.sign_out(access_token)

    async def change_password(self, access_token: str | None, data: PasswordChangeInputDto) -> None:
        """이메일로 로그인한 사람이 현재 비밀번호를 확인한 뒤 새 비밀번호로 바꾼다."""
        if not access_token:
            raise AuthError("invalid", "이메일·비밀번호로 로그인한 계정만 비밀번호를 바꿀 수 있습니다.")
        if data.current_password == data.new_password:
            raise AuthError("invalid", "새 비밀번호가 현재 비밀번호와 같습니다.")
        user = await self.get_current_user(access_token)
        if not await self.repository.verify_password(user.email, data.current_password):
            raise AuthError("invalid", "현재 비밀번호가 맞지 않습니다.")
        await self.repository.update_password(access_token, data.new_password)
