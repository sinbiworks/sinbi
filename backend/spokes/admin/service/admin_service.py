from fastapi import HTTPException

from ..model.admin_model import AdminCreateRequest


class AdminService:
    """필드 선별·이름 변환·자료형 변환 등 데이터 가공은 이 계층에서만 한다."""

    def __init__(self):
        pass

    @staticmethod
    def summarize() -> dict[str, str | int]:
        # TODO: 실제 데이터 조회로 바꾼다. Supabase 접근도 백엔드 안에서만 한다.
        return {"title": "Admin", "item_count": 0}

    @staticmethod
    def create(data: AdminCreateRequest) -> dict[str, str]:
        name = data.name.strip()
        if not name:
            raise HTTPException(422, "이름을 입력해 주세요.")
        # TODO: 저장 로직을 구현한다. 실패하면 성공으로 응답하지 말고 HTTPException을 올린다.
        return {"name": name}
