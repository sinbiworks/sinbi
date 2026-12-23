import os
import secrets
import time
from urllib.parse import urlencode, urlparse

import httpx
import jwt
from fastapi import HTTPException

from ..model.login_model import GoogleUser

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
JWT_ALGORITHM = "HS256"
SESSION_SECONDS = 60 * 60 * 24  # 1일
STATE_SECONDS = 60 * 10  # 10분


def _env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise HTTPException(500, f"{name} 환경변수가 없습니다.")
    return value


class LoginService:
    STATE_COOKIE = "google_oauth_state"
    SESSION_COOKIE = "naebiseo_google_session"

    @staticmethod
    def build_login_url() -> tuple[str, str]:
        """구글 로그인 화면 주소와, 콜백에서 위조 요청을 막기 위한 state 값을 만든다."""
        state = secrets.token_urlsafe(32)
        params = {
            "client_id": _env("GOOGLE_CLIENT_ID"),
            "redirect_uri": _env("GOOGLE_REDIRECT_URI"),
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "prompt": "select_account",
        }
        return f"{GOOGLE_AUTH_URL}?{urlencode(params)}", state

    @staticmethod
    def login_url_on_callback_host(request_host: str | None) -> str | None:
        """로그인을 콜백과 다른 호스트(예: 127.0.0.1과 localhost)에서 시작하면 state 쿠키가 콜백에 전달되지 않는다.
        이때는 콜백 호스트의 로그인 주소를 돌려줘서 그곳에서 다시 시작하게 한다. 같은 호스트면 None."""
        callback = urlparse(_env("GOOGLE_REDIRECT_URI"))
        if not request_host or urlparse(f"//{request_host}").hostname == callback.hostname:
            return None
        return f"{callback.scheme}://{callback.netloc}/auth/google/login"

    @staticmethod
    async def fetch_google_user(code: str) -> GoogleUser:
        """콜백으로 받은 code를 토큰으로 바꾸고, 그 토큰으로 구글 사용자 정보를 가져온다."""
        async with httpx.AsyncClient(timeout=10) as client:
            token_response = await client.post(GOOGLE_TOKEN_URL, data={
                "code": code,
                "client_id": _env("GOOGLE_CLIENT_ID"),
                "client_secret": _env("GOOGLE_CLIENT_SECRET"),
                "redirect_uri": _env("GOOGLE_REDIRECT_URI"),
                "grant_type": "authorization_code",
            })
            if token_response.status_code != 200:
                raise HTTPException(401, "구글 토큰 교환에 실패했습니다.")
            access_token = token_response.json().get("access_token")
            if not access_token:
                raise HTTPException(401, "구글 토큰 응답에 access_token이 없습니다.")

            user_response = await client.get(
                GOOGLE_USERINFO_URL, headers={"Authorization": f"Bearer {access_token}"},
            )
            if user_response.status_code != 200:
                raise HTTPException(401, "구글 사용자 정보를 가져오지 못했습니다.")

        info = user_response.json()
        if not info.get("email") or not info.get("email_verified"):
            raise HTTPException(401, "이메일이 확인된 구글 계정만 로그인할 수 있습니다.")
        return GoogleUser(email=info["email"], name=info.get("name", ""), picture=info.get("picture", ""))

    @staticmethod
    def create_session_token(user: GoogleUser) -> str:
        now = int(time.time())
        payload = {"sub": user.email, "name": user.name, "picture": user.picture, "iat": now, "exp": now + SESSION_SECONDS}
        return jwt.encode(payload, _env("SESSION_SECRET"), algorithm=JWT_ALGORITHM)

    @staticmethod
    def read_session(token: str | None) -> GoogleUser:
        if not token:
            raise HTTPException(401, "로그인이 필요합니다.")
        try:
            payload = jwt.decode(token, _env("SESSION_SECRET"), algorithms=[JWT_ALGORITHM])
        except jwt.PyJWTError:
            raise HTTPException(401, "세션이 만료되었거나 올바르지 않습니다.")
        return GoogleUser(email=payload["sub"], name=payload.get("name", ""), picture=payload.get("picture", ""))

    @staticmethod
    def cookie_secure() -> bool:
        return os.getenv("COOKIE_SECURE", "false").strip().lower() == "true"

    @staticmethod
    def frontend_url() -> str:
        return _env("FRONTEND_URL")

    @staticmethod
    def after_login_url() -> str:
        """구글 로그인 뒤에는 로그인 화면으로 보내 이메일 로그인과 같은 규칙(관리실·라운지·메인)으로 이동시킨다."""
        return f"{LoginService.frontend_url().rstrip('/')}/login"
