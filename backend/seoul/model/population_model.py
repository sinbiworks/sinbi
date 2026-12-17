from pathlib import Path

import pandas as pd
from pydantic import BaseModel, Field

POPULATION_CSV_PATH = Path(__file__).resolve().parent.parent / "data" / "population.csv"
YEAR_COLUMN = "통계연도"
DISTRICT_COLUMN = "구명"
POPULATION_COLUMN = "인구수"
TOTAL_LABEL = "계"
BASE_YEAR = "2025"
DISTRICT_COUNT = 25


class PopulationDistrictCount(BaseModel):
    """One Seoul district and its total population for the base year."""

    district: str = Field(min_length=1)
    population_count: int = Field(ge=0)

    @classmethod
    def load_2025(cls, path: Path = POPULATION_CSV_PATH) -> list["PopulationDistrictCount"]:
        """Read population.csv, keep 2025 rows, and return total population per district without the total row."""
        # 2번째 줄은 영문 열 이름(stats_yr, sigungu_nm ...)이라 건너뜁니다.
        df = pd.read_csv(path, encoding="utf-8-sig", skiprows=[1], dtype=str)
        missing = {YEAR_COLUMN, DISTRICT_COLUMN, POPULATION_COLUMN} - set(df.columns)
        if missing:
            raise ValueError(f"인구 CSV 필수 열 누락: {sorted(missing)}")

        df = df[df[YEAR_COLUMN].str.strip() == BASE_YEAR]
        df = df[df[DISTRICT_COLUMN].str.strip() != TOTAL_LABEL]
        if df[POPULATION_COLUMN].isna().any():
            raise ValueError(f"{BASE_YEAR}년 인구수에 결측값이 있습니다.")
        if len(df) != DISTRICT_COUNT or df[DISTRICT_COLUMN].duplicated().any():
            raise ValueError(f"{BASE_YEAR}년 자치구 행 수 이상: {len(df)}개 (기대 {DISTRICT_COUNT}개, 중복 불가)")

        return [
            cls(district=row[DISTRICT_COLUMN].strip(), population_count=int(row[POPULATION_COLUMN]))
            for _, row in df.iterrows()
        ]
