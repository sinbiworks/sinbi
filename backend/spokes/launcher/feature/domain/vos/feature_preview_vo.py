from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

import pandas as pd

from ..constants.feature_constants import FeatureConstants


@dataclass(frozen=True)
class FeaturePreviewVo:
    """업로드한 표의 앞부분 미리보기."""

    row_count: int
    column_count: int
    columns: list[str]
    rows: list[list[str]]

    @staticmethod
    def read_table(filename: str, content: bytes) -> pd.DataFrame:
        """CSV는 UTF-8, CP949 순으로 읽고, 엑셀은 첫 번째 시트만 읽는다."""
        if Path(filename).suffix.lower() != ".csv":
            return pd.read_excel(BytesIO(content), sheet_name=0)
        for encoding in FeatureConstants.CSV_ENCODINGS:
            try:
                return pd.read_csv(BytesIO(content), encoding=encoding)
            except UnicodeDecodeError:
                continue
        raise ValueError("지원하지 않는 문자 인코딩입니다.")

    @staticmethod
    def format_cell(value: object) -> str:
        # 빈 칸은 빈 문자열로, 결측 때문에 실수가 된 정수(1066.0)는 정수로 보여준다.
        if pd.isna(value):
            return ""
        if isinstance(value, float) and value.is_integer():
            return str(int(value))
        return str(value)

    @staticmethod
    def build(filename: str, content: bytes) -> tuple["FeaturePreviewVo | None", str | None]:
        """미리보기 실패는 저장을 막지 않고, 실패 사유만 함께 돌려준다."""
        try:
            table = FeaturePreviewVo.read_table(filename, content)
        except Exception:
            return None, "파일 내용을 표로 읽을 수 없어 미리보기를 만들지 못했습니다."
        head = table.head(FeatureConstants.PREVIEW_ROW_LIMIT)
        return FeaturePreviewVo(
            row_count=len(table),
            column_count=len(table.columns),
            columns=[str(column) for column in table.columns],
            rows=[[FeaturePreviewVo.format_cell(value) for value in row] for row in head.itertuples(index=False)],
        ), None
