import os

import httpx
from pydantic import ValidationError

from ....domain.auth_error import AuthError
from ....use_cases.ports.auth_repository_port import AuthRepositoryPort
from ..orm.auth_orm import AuthOrm, AuthSessionOrm


class SupabaseAuthRepository(AuthRepositoryPort):
    """Supabase Auth REST(/auth/v1)를 publishable 키로 부른다."""

    def __init__(self):
        pass

    async def request(
        self, method: str, path: str, *, token: str | None = None, body: dict[str, str] | None = None,
    ) -> httpx.Response:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
        if not url or not key:
            raise AuthError("unavailable", "백엔드의 Supabase 환경 변수를 확인하세요.")
        headers = {"apikey": key}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                result = await client.request(method, f"{url.rstrip('/')}/auth/v1/{path}", headers=headers, json=body)
        except httpx.RequestError as error:
            raise AuthError("bad_gateway", "인증 서버에 연결할 수 없습니다.") from error
        if result.status_code == 429:
            raise AuthError("rate_limited", "잠시 후 다시 시도해 주세요.")
        if result.status_code >= 500:
            raise AuthError("bad_gateway", "인증 서버 오류입니다.")
        return result

    async def fetch_user_email(self, access_token: str) -> str:
        result = await self.request("GET", "user", token=access_token)
        if not result.is_success:
            raise AuthError("unauthorized", "다시 로그인해 주세요.")
        try:
            return AuthOrm.model_validate_json(result.content).email
        except ValidationError as error:
            raise AuthError("bad_gateway", "인증 서버의 사용자 응답이 올바르지 않습니다.") from error

    async def sign_in(self, email: str, password: str) -> tuple[str, int, str]:
        result = await self.request("POST", "token?grant_type=password", body={"email": email, "password": password})
        if not result.is_success:
            raise AuthError("unauthorized", "이메일 또는 비밀번호를 확인하세요.")
        try:
            session = AuthSessionOrm.model_validate_json(result.content)
        except ValidationError as error:
            raise AuthError("bad_gateway", "인증 서버의 로그인 응답이 올바르지 않습니다.") from error
        return session.access_token, session.expires_in, session.user.email

    async def verify_password(self, email: str, password: str) -> bool:
        result = await self.request("POST", "token?grant_type=password", body={"email": email, "password": password})
        return result.is_success

    async def update_password(self, access_token: str, new_password: str) -> None:
        result = await self.request("PUT", "user", token=access_token, body={"password": new_password})
        if result.status_code == 422:
            raise AuthError("invalid", "사용할 수 없는 비밀번호입니다. 더 길고 복잡하게 정해 주세요.")
        if not result.is_success:
            raise AuthError("bad_gateway", "비밀번호를 바꾸지 못했습니다.")

    async def sign_out(self, access_token: str) -> None:
        result = await self.request("POST", "logout?scope=local", token=access_token)
        if result.status_code == 401:
            raise AuthError("unauthorized", "다시 로그인해 주세요.")
        if result.status_code == 403:
            raise AuthError("forbidden", "다시 로그인해 주세요.")
        if not result.is_success:
            raise AuthError("bad_gateway", "로그아웃에 실패했습니다. 다시 시도하세요.")

    def admin_emails(self) -> set[str]:
        """ADMIN_EMAILS(쉼표 구분)에 적힌 이메일만 관리자다. 값이 없으면 관리자도 없다."""
        return {email.strip().lower() for email in os.getenv("ADMIN_EMAILS", "").split(",") if email.strip()}
