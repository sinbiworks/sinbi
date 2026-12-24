import os

import httpx

from ....domain.mail_error import MailError
from ....use_cases.ports.account_port import AccountPort

AUTH_SERVER_DOWN = "인증 서버에 연결할 수 없습니다."


class SupabaseAccountRepository(AccountPort):
    """Supabase Auth 관리자 API로 이메일 로그인 계정을 만들거나 비밀번호를 바꾼다."""

    def __init__(self):
        pass

    @staticmethod
    async def find_user_id(client: httpx.AsyncClient, base: str, headers: dict[str, str], email: str) -> str | None:
        """Supabase Auth 사용자 목록에서 이메일이 같은 사용자의 id를 찾는다."""
        for page in range(1, 51):
            result = await client.get(f"{base}/auth/v1/admin/users", headers=headers, params={"page": page, "per_page": 200})
            if not result.is_success:
                raise MailError("bad_gateway", "인증 사용자 목록을 읽지 못했습니다.")
            users = result.json().get("users", [])
            for user in users:
                if str(user.get("email", "")).lower() == email:
                    return str(user["id"])
            if len(users) < 200:
                return None
        return None

    async def set_password(self, email: str, password: str) -> None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SECRET_KEY")
        if not url or not key:
            raise MailError("unavailable", "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
        base, headers = url.rstrip("/"), {"apikey": key}
        email = email.strip().lower()
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                created = await client.post(
                    f"{base}/auth/v1/admin/users", headers=headers,
                    json={"email": email, "password": password, "email_confirm": True},
                )
                if created.is_success:
                    return
                is_json = created.headers.get("content-type", "").startswith("application/json")
                if (created.json().get("error_code") if is_json else None) != "email_exists":
                    raise MailError("bad_gateway", "로그인 계정을 만들지 못했습니다.")
                user_id = await self.find_user_id(client, base, headers, email)
                if user_id is None:
                    raise MailError("bad_gateway", "기존 로그인 계정을 찾지 못했습니다.")
                updated = await client.put(f"{base}/auth/v1/admin/users/{user_id}", headers=headers, json={"password": password})
                if not updated.is_success:
                    raise MailError("bad_gateway", "기존 계정의 비밀번호를 바꾸지 못했습니다.")
        except (httpx.RequestError, ValueError) as error:
            raise MailError("bad_gateway", AUTH_SERVER_DOWN) from error
