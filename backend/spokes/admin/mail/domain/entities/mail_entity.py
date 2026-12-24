from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class MailEntity:
    """hello@sinbiworks.com으로 받은 메일 한 통(제목·보낸 사람만 저장한다)."""

    id: str
    subject: str
    from_email: str
    received_at: datetime
