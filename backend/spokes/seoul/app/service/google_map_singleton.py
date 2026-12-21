import os

import googlemaps


class GoogleMapSingleton:
    """googlemaps.Client를 한 번만 만들고, 이후 호출에는 같은 객체를 돌려준다."""

    _instance: "GoogleMapSingleton | None" = None
    _client: googlemaps.Client

    def __new__(cls) -> "GoogleMapSingleton":
        if cls._instance is None:
            api_key = os.getenv("GOOGLE_MAPS_API_KEY")
            if not api_key:
                raise RuntimeError("GOOGLE_MAPS_API_KEY 환경변수가 없습니다.")
            instance = super().__new__(cls)
            instance._client = googlemaps.Client(key=api_key)
            cls._instance = instance
        return cls._instance

    def geocode(self, address: str, language: str = "ko") -> list[dict]:
        """주소·장소명을 지오코딩한 결과 목록을 돌려준다."""
        return self._client.geocode(address, language=language)

    def reverse_geocode_district(self, lat: float, lng: float, language: str = "ko") -> list[dict]:
        """좌표가 속한 구(sublocality_level_1) 단위 결과 목록을 돌려준다."""
        return self._client.reverse_geocode((lat, lng), language=language, result_type="sublocality_level_1")
