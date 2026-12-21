from base64 import b64decode
from io import BytesIO
from pathlib import Path

import pandas as pd
from fastapi import HTTPException

from ..model.feature_model import FeatureUploadFile

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MAX_FILE_BYTES = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".csv", ".xls", ".xlsx"}
PREVIEW_ROW_LIMIT = 20
CSV_ENCODINGS = ("utf-8-sig", "cp949")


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
                raise HTTPException(422, f"{file.filename}: CSV, XLS, XLSX 파일만 저장할 수 있습니다.")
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
            preview, preview_error = FeatureService.build_preview(filename, content)
            saved_files.append({
                "filename": filename,
                "size": len(content),
                "preview": preview,
                "preview_error": preview_error,
            })
        return saved_files

    @staticmethod
    def read_table(filename: str, content: bytes) -> pd.DataFrame:
        """CSV는 UTF-8, CP949 순으로 읽고, 엑셀은 첫 번째 시트만 읽는다."""
        if Path(filename).suffix.lower() != ".csv":
            return pd.read_excel(BytesIO(content), sheet_name=0)
        for encoding in CSV_ENCODINGS:
            try:
                return pd.read_csv(BytesIO(content), encoding=encoding)
            except UnicodeDecodeError:
                continue
        raise ValueError("지원하지 않는 문자 인코딩입니다.")

    @staticmethod
    def build_preview(filename: str, content: bytes) -> tuple[dict | None, str | None]:
        # 미리보기 실패는 저장을 막지 않고, 실패 사유만 함께 돌려준다.
        try:
            table = FeatureService.read_table(filename, content)
        except Exception:
            return None, "파일 내용을 표로 읽을 수 없어 미리보기를 만들지 못했습니다."

        head = table.head(PREVIEW_ROW_LIMIT)
        return {
            "row_count": len(table),
            "column_count": len(table.columns),
            "columns": [str(column) for column in table.columns],
            "rows": [
                [FeatureService.format_cell(value) for value in row]
                for row in head.itertuples(index=False)
            ],
        }, None

    @staticmethod
    def format_cell(value) -> str:
        # 빈 칸은 빈 문자열로, 결측 때문에 실수가 된 정수(1066.0)는 정수로 보여준다.
        if pd.isna(value):
            return ""
        if isinstance(value, float) and value.is_integer():
            return str(int(value))
        return str(value)
