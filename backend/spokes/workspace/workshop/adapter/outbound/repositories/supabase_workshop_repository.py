import os
from datetime import datetime

import httpx

from ....domain.entities.team_member_entity import TeamMemberEntity
from ....domain.entities.workshop_entity import WorkshopEntity
from ....domain.entities.workshop_meeting_entity import WorkshopMeetingEntity
from ....domain.entities.workshop_message_entity import WorkshopMessageEntity
from ....domain.vos.room_position_vo import RoomPositionVo
from ....domain.workshop_error import WorkshopError
from ....use_cases.ports.workshop_repository_port import WorkshopRepositoryPort
from ..mappers.workshop_mapper import WorkshopMapper

ROLES_TABLE = "workshop_roles"
MEETINGS_TABLE = "workshop_meetings"
MESSAGES_TABLE = "workshop_messages"
STUDENTS_TABLE = "students"
FORMAT_ERRORS = (ValueError, KeyError, TypeError, IndexError)
AGENT_STORE_DOWN = "에이전트 저장소에 연결할 수 없습니다."
MEETING_STORE_DOWN = "모임 상태 저장소에 연결할 수 없습니다."
MESSAGE_STORE_DOWN = "채팅 저장소에 연결할 수 없습니다."
MEMBER_COLUMNS = (
    "email,agent_name,role,character,online,last_seen_at,"
    "lounge_x,lounge_y,lounge_spot,workshop_x,workshop_y,workshop_spot"
)


