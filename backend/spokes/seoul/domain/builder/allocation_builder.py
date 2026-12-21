from ..model.seoul_model import SeoulModel

REQUIRED_FIELDS = ["district", "cctv_count", "crime_count", "arrest_count", "population", "latitude", "longitude"]


class AllocationBuilder:
    """SeoulModel(_merge.csv 한 행)을 단계별로 채워 만드는 빌더.

    예: AllocationBuilder().district("강남구").cctv_count(7364).crime_count(6146)
        .arrest_count(4397).population(562508).latitude(37.50).longitude(127.07).build()
    """

    def __init__(self):
        self._seoul_model = SeoulModel()
        self._set_fields: set[str] = set()

    def district(self, district: str) -> "AllocationBuilder":
        self._seoul_model.district = district
        self._set_fields.add("district")
        return self

    def cctv_count(self, cctv_count: int) -> "AllocationBuilder":
        self._seoul_model.cctv_count = cctv_count
        self._set_fields.add("cctv_count")
        return self

    def crime_count(self, crime_count: int) -> "AllocationBuilder":
        self._seoul_model.crime_count = crime_count
        self._set_fields.add("crime_count")
        return self

    def arrest_count(self, arrest_count: int) -> "AllocationBuilder":
        self._seoul_model.arrest_count = arrest_count
        self._set_fields.add("arrest_count")
        return self

    def population(self, population: int) -> "AllocationBuilder":
        self._seoul_model.population = population
        self._set_fields.add("population")
        return self

    def latitude(self, latitude: float) -> "AllocationBuilder":
        self._seoul_model.latitude = latitude
        self._set_fields.add("latitude")
        return self

    def longitude(self, longitude: float) -> "AllocationBuilder":
        self._seoul_model.longitude = longitude
        self._set_fields.add("longitude")
        return self

    def build(self) -> SeoulModel:
        """모든 필드를 채웠을 때만 SeoulModel을 돌려주고, 빠진 필드가 있으면 실패시킨다."""
        missing_fields = [field for field in REQUIRED_FIELDS if field not in self._set_fields]
        if missing_fields:
            raise ValueError(f"SeoulModel 필수 필드 누락: {missing_fields}")
        return self._seoul_model
