from base64 import b64decode
from dataclasses import dataclass
from pathlib import Path

from ..constants.mail_constants import MailConstants
from ..mail_error import MailError


@dataclass(frozen=True)
class ContactAttachmentVo:
    """연락 메일 첨부파일. content는 base64 문자열이다."""

    filename: str
    content: str

    @staticmethod
    def validate_all(attachments: list["ContactAttachmentVo"]) -> None:
        """개수·형식·용량을 확인한다. 전체 용량은 3MB까지다."""
        if len(attachments) > MailConstants.CONTACT_ATTACHMENT_MAX_COUNT:
            raise MailError("unprocessable", "첨부파일은 최대 3개까지 보낼 수 있습니다.")
        limit = MailConstants.CONTACT_ATTACHMENT_LIMIT
        total_bytes = 0
        for attachment in attachments:
            if Path(attachment.filename).suffix.lower() not in MailConstants.CONTACT_ATTACHMENT_EXTENSIONS:
                raise MailError("unprocessable", "지원하지 않는 첨부파일 형식입니다.")
            if len(attachment.content) > (limit // 3) * 4:
                raise MailError("too_large", "첨부파일의 총 용량은 3MB까지입니다.")
            try:
                decoded = b64decode(attachment.content, validate=True)
            except ValueError as error:
                raise MailError("unprocessable", "첨부파일을 읽을 수 없습니다.") from error
            if not decoded:
                raise MailError("unprocessable", "빈 파일은 첨부할 수 없습니다.")
            total_bytes += len(decoded)
            if total_bytes > limit:
                raise MailError("too_large", "첨부파일의 총 용량은 3MB까지입니다.")