class SupabaseWorkshopRepository(WorkshopRepositoryPort):
    """students·workshop_roles·workshop_meetings·workshop_messages 테이블을 Supabase REST로 읽고 쓴다."""

    def __init__(self):
        pass

    @staticmethod
    def endpoint(table: str) -> tuple[str, dict[str, str]]:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SECRET_KEY")
        if not url or not key:
            raise WorkshopError("unavailable", "SUPABASE_URL과 SUPABASE_SECRET_KEY 설정이 필요합니다.")
        return f"{url.rstrip('/')}/rest/v1/{table}", {"apikey": key}

    async def request(
        self, method: str, table: str, *, down: str, failure: str,
        params: dict[str, str] | None = None, json: dict[str, object] | None = None, prefer: str | None = None,
    ) -> httpx.Response:
        """요청 하나를 보낸다. 연결이 안 되면 down, 응답이 실패면 failure 메시지로 WorkshopError를 올린다."""
        endpoint, headers = self.endpoint(table)
        if prefer:
            headers = {**headers, "Prefer": prefer}
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                result = await client.request(method, endpoint, headers=headers, params=params, json=json)
        except httpx.RequestError as error:
            raise WorkshopError("bad_gateway", down) from error
        if not result.is_success:
            raise WorkshopError("bad_gateway", failure)
        return result

    @staticmethod
    def changed_rows(result: httpx.Response, invalid: str) -> int:
        try:
            return len(result.json())
        except (ValueError, TypeError) as error:
            raise WorkshopError("bad_gateway", invalid) from error

    async def find_student(self, email: str) -> TeamMemberEntity | None:
        result = await self.request(
            "GET", STUDENTS_TABLE, down="수강생 저장소에 연결할 수 없습니다.", failure="수강생 정보 요청에 실패했습니다.",
            params={"select": "name,team", "email": f"eq.{email}", "limit": "1"},
        )
        try:
            rows = result.json()
            return WorkshopMapper.to_team_member(rows[0]) if rows else None
        except FORMAT_ERRORS as error:
            raise WorkshopError("bad_gateway", "수강생 정보 형식이 올바르지 않습니다.") from error

    async def mark_presence(self, email: str, online: bool, now: datetime) -> None:
        endpoint, headers = self.endpoint(ROLES_TABLE)
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                result = await client.patch(
                    endpoint, headers={**headers, "Prefer": "return=minimal"},
                    params={"email": f"eq.{email}"}, json={"online": online, "last_seen_at": now.isoformat()},
                )
        except httpx.RequestError as error:
            raise WorkshopError("bad_gateway", str(error)) from error
        if not result.is_success:
            raise WorkshopError("bad_gateway", str(result.status_code))

    async def find_agent_name(self, email: str) -> str | None:
        result = await self.request(
            "GET", ROLES_TABLE, down=AGENT_STORE_DOWN, failure="에이전트 정보 요청에 실패했습니다.",
            params={"select": "agent_name", "email": f"eq.{email}"},
        )
        try:
            rows = result.json()
            return str(rows[0]["agent_name"]) if rows else None
        except FORMAT_ERRORS as error:
            raise WorkshopError("bad_gateway", "에이전트 정보 형식이 올바르지 않습니다.") from error

    async def save_agent(
        self, email: str, member: TeamMemberEntity, agent_name: str, role: str, character: str, now: datetime,
    ) -> None:
        await self.request(
            "POST", ROLES_TABLE, down=AGENT_STORE_DOWN, failure="에이전트 저장에 실패했습니다.",
            params={"on_conflict": "email"}, prefer="resolution=merge-duplicates,return=minimal",
            json={
                "email": email, "name": member.name, "team": member.team,
                "agent_name": agent_name, "role": role, "character": character,
                # 역할이 바뀔 수 있으니 작업장에서는 다시 역할 책상에 앉힌다.
                "workshop_x": None, "workshop_y": None, "workshop_spot": None,
                "online": True, "last_seen_at": now.isoformat(), "updated_at": now.isoformat(),
            },
        )

    async def update_role(self, email: str, role: str, now: datetime) -> bool:
        result = await self.request(
            "PATCH", ROLES_TABLE, down=AGENT_STORE_DOWN, failure="역할 변경에 실패했습니다.",
            params={"email": f"eq.{email}", "select": "email"}, prefer="return=representation",
            json={"role": role, "updated_at": now.isoformat()},
        )
        return self.changed_rows(result, "역할 변경 응답 형식이 올바르지 않습니다.") > 0

    async def update_position(self, email: str, room: str, position: RoomPositionVo) -> bool:
        result = await self.request(
            "PATCH", ROLES_TABLE, down=AGENT_STORE_DOWN, failure="에이전트 위치를 저장하지 못했습니다.",
            params={"email": f"eq.{email}", "select": "email"}, prefer="return=representation",
            json=WorkshopMapper.position_row(room, position),
        )
        return self.changed_rows(result, "에이전트 위치 응답 형식이 올바르지 않습니다.") > 0

    async def clear_workshop_positions(self, team: str) -> None:
        await self.request(
            "PATCH", ROLES_TABLE, down=AGENT_STORE_DOWN, failure="에이전트 자리를 정리하지 못했습니다.",
            params={"team": f"eq.{team}"}, prefer="return=minimal",
            json={"workshop_x": None, "workshop_y": None, "workshop_spot": None},
        )

    async def list_team_members(self, team: str) -> list[WorkshopEntity]:
        result = await self.request(
            "GET", ROLES_TABLE, down=AGENT_STORE_DOWN, failure="팀 에이전트 목록 요청에 실패했습니다.",
            params={"select": MEMBER_COLUMNS, "team": f"eq.{team}", "order": "updated_at.asc"},
        )
        try:
            return [WorkshopMapper.to_workshop(row) for row in result.json()]
        except FORMAT_ERRORS as error:
            raise WorkshopError("bad_gateway", "팀 에이전트 목록 형식이 올바르지 않습니다.") from error

    async def find_meeting(self, team: str) -> WorkshopMeetingEntity | None:
        result = await self.request(
            "GET", MEETINGS_TABLE, down=MEETING_STORE_DOWN, failure="모임 상태 요청에 실패했습니다.",
            params={
                "select": "gathered,lounge_call_id,lounge_call_email,lounge_call_agent,lounge_call_at",
                "team": f"eq.{team}",
            },
        )
        try:
            rows = result.json()
            return WorkshopMapper.to_meeting(rows[0]) if rows else None
        except FORMAT_ERRORS as error:
            raise WorkshopError("bad_gateway", "모임 상태 형식이 올바르지 않습니다.") from error

    async def upsert_meeting(self, row: dict[str, object], failure: str) -> None:
        await self.request(
            "POST", MEETINGS_TABLE, down=MEETING_STORE_DOWN, failure=failure,
            params={"on_conflict": "team"}, prefer="resolution=merge-duplicates,return=minimal", json=row,
        )

    async def save_gathered(self, team: str, gathered: bool, now: datetime) -> None:
        await self.upsert_meeting(
            {"team": team, "gathered": gathered, "updated_at": now.isoformat()}, "모임 상태 저장에 실패했습니다.",
        )

    async def save_lounge_call(self, team: str, call_id: str, email: str, agent_name: str, now: datetime) -> None:
        await self.upsert_meeting(
            {
                "team": team, "lounge_call_id": call_id, "lounge_call_email": email,
                "lounge_call_agent": agent_name, "lounge_call_at": now.isoformat(), "updated_at": now.isoformat(),
            },
            "라운지 모임 요청을 저장하지 못했습니다.",
        )

    async def list_messages(self, team: str, limit: int) -> list[WorkshopMessageEntity]:
        result = await self.request(
            "GET", MESSAGES_TABLE, down=MESSAGE_STORE_DOWN, failure="채팅 메시지 요청에 실패했습니다.",
            params={
                "select": "id,email,agent_name,body,created_at", "team": f"eq.{team}",
                "order": "created_at.desc", "limit": str(limit),
            },
        )
        try:
            # 최근 것부터 받아 화면에는 오래된 것부터 보여 준다.
            return [WorkshopMapper.to_message(row) for row in reversed(result.json())]
        except FORMAT_ERRORS as error:
            raise WorkshopError("bad_gateway", "채팅 메시지 형식이 올바르지 않습니다.") from error

    async def save_message(self, team: str, email: str, agent_name: str, body: str, now: datetime) -> None:
        await self.request(
            "POST", MESSAGES_TABLE, down=MESSAGE_STORE_DOWN, failure="채팅 메시지를 보내지 못했습니다.",
            prefer="return=minimal",
            json={"team": team, "email": email, "agent_name": agent_name, "body": body, "created_at": now.isoformat()},
        )
