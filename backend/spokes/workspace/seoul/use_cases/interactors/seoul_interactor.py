import heapq

import pandas as pd

from ...domain.entities.allocation_builder import AllocationBuilder
from ...adapter.inbound.api.v1.schema.cctv_schema import AllocationSettingsRequest
from ...domain.entities.seoul_entity import SeoulEntity
from .allocation_interactor import AllocationInteractor
from .merge_interactor import MERGE_CSV_PATH

SUPPORTED_STRATEGIES = {"integer_programming"}
LEVEL_COUNT = 5


class SeoulInteractor:
    """배분 조건을 받아 자치구별 신규 CCTV 배분안을 만드는 Facade.

    검거율 모델(가정): 신규 CCTV는 그 구의 미검거 사건을 전체 CCTV 중 신규 CCTV가 차지하는 비율만큼 검거로 바꾼다.
        예상 검거(x) = 검거 + 미검거 × x / (기존 CCTV + x),  미검거 = max(범죄 − 검거, 0)
    예상 검거는 x에 대해 증가하고 한계 효과가 줄어드는 오목 함수이므로, 한 대씩 한계 효과가 가장 큰 구에 주면
    구별 최소·최대와 총량 제약 아래 정수 최적해가 된다. 총 범죄 건수는 고정이라 총 예상 검거 최대화 = 전체 검거율 최대화다.
    """

    def __init__(self):
        pass

    @staticmethod
    def load_districts() -> list[SeoulEntity]:
        """_merge.csv의 각 행을 AllocationBuilder로 SeoulEntity에 담는다."""
        data = pd.read_csv(MERGE_CSV_PATH, encoding="utf-8-sig")
        return [
            AllocationBuilder()
            .district(row["구"])
            .cctv_count(int(row["CCTV"]))
            .crime_count(int(row["범죄(건)"]))
            .arrest_count(int(row["검거(건)"]))
            .population(int(row["인구수"]))
            .latitude(float(row["위도"]))
            .longitude(float(row["경도"]))
            .build()
            for _, row in data.iterrows()
        ]

    @staticmethod
    def expected_arrests(seoul_model: SeoulEntity, added_count: int) -> float:
        unsolved_count = max(seoul_model.crime_count - seoul_model.arrest_count, 0)
        total_cctv = seoul_model.cctv_count + added_count
        share = added_count / total_cctv if total_cctv > 0 else 0.0
        return seoul_model.arrest_count + unsolved_count * share

    @staticmethod
    def marginal_gain(seoul_model: SeoulEntity, added_count: int) -> float:
        return SeoulInteractor.expected_arrests(seoul_model, added_count + 1) - SeoulInteractor.expected_arrests(
            seoul_model, added_count
        )

    @staticmethod
    def optimize_arrest_rate(settings: AllocationSettingsRequest) -> dict:
        """조건을 검증한 뒤 전체 검거율이 가장 높아지는 구별 배분 대수를 계산한다."""
        AllocationInteractor.check_settings(settings)
        allocation_request = AllocationInteractor.to_allocation_request(settings)
        if allocation_request.strategy not in SUPPORTED_STRATEGIES:
            raise ValueError("이 배분 전략은 아직 구현되지 않았습니다. 정수계획법을 선택하세요.")

        districts = SeoulInteractor.load_districts()
        allocated = {district.district: allocation_request.min_per_district for district in districts}
        remaining = allocation_request.target_count - allocation_request.min_per_district * len(districts)

        # (-한계 효과, 구 이름): 효과가 같으면 구 이름 순으로 정해 결과가 항상 같게 한다.
        heap = [
            (-SeoulInteractor.marginal_gain(district, allocated[district.district]), district.district, index)
            for index, district in enumerate(districts)
            if allocated[district.district] < allocation_request.max_per_district
        ]
        heapq.heapify(heap)
        for _ in range(remaining):
            _, name, index = heapq.heappop(heap)
            allocated[name] += 1
            if allocated[name] < allocation_request.max_per_district:
                heapq.heappush(heap, (-SeoulInteractor.marginal_gain(districts[index], allocated[name]), name, index))

        lowest, highest = min(allocated.values()), max(allocated.values())
        # 지도 색 단계: 배분 대수의 최소~최대를 5개 등간격 구간으로 나눈 0~4
        levels = {
            name: 0 if highest == lowest else min(int((count - lowest) / (highest - lowest) * LEVEL_COUNT), LEVEL_COUNT - 1)
            for name, count in allocated.items()
        }
        total_crime = sum(district.crime_count for district in districts)
        total_arrest = sum(district.arrest_count for district in districts)
        total_expected = sum(SeoulInteractor.expected_arrests(district, allocated[district.district]) for district in districts)
        allocations = sorted(
            (
                {
                    "district": district.district,
                    "allocated_count": allocated[district.district],
                    "allocation_level": levels[district.district],
                    "cctv_count": district.cctv_count,
                    "current_arrest_rate": round(district.arrest_count / district.crime_count * 100, 2),
                    "expected_arrest_rate": round(
                        SeoulInteractor.expected_arrests(district, allocated[district.district]) / district.crime_count * 100, 2
                    ),
                }
                for district in districts
            ),
            key=lambda row: (-row["allocated_count"], row["district"]),
        )
        return {
            "year": allocation_request.year,
            "target_count": allocation_request.target_count,
            "min_per_district": allocation_request.min_per_district,
            "max_per_district": allocation_request.max_per_district,
            "strategy": allocation_request.strategy,
            "district_count": len(districts),
            "current_arrest_rate": round(total_arrest / total_crime * 100, 2),
            "expected_arrest_rate": round(total_expected / total_crime * 100, 2),
            "allocations": allocations,
        }
