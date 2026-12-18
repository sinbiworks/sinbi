class AllocationRequest:
    """화면의 시뮬레이션 설정(배분 연도·설치 목표·구별 최소/최대·배분 전략)을 담는 프로퍼티 모델."""

    def __init__(self):
        self._year: int = 0
        self._target_count: int = 0
        self._min_per_district: int = 0
        self._max_per_district: int = 0
        self._strategy: str = ""

    @property
    def year(self) -> int:
        return self._year

    @year.setter
    def year(self, year: int) -> None:
        self._year = year

    @property
    def target_count(self) -> int:
        return self._target_count

    @target_count.setter
    def target_count(self, target_count: int) -> None:
        self._target_count = target_count

    @property
    def min_per_district(self) -> int:
        return self._min_per_district

    @min_per_district.setter
    def min_per_district(self, min_per_district: int) -> None:
        self._min_per_district = min_per_district

    @property
    def max_per_district(self) -> int:
        return self._max_per_district

    @max_per_district.setter
    def max_per_district(self, max_per_district: int) -> None:
        self._max_per_district = max_per_district

    @property
    def strategy(self) -> str:
        return self._strategy

    @strategy.setter
    def strategy(self, strategy: str) -> None:
        self._strategy = strategy
