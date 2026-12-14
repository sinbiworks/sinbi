from base64 import b64decode
from pathlib import Path

from fastapi import HTTPException

from ..model.feature_model import FeatureUploadFile

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MAX_FILE_BYTES = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".csv", ".xls"}


class FeatureService:
    def __init__(self):
        pass

    @staticmethod
    def save_data_files(files: list[FeatureUploadFile]) -> list[dict[str, str | int]]:
        # 모든 파일을 먼저 검증한 뒤 저장해, 일부만 저장되는 일이 없게 한다.
        decoded_files = []
        for file in files:
            filename = file.filename.strip()
            if filename in (".", "..") or Path(filename).suffix.lower() not in ALLOWED_EXTENSIONS:
                raise HTTPException(422, f"{file.filename}: CSV 또는 XLS 파일만 저장할 수 있습니다.")
            if len(file.content) > (MAX_FILE_BYTES // 3 + 1) * 4:
                raise HTTPException(413, f"{filename}: 파일 크기는 10MB까지입니다.")
            try:
                content = b64decode(file.content, validate=True)
            except ValueError as error:
                raise HTTPException(422, f"{filename}: 파일을 읽을 수 없습니다.") from error
            if not content:
                raise HTTPException(422, f"{filename}: 빈 파일은 저장할 수 없습니다.")
            decoded_files.append((filename, content))

        DATA_DIR.mkdir(parents=True, exist_ok=True)
        saved_files = []
        for filename, content in decoded_files:
            try:
                (DATA_DIR / filename).write_bytes(content)
            except OSError as error:
                raise HTTPException(500, f"{filename}: 파일을 저장하지 못했습니다.") from error
            saved_files.append({"filename": filename, "size": len(content)})
        return saved_files
