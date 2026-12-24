from base64 import b64decode
from dataclasses import dataclass
from email import message_from_bytes, policy as email_policy
from email.message import EmailMessage

from ..game_error import GameError


@dataclass(frozen=True)
class ReportBodyVo:
    """원본 메일에서 꺼낸 HTML 본문과 텍스트 본문. 둘 다 비어 있으면 만들 수 없다."""

    html: str
    text: str

    @staticmethod
    def from_base64(raw_base64: str) -> "ReportBodyVo":
        try:
            raw = b64decode(raw_base64, validate=True)
        except ValueError as error:
            raise GameError("unprocessable", "메일 원본 형식이 올바르지 않습니다.") from error
        message = message_from_bytes(raw, policy=email_policy.default)
        if not isinstance(message, EmailMessage):
            raise GameError("unprocessable", "메일 원본을 읽을 수 없습니다.")
        bodies = []
        for kind in ("html", "plain"):
            part = message.get_body(preferencelist=(kind,))
            try:
                content = part.get_content() if isinstance(part, EmailMessage) else ""
            except (LookupError, ValueError, KeyError):
                content = ""
            bodies.append(content if isinstance(content, str) else "")
        body = ReportBodyVo(html=bodies[0], text=bodies[1])
        if not body.html.strip() and not body.text.strip():
            raise GameError("unprocessable", "개발일지 메일에서 본문을 찾지 못했습니다.")
        return body
