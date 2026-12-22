import pandas as pd

from ...domain.entities.allocation_request import AllocationRequest
from ...adapter.inbound.api.v1.schema.cctv_schema import AllocationSettingsRequest
from .merge_interactor import MERGE_CSV_PATH


class AllocationInteractor:
    def __init__(self):
        pass

    @staticmethod
    def to_allocation_request(settings: AllocationSettingsRequest) -> AllocationRequest:
        """요청 본문의 값을 AllocationRequest 프로퍼티로 옮긴다."""
        allocation_request = AllocationRequest()
        allocation_request.year = settings.year
        allocation_request.target_count = settings.target_count
        allocation_request.min_per_district = settings.min_per_district
        allocation_request.max_per_district = settings.max_per_district
        allocation_request.strategy = settings.strategy
        return allocation_request

    @staticmethod
    def check_settings(settings: AllocationSettingsRequest) -> dict:
        """구별 최소·최대 한도로 설치 목표를 채울 수 있는지 확인한다. 맞지 않으면 ValueError."""
        allocation_request = AllocationInteractor.to_allocation_request(settings)
        district_count = len(pd.read_csv(MERGE_CSV_PATH, encoding="utf-8-sig"))
        if allocation_request.min_per_district > allocation_request.max_per_district:
            raise ValueError("자치구별 최소 대수가 최대 대수보다 큽니다.")
        lowest = allocation_request.min_per_district * district_count
        highest = allocation_request.max_per_district * district_count
        if not lowest <= allocation_request.target_count <= highest:
            raise ValueError(
                f"{district_count}개 구의 최소·최대 한도로는 {lowest:,}~{highest:,}대만 배분할 수 있습니다."
            )
        return {
            "year": allocation_request.year,
            "target_count": allocation_request.target_count,
            "min_per_district": allocation_request.min_per_district,
            "max_per_district": allocation_request.max_per_district,
            "strategy": allocation_request.strategy,
            "district_count": district_count,
        }
