from dataclasses import dataclass


class SeoulInputDto:
    def __init__(self):
        pass


@dataclass(frozen=True)
class AllocationSettingsDto:
    """CCTV 배분 조건. 라우터가 검증한 요청 값을 그대로 옮긴다."""

    year: int
    target_count: int
    min_per_district: int
    max_per_district: int
    strategy: str
