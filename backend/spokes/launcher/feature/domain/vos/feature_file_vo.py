from base64 import b64decode
from dataclasses import dataclass
from pathlib import Path

from ..constants.feature_constants import FeatureConstants
from ..feature_error import FeatureError


@dataclass(frozen=True)
class FeatureFileVo:
    """검증을 마친 업로드 파일: 앞뒤 공백을 뗀 파일명과 디코딩한 내용."""

    filename: str
    content: bytes

    @staticmethod
    def from_upload(raw_filename: str, content_base64: str) -> "FeatureFileVo":
        filename = raw_filename.strip()
        if filename in (".", "..") or Path(filename).suffix.lower() not in FeatureConstants.ALLOWED_EXTENSIONS:
            raise FeatureError("unprocessable", f"{raw_filename}: CSV, XLS, XLSX 파일만 저장할 수 있습니다.")
        if len(content_base64) > (FeatureConstants.MAX_FILE_BYTES // 3 + 1) * 4:
            raise FeatureError("too_large", f"{filename}: 파일 크기는 10MB까지입니다.")
        try:
            content = b64decode(content_base64, validate=True)
        except ValueError as error:
            raise FeatureError("unprocessable", f"{filename}: 파일을 읽을 수 없습니다.") from error
        if not content:
            raise FeatureError("unprocessable", f"{filename}: 빈 파일은 저장할 수 없습니다.")
        return FeatureFileVo(filename=filename, content=content)
