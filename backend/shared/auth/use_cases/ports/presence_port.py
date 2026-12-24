from abc import ABC, abstractmethod


class PresencePort(ABC):
    """로그인·로그아웃 때 에이전트 접속 상태를 남기는 곳. 실패해도 올리지 않는다."""

    @abstractmethod
    async def mark_presence(self, email: str, online: bool) -> None: ...
