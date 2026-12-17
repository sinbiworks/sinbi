import pandas as pd

from .google_map_singleton import GoogleMapSingleton

STATION_COLUMN = "관서명"


class GMapService:
    def __init__(self):
        pass

    def extract_police_station(self, crime: pd.DataFrame) -> pd.DataFrame:
        """관서명으로 경찰서 주소·위도·경도를 조회하고, 주소에서 뽑은 자치구를 자치구 컬럼에 넣는다."""
        if STATION_COLUMN not in crime.columns:
            raise ValueError(f"'{STATION_COLUMN}' 열이 없습니다.")
        crime = crime.copy()

        # 예: '강남서' → '서울강남경찰서'
        station_names = ["서울" + str(name)[:-1] + "경찰서" for name in crime[STATION_COLUMN]]
        station_addrs = []
        station_lats = []
        station_lngs = []
        gu_names = []
        gmaps = GoogleMapSingleton()
        for name in station_names:
            results = gmaps.geocode(name, language="ko")
            if not results:
                raise ValueError(f"'{name}' 검색 결과가 없습니다.")
            addr = results[0]["formatted_address"]
            lat = float(results[0]["geometry"]["location"]["lat"])
            lng = float(results[0]["geometry"]["location"]["lng"])

            gu = self._find_gu(results[0])
            if gu is None:
                # 예: '서울노원경찰서'는 버스정류장이 검색돼 주소에 구가 없으므로 좌표로 구를 다시 찾는다.
                districts = gmaps.reverse_geocode_district(lat, lng, language="ko")
                gu = self._find_gu(districts[0]) if districts else None
            if gu is None:
                raise ValueError(f"주소에서 자치구를 찾지 못했습니다: {addr}")

            station_addrs.append(addr)
            station_lats.append(lat)
            station_lngs.append(lng)
            gu_names.append(gu)

        crime["주소"] = station_addrs
        crime["위도"] = station_lats
        crime["경도"] = station_lngs
        crime["자치구"] = gu_names
        return crime

    @staticmethod
    def _find_gu(result: dict) -> str | None:
        """지오코딩 결과의 주소 구성요소 중 구(sublocality_level_1)를 찾는다. '○○입구' 같은 지명은 걸러진다."""
        return next(
            (component["long_name"] for component in result.get("address_components", [])
             if "sublocality_level_1" in component["types"] and component["long_name"].endswith("구")),
            None,
        )

    def update_crime(this) -> object:
        print(f"------------ update_crime 실행 ------------")
        crime = this.crime
        station_names = [] # 경찰서 관서명 리스트
        for name in crime['관서명']:
            station_names.append('서울' + str(name[:-1]) + '경찰서')
        print(f"🔥💧경찰서 관서명 리스트: {station_names}")
        station_addrs = []
        station_lats = []
        station_lngs = []
        gmaps1 =  GoogleMapSingleton()
        gmaps2 =  GoogleMapSingleton()
        if gmaps1 is gmaps2:
            print("동일한 객체 입니다.")
        else:
            print("다른 객체 입니다.")
        gmaps = GoogleMapSingleton() # 구글맵 객체 생성
        for name in station_names:
            tmp = gmaps.geocode(name, language = 'ko')
            print(f"""{name}의 검색 결과: {tmp[0].get("formatted_address")}""")
            station_addrs.append(tmp[0].get("formatted_address"))
            tmp_loc = tmp[0].get("geometry")
            station_lats.append(tmp_loc['location']['lat'])
            station_lngs.append(tmp_loc['location']['lng'])
        print(f"🔥💧자치구 리스트: {station_addrs}")
        gu_names = []
        for addr in station_addrs:
            tmp = addr.split()
            tmp_gu = [gu for gu in tmp if gu[-1] == '구'][0]
            gu_names.append(tmp_gu)
        [print(f"🔥💧자치구 리스트 2: {gu_names}")]
        crime['자치구'] = gu_names


if __name__ == "__main__":
    # 실행: backend 폴더에서 `python -m seoul.service.gmap_service`
    from pathlib import Path

    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
    sample = pd.DataFrame({"관서명": ["중부서", "종로서", "남대문서", "서대문서", "혜화서", "용산서", "성북서", "동대문서",
                                   "마포서", "영등포서", "성동서", "동작서", "광진서", "서부서", "강북서", "금천서",
                                   "중랑서", "강남서", "관악서", "강서서", "강동서", "종암서", "구로서", "서초서",
                                   "양천서", "송파서", "노원서", "방배서", "은평서", "도봉서", "수서서"]})
    import unicodedata

    def display_width(text: str) -> int:
        """한글처럼 두 칸을 차지하는 글자를 2로 센다."""
        return sum(2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1 for ch in text)

    def pad(text: str, width: int, center: bool = False) -> str:
        space = width - display_width(text)
        if center:
            return " " * (space // 2) + text + " " * (space - space // 2)
        return text + " " * space

    def print_box_table(headers: list[str], rows: list[list[str]]) -> None:
        widths = [max(display_width(cell) for cell in column) for column in zip(headers, *rows)]

        def line(left: str, mid: str, right: str) -> str:
            return left + mid.join("─" * (w + 2) for w in widths) + right

        print(line("┌", "┬", "┐"))
        print("│" + "│".join(f" {pad(h, w, center=True)} " for h, w in zip(headers, widths)) + "│")
        for row in rows:
            print(line("├", "┼", "┤"))
            print("│" + "│".join(f" {pad(cell, w)} " for cell, w in zip(row, widths)) + "│")
        print(line("└", "┴", "┘"))

    result = GMapService().extract_police_station(sample)
    result["경찰서"] = ["서울" + str(name)[:-1] + "경찰서" for name in result[STATION_COLUMN]]
    result = result.sort_values(["자치구", "경찰서"])
    print_box_table(
        ["구", "경찰서", "위도", "경도", "주소"],
        [
            [row["자치구"], row["경찰서"],
             f"{row['위도']:.7f}".rstrip("0"), f"{row['경도']:.7f}".rstrip("0"),
             row["주소"].removeprefix("대한민국 ").removeprefix("서울특별시 ")]
            for _, row in result.iterrows()
        ],
    )
