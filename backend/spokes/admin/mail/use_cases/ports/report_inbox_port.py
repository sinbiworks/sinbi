from abc import ABC, abstractmethod


class ReportInboxPort(ABC):
    """개발일지 메일을 넘겨받는 곳(게임 관리자). 실패하면 MailError를 올린다."""

    @abstractmethod
    async def save_report(self, subject: str, from_email: str, raw_base64: str | None) -> None: ...
