import os

import httpx

from ....domain.entities.mail_entity import MailEntity
from ....domain.entities.student_entity import StudentEntity
from ....domain.mail_error import MailError
from ....use_cases.ports.mail_repository_port import MailRepositoryPort
from ..mappers.mail_mapper import MailMapper

FORMAT_ERRORS = (ValueError, KeyError, TypeError)
STUDENT_STORE_DOWN = "수강생 저장소에 연결할 수 없습니다."


class SupabaseMailRepository(MailRepositoryPort):
    """inbound_mails·students 테이블을 Supabase REST로 읽고 쓴다."""

    def __init__(self):
        pass

    @staticmethod
    def endpoint(table: str) -> tuple[str, dict[str, str]]:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SECRET_KEY")
        if not url or not key:
            raise MailError("unavailable", "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
        return f"{url.rstrip('/')}/rest/v1/{table}", {"apikey": key}

    async def request(
        self, method: str, table: str, *, down: str, failure: str,
        params: dict[str, str] | None = None, json: dict[str, str] | None = None, prefer: str | None = None,
    ) -> httpx.Response:
        endpoint, headers = self.endpoint(table)
        if prefer:
            headers = {**headers, "Prefer": prefer}
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                result = await client.request(method, endpoint, headers=headers, params=params, json=json)
        except httpx.RequestError as error:
            raise MailError("bad_gateway", down) from error
        if not result.is_success:
            raise MailError("bad_gateway", failure)
        return result

    async def save_inbound(self, subject: str, from_email: str) -> None:
        await self.request(
            "POST", "inbound_mails", down="메일 저장소에 연결할 수 없습니다.", failure="메일 저장소 요청에 실패했습니다.",
            prefer="return=minimal", json={"subject": subject, "from_email": from_email},
        )

    async def list_inbound(self, limit: int) -> list[MailEntity]:
        result = await self.request(
            "GET", "inbound_mails", down="메일 저장소에 연결할 수 없습니다.", failure="메일 저장소 요청에 실패했습니다.",
            prefer="return=minimal",
            params={"select": "id,subject,from_email,received_at", "order": "received_at.desc", "limit": str(limit)},
        )
        try:
            return [MailMapper.to_mail(row) for row in result.json()]
        except FORMAT_ERRORS as error:
            raise MailError("bad_gateway", "메일 목록 형식이 올바르지 않습니다.") from error

    async def list_students(self) -> list[StudentEntity]:
        """password_hash는 읽지 않는다."""
        result = await self.request(
            "GET", "students", down=STUDENT_STORE_DOWN, failure="수강생 목록 요청에 실패했습니다.",
            params={"select": "id,name,email,team,role,last_login_at", "order": "id.asc"},
        )
        try:
            return [MailMapper.to_student(row) for row in result.json()]
        except FORMAT_ERRORS as error:
            raise MailError("bad_gateway", "수강생 목록 형식이 올바르지 않습니다.") from error

    async def find_team_students(self, team: str, student_ids: list[int]) -> list[StudentEntity]:
        result = await self.request(
            "GET", "students", down=STUDENT_STORE_DOWN, failure="수강생 정보 요청에 실패했습니다.",
            params={
                "select": "id,name,email", "team": f"eq.{team}",
                "id": f"in.({','.join(map(str, student_ids))})", "order": "id.asc",
            },
        )
        try:
            return [MailMapper.to_invitee(row) for row in result.json()]
        except FORMAT_ERRORS as error:
            raise MailError("bad_gateway", "수강생 정보 형식이 올바르지 않습니다.") from error
