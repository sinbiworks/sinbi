from typing import Literal

from pydantic import BaseModel, Field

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
