from ....use_cases.ports.presence_port import PresencePort

# 작업장 스포크의 접속 표시를 쓴다. Vercel은 backend 패키지로, 로컬은 backend 폴더를 최상위로 실행한다.
if __package__ and __package__.startswith("backend."):
    from backend.spokes.workspace.workshop.adapter.outbound.repositories.supabase_workshop_repository import (
        SupabaseWorkshopRepository,
    )
    from backend.spokes.workspace.workshop.use_cases.interactors.workshop_interactor import WorkshopInteractor
else:
    from spokes.workspace.workshop.adapter.outbound.repositories.supabase_workshop_repository import (
        SupabaseWorkshopRepository,
    )
    from spokes.workspace.workshop.use_cases.interactors.workshop_interactor import WorkshopInteractor


class WorkshopPresenceRepository(PresencePort):
    """로그인·로그아웃 때 작업장 에이전트의 접속 상태를 갱신한다. 실패해도 막지 않는다."""

    def __init__(self):
        pass

    async def mark_presence(self, email: str, online: bool) -> None:
        await WorkshopInteractor(SupabaseWorkshopRepository()).mark_presence(email, online)
