import os
import secrets
import time
from urllib.parse import urlencode, urlparse

import httpx
import jwt

from ....domain.constants.login_constants import LoginConstants
from ....domain.entities.login_entity import LoginEntity
from ....domain.login_error import LoginError
from ....use_cases.ports.login_repository_port import LoginRepositoryPort

JWT_ALGORITHM = "HS256"


class GoogleLoginRepository(LoginRepositoryPort):
    """구글 OAuth(토큰 교환·사용자 정보)와 세션 JWT, 로그인 환경 변수를 다룬다."""

    def __init__(self):
        pass

    @staticmethod
    def env(name: str) -> str:
        value = os.getenv(name)
        if not value:
            raise LoginError("misconfigured", f"{name} 환경변수가 없습니다.")
        return value

    def new_state(self) -> str:
        return secrets.token_urlsafe(32)

    def authorize_url(self, state: str) -> str:
        params = {
            "client_id": self.env("GOOGLE_CLIENT_ID"),
            "redirect_uri": self.env("GOOGLE_REDIRECT_URI"),
            "response_type": "code",
            "scope": LoginConstants.SCOPE,
            "state": state,
            "prompt": "select_account",
        }
        return f"{LoginConstants.GOOGLE_AUTH_URL}?{urlencode(params)}"

    def callback_host_login_url(self, request_host: str | None) -> str | None:
        callback = urlparse(self.env("GOOGLE_REDIRECT_URI"))
        if not request_host or urlparse(f"//{request_host}").hostname == callback.hostname:
            return None
        return f"{callback.scheme}://{callback.netloc}/auth/google/login"

    async def fetch_user(self, code: str) -> LoginEntity:
        """콜백으로 받은 code를 토큰으로 바꾸고, 그 토큰으로 구글 사용자 정보를 가져온다."""
        async with httpx.AsyncClient(timeout=10) as client:
            token_response = await client.post(LoginConstants.GOOGLE_TOKEN_URL, data={
                "code": code,
                "client_id": self.env("GOOGLE_CLIENT_ID"),
                "client_secret": self.env("GOOGLE_CLIENT_SECRET"),
                "redirect_uri": self.env("GOOGLE_REDIRECT_URI"),
                "grant_type": "authorization_code",
            })
            if token_response.status_code != 200:
                raise LoginError("unauthorized", "구글 토큰 교환에 실패했습니다.")
            access_token = token_response.json().get("access_token")
            if not access_token:
                raise LoginError("unauthorized", "구글 토큰 응답에 access_token이 없습니다.")

            user_response = await client.get(
                LoginConstants.GOOGLE_USERINFO_URL, headers={"Authorization": f"Bearer {access_token}"},
            )
            if user_response.status_code != 200:
                raise LoginError("unauthorized", "구글 사용자 정보를 가져오지 못했습니다.")

        info = user_response.json()
        if not info.get("email") or not info.get("email_verified"):
            raise LoginError("unauthorized", "이메일이 확인된 구글 계정만 로그인할 수 있습니다.")
        return LoginEntity(email=info["email"], name=info.get("name", ""), picture=info.get("picture", ""))

    def encode_session(self, user: LoginEntity) -> str:
        now = int(time.time())
        payload = {
            "sub": user.email, "name": user.name, "picture": user.picture,
            "iat": now, "exp": now + LoginConstants.SESSION_SECONDS,
        }
        return jwt.encode(payload, self.env("SESSION_SECRET"), algorithm=JWT_ALGORITHM)

    def decode_session(self, token: str) -> LoginEntity:
        try:
            payload = jwt.decode(token, self.env("SESSION_SECRET"), algorithms=[JWT_ALGORITHM])
        except jwt.PyJWTError:
            raise LoginError("unauthorized", "세션이 만료되었거나 올바르지 않습니다.")
        return LoginEntity(email=payload["sub"], name=payload.get("name", ""), picture=payload.get("picture", ""))

    def frontend_url(self) -> str:
        return self.env("FRONTEND_URL")
