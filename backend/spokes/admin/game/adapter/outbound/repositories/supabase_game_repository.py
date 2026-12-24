import os
from datetime import datetime

import httpx

from ....domain.entities.game_entity import GameEntity
from ....domain.entities.routine_entity import RoutineEntity
from ....domain.game_error import GameError
from ....domain.vos.report_body_vo import ReportBodyVo
from ....use_cases.ports.game_repository_port import GameRepositoryPort
from ..mappers.game_mapper import GameMapper

REPORTS_TABLE = "game_reports"
ROUTINES_TABLE = "admin_routines"
REPORT_STORE_DOWN = "개발일지 저장소에 연결할 수 없습니다."
ROUTINE_STORE_DOWN = "루틴 저장소에 연결할 수 없습니다."
FORMAT_ERRORS = (ValueError, KeyError, TypeError)


class SupabaseGameRepository(GameRepositoryPort):
    """game_reports·admin_routines 테이블을 Supabase REST로 읽고 쓴다."""

    def __init__(self):
        pass

    @staticmethod
    def endpoint(table: str) -> tuple[str, dict[str, str]]:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SECRET_KEY")
        if not url or not key:
            raise GameError("unavailable", "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
        return f"{url.rstrip('/')}/rest/v1/{table}", {"apikey": key}

    async def request(
        self, method: str, table: str, *, down: str, failure: str,
        params: dict[str, str] | None = None, json: dict[str, object] | None = None, prefer: str | None = None,
    ) -> httpx.Response:
        endpoint, headers = self.endpoint(table)
        if prefer:
            headers = {**headers, "Prefer": prefer}
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                result = await client.request(method, endpoint, headers=headers, params=params, json=json)
        except httpx.RequestError as error:
            raise GameError("bad_gateway", down) from error
        if not result.is_success:
            raise GameError("bad_gateway", failure)
        return result

    @staticmethod
    def changed_rows(result: httpx.Response, invalid: str) -> int:
        try:
            return len(result.json())
        except (ValueError, TypeError) as error:
            raise GameError("bad_gateway", invalid) from error

    async def save_report(self, subject: str, from_email: str, body: ReportBodyVo) -> None:
        await self.request(
            "POST", REPORTS_TABLE, down=REPORT_STORE_DOWN, failure="개발일지를 저장하지 못했습니다.", prefer="return=minimal",
            json={"subject": subject, "from_email": from_email, "body_html": body.html, "body_text": body.text},
        )

    async def list_reports(self, limit: int) -> list[GameEntity]:
        result = await self.request(
            "GET", REPORTS_TABLE, down=REPORT_STORE_DOWN, failure="개발일지 목록 요청에 실패했습니다.",
            params={
                "select": "id,subject,from_email,body_html,body_text,received_at",
                "order": "received_at.desc", "limit": str(limit),
            },
        )
        try:
            return [GameMapper.to_report(row) for row in result.json()]
        except FORMAT_ERRORS as error:
            raise GameError("bad_gateway", "개발일지 목록 형식이 올바르지 않습니다.") from error

    async def list_routines(self) -> list[RoutineEntity]:
        result = await self.request(
            "GET", ROUTINES_TABLE, down=ROUTINE_STORE_DOWN, failure="루틴 목록 요청에 실패했습니다.",
            params={"select": "id,title,content,updated_at", "order": "updated_at.desc"},
        )
        try:
            return [GameMapper.to_routine(row) for row in result.json()]
        except FORMAT_ERRORS as error:
            raise GameError("bad_gateway", "루틴 목록 형식이 올바르지 않습니다.") from error

    async def create_routine(self, title: str, content: str, now: datetime) -> int:
        result = await self.request(
            "POST", ROUTINES_TABLE, down=ROUTINE_STORE_DOWN, failure="루틴을 저장하지 못했습니다.",
            prefer="return=representation", json={"title": title, "content": content, "updated_at": now.isoformat()},
        )
        return self.changed_rows(result, "루틴 저장 응답 형식이 올바르지 않습니다.")

    async def update_routine(self, routine_id: str, title: str, content: str, now: datetime) -> int:
        result = await self.request(
            "PATCH", ROUTINES_TABLE, down=ROUTINE_STORE_DOWN, failure="루틴을 저장하지 못했습니다.",
            params={"id": f"eq.{routine_id}", "select": "id"}, prefer="return=representation",
            json={"title": title, "content": content, "updated_at": now.isoformat()},
        )
        return self.changed_rows(result, "루틴 저장 응답 형식이 올바르지 않습니다.")

    async def delete_routine(self, routine_id: str) -> int:
        result = await self.request(
            "DELETE", ROUTINES_TABLE, down=ROUTINE_STORE_DOWN, failure="루틴을 지우지 못했습니다.",
            params={"id": f"eq.{routine_id}", "select": "id"}, prefer="return=representation",
        )
        return self.changed_rows(result, "루틴 삭제 응답 형식이 올바르지 않습니다.")
