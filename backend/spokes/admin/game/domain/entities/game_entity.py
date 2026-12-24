from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class GameEntity:
    """game@sinbiworks.com으로 받은 개발일지 한 통."""

    id: str
    subject: str
    from_email: str
    body_html: str
    body_text: str
    received_at: datetime
