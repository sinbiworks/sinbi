from pathlib import Path
from typing import Literal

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


class CrimeMapMetric(BaseModel):
    key: str
    label: str


class CrimeMapDistrict(BaseModel):
    name: str
    rings: list[list[list[float]]]
    values: dict[str, float]
    levels: dict[str, int]


class CrimeMapPoliceStation(BaseModel):
    name: str
    district: str
    latitude: float
    longitude: float


class CrimeMap(BaseModel):
    metrics: list[CrimeMapMetric]
    colors: list[str]
    districts: list[CrimeMapDistrict]
    police_stations: list[CrimeMapPoliceStation]


AllocationStrategyName = Literal["equal", "proportional", "weighted", "greedy", "integer_programming"]


class AllocationSettingsRequest(BaseModel):
    year: int = Field(ge=2025, le=2035)
    target_count: int = Field(ge=1)
    min_per_district: int = Field(ge=0)
    max_per_district: int = Field(ge=1)
    strategy: AllocationStrategyName


class DistrictAllocation(BaseModel):
    district: str
    allocated_count: int
    allocation_level: int
    cctv_count: int
    current_arrest_rate: float
    expected_arrest_rate: float


class AllocationOptimizationResponse(BaseModel):
    year: int
    target_count: int
    min_per_district: int
    max_per_district: int
    strategy: AllocationStrategyName
    district_count: int
    current_arrest_rate: float
    expected_arrest_rate: float
    allocations: list[DistrictAllocation]


class CctvCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class CctvCreateResponse(BaseModel):
    name: str
