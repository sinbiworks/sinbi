from pathlib import Path

import pandas as pd
from pydantic import BaseModel, Field

CRIME_CSV_PATH = Path(__file__).resolve().parent.parent / "data" / "crime.csv"
YEAR_COLUMN = "기준년"
DISTRICT_COLUMN = "시군구"
CRIME_TYPE_COLUMN = "범죄별"
OCCURRENCE_COLUMN = "발생(건)"
ARREST_COLUMN = "검거(건)"
BASE_YEAR = "2021"
DISTRICT_COUNT = 25
CRIME_TYPE_COUNT = 5


class CrimeDistrictCount(BaseModel):
    """One Seoul district with the 5 major crimes summed for the base year."""

    district: str = Field(min_length=1)
    crime_count: int = Field(ge=0)
    arrest_count: int = Field(ge=0)

    @classmethod
    def load_2021(cls, path: Path = CRIME_CSV_PATH) -> list["CrimeDistrictCount"]:
        """Read the crime CSV, keep 2021 rows, and sum occurrences and arrests per district."""
        # 2번째 줄은 영문 열 이름(yr, signgu ...)이라 건너뜁니다.
        df = pd.read_csv(path, encoding="utf-8-sig", skiprows=[1], dtype=str)
        required = {YEAR_COLUMN, DISTRICT_COLUMN, CRIME_TYPE_COLUMN, OCCURRENCE_COLUMN, ARREST_COLUMN}
        missing = required - set(df.columns)
        if missing:
            raise ValueError(f"범죄 CSV 필수 열 누락: {sorted(missing)}")

        df = df[df[YEAR_COLUMN].str.strip() == BASE_YEAR]
        if df[[OCCURRENCE_COLUMN, ARREST_COLUMN]].isna().any().any():
            raise ValueError(f"{BASE_YEAR}년 발생·검거 건수에 결측값이 있습니다.")
        crime_types_per_district = df.groupby(DISTRICT_COLUMN)[CRIME_TYPE_COLUMN].nunique()
        if len(crime_types_per_district) != DISTRICT_COUNT or (crime_types_per_district != CRIME_TYPE_COUNT).any():
            raise ValueError(f"{BASE_YEAR}년 자료가 {DISTRICT_COUNT}개 구 × {CRIME_TYPE_COUNT}개 범죄가 아닙니다.")

        df[[OCCURRENCE_COLUMN, ARREST_COLUMN]] = df[[OCCURRENCE_COLUMN, ARREST_COLUMN]].astype(int)
        totals = df.groupby(DISTRICT_COLUMN)[[OCCURRENCE_COLUMN, ARREST_COLUMN]].sum()

        return [
            cls(district=district.strip(), crime_count=int(row[OCCURRENCE_COLUMN]), arrest_count=int(row[ARREST_COLUMN]))
            for district, row in totals.iterrows()
        ]
