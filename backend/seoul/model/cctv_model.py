from pathlib import Path

import pandas as pd
from pydantic import BaseModel, Field

CCTV_XLSX_PATH = Path(__file__).resolve().parent.parent / "data" / "cctv.xlsx"
DISTRICT_COLUMN = "구분"
YEAR_COLUMN = "2025년"
TOTAL_LABEL = "계"
DISTRICT_COUNT = 25


class CctvDistrictCount(BaseModel):
    """One Seoul district and its 2025 crime-prevention CCTV count."""

    district: str = Field(min_length=1)
    cctv_count: int = Field(ge=0)

    @classmethod
    def load_2025(cls, path: Path = CCTV_XLSX_PATH) -> list["CctvDistrictCount"]:
        """Read cctv.xlsx, keep only the 2025 column per district, drop the total row."""
        df = pd.read_excel(path, header=2)
        missing = {DISTRICT_COLUMN, YEAR_COLUMN} - set(df.columns)
        if missing:
            raise ValueError(f"cctv.xlsx 필수 열 누락: {sorted(missing)}")

        df = df[[DISTRICT_COLUMN, YEAR_COLUMN]].dropna(subset=[DISTRICT_COLUMN])
        df = df[df[DISTRICT_COLUMN].str.strip() != TOTAL_LABEL]
        if len(df) != DISTRICT_COUNT or df[DISTRICT_COLUMN].duplicated().any():
            raise ValueError(f"자치구 행 수 이상: {len(df)}개 (기대 {DISTRICT_COUNT}개, 중복 불가)")

        return [
            cls(district=row[DISTRICT_COLUMN].strip(), cctv_count=int(row[YEAR_COLUMN]))
            for _, row in df.iterrows()
        ]


class CctvSummary(BaseModel):
    title: str
    item_count: int


class CctvCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class CctvCreateResponse(BaseModel):
    name: str
