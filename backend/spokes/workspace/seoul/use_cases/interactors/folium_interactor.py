import json
from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
GEO_JSON_PATH = DATA_DIR / "geo_data" / "seoul.json"
MERGE_CSV_PATH = DATA_DIR / "derived_data" / "_merge.csv"
POLICE_STATION_CSV_PATH = DATA_DIR / "police_station.csv"
CRIME_MAP_HTML_PATH = DATA_DIR / "seoul_crime_map.html"
SEOUL_CENTER = [37.5642, 126.9897]
DISTRICT_COLUMN = "구"
CRIME_PER_10K = "인구 1만 명당 범죄"

# (_merge.csv 열 또는 계산 열, 지도 오른쪽 위 선택지 이름)
METRICS = [
    ("범죄(건)", "범죄 건수 (2021)"),
    (CRIME_PER_10K, "인구 1만 명당 범죄 (2021 범죄 ÷ 2025 인구)"),
    ("검거(건)", "검거 건수 (2021)"),
    ("CCTV", "CCTV 수 (2025)"),
    ("인구수", "인구 (2025)"),
]
# METRICS 순서와 같은 API 응답용 영문 키
METRIC_KEYS = ["crime_count", "crime_per_10k", "arrest_count", "cctv_count", "population"]
# 낮음 → 높음, 붉은 계열 5단계
COLORS = ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15"]
ESRI_GRAY_TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
ESRI_ATTRIBUTION = "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"

LEGEND_HTML = """
<div style="position: fixed; bottom: 30px; left: 30px; z-index: 9999; background: rgba(255,255,255,0.92);
            padding: 10px 14px; border-radius: 6px; box-shadow: 0 1px 4px rgba(0,0,0,0.3);
            font-family: sans-serif; font-size: 13px;">
  <div style="font-weight: bold; margin-bottom: 6px;">선택한 지표 (5분위)</div>
  <div style="display: flex; align-items: center; gap: 4px;">
    <span>낮음</span>{swatches}<span>높음</span>
  </div>
  <div style="margin-top: 6px; color: #555;">구를 가리키면 모든 값이 보입니다.</div>
</div>
"""


class FoliumInteractor:
    @staticmethod
    def _load_data() -> pd.DataFrame:
        data = pd.read_csv(MERGE_CSV_PATH, encoding="utf-8-sig")
        required = {DISTRICT_COLUMN, "범죄(건)", "검거(건)", "CCTV", "인구수"}
        missing = required - set(data.columns)
        if missing:
            raise ValueError(f"_merge.csv 필수 열 누락: {sorted(missing)}")
        data[CRIME_PER_10K] = (data["범죄(건)"] / data["인구수"] * 10_000).round(1)
        return data.set_index(DISTRICT_COLUMN)

    @staticmethod
    def _quintile_colors(values: pd.Series) -> dict[str, str]:
        """구를 값 순서대로 5개 구간(5분위)으로 나눠 구별 색을 정한다."""
        levels = pd.qcut(values, 5, labels=False)
        return {district: COLORS[int(level)] for district, level in levels.items()}

    @staticmethod
    def build_crime_map() -> dict:
        """save_crime_map과 같은 데이터·5분위 색 구간을 프론트 지도용 영문 키 구조로 만든다."""
        geo = json.loads(GEO_JSON_PATH.read_text(encoding="utf-8"))
        data = FoliumInteractor._load_data()
        geo_districts = {feature["id"] for feature in geo["features"]}
        if geo_districts != set(data.index):
            raise ValueError(f"seoul.json과 _merge.csv의 구가 다릅니다: {sorted(geo_districts ^ set(data.index))}")

        levels = {
            key: pd.qcut(data[column], 5, labels=False).astype(int)
            for key, (column, _) in zip(METRIC_KEYS, METRICS)
        }
        districts = [
            {
                "name": feature["id"],
                "rings": feature["geometry"]["coordinates"],
                "values": {key: float(data.loc[feature["id"], column]) for key, (column, _) in zip(METRIC_KEYS, METRICS)},
                "levels": {key: int(levels[key][feature["id"]]) for key in METRIC_KEYS},
            }
            for feature in geo["features"]
        ]
        police = pd.read_csv(POLICE_STATION_CSV_PATH, encoding="utf-8-sig")
        police_stations = [
            {
                "name": station["경찰서"],
                "district": station["구"],
                "latitude": float(station["위도"]),
                "longitude": float(station["경도"]),
            }
            for _, station in police.iterrows()
        ]
        return {
            "metrics": [{"key": key, "label": label} for key, (_, label) in zip(METRIC_KEYS, METRICS)],
            "colors": COLORS,
            "districts": districts,
            "police_stations": police_stations,
        }

    @staticmethod
    def save_crime_map(path: Path = CRIME_MAP_HTML_PATH) -> Path:
        """seoul.json 구 경계에 _merge.csv 지표를 붉은 계열 5분위로 칠하고,
        지표 선택(라디오)·경찰서 위치(체크박스)·범례가 있는 HTML 지도로 저장한다."""
        import folium  # HTML 저장에만 필요하므로 API 서버(requirements.txt)에는 넣지 않는다.

        geo = json.loads(GEO_JSON_PATH.read_text(encoding="utf-8"))
        data = FoliumInteractor._load_data()
        geo_districts = {feature["id"] for feature in geo["features"]}
        if geo_districts != set(data.index):
            raise ValueError(f"seoul.json과 _merge.csv의 구가 다릅니다: {sorted(geo_districts ^ set(data.index))}")

        # 마우스를 올리면 모든 지표가 보이도록 GeoJSON 속성에 값을 넣는다.
        for feature in geo["features"]:
            row = data.loc[feature["id"]]
            for column, _ in METRICS:
                value = row[column]
                feature["properties"][column] = f"{value:,.1f}" if column == CRIME_PER_10K else f"{int(value):,}"
        tooltip_fields = ["name", *(column for column, _ in METRICS)]
        tooltip_aliases = ["구", *(column for column, _ in METRICS)]

        seoul_map = folium.Map(location=SEOUL_CENTER, zoom_start=11, tiles=None)
        folium.TileLayer(ESRI_GRAY_TILES, attr=ESRI_ATTRIBUTION, name="바탕 지도", control=False).add_to(seoul_map)

        # 지표마다 한 겹씩 만들고, overlay=False로 오른쪽 위에서 하나만 고르게 한다.
        for index, (column, label) in enumerate(METRICS):
            colors = FoliumInteractor._quintile_colors(data[column])
            layer = folium.FeatureGroup(name=label, overlay=False, show=index == 0)
            folium.GeoJson(
                geo,
                style_function=lambda feature, colors=colors: {
                    "fillColor": colors[feature["id"]],
                    "color": "white",
                    "weight": 1.5,
                    "fillOpacity": 0.85,
                },
                highlight_function=lambda _: {"weight": 3, "color": "#555"},
                tooltip=folium.GeoJsonTooltip(fields=tooltip_fields, aliases=tooltip_aliases),
            ).add_to(layer)
            layer.add_to(seoul_map)

        police = pd.read_csv(POLICE_STATION_CSV_PATH, encoding="utf-8-sig")
        police_layer = folium.FeatureGroup(name="경찰서 위치", overlay=True, show=True)
        for _, station in police.iterrows():
            folium.CircleMarker(
                location=[station["위도"], station["경도"]],
                radius=4,
                color="#5a3a40",
                weight=1,
                fill=True,
                fill_color="#7a4a52",
                fill_opacity=0.9,
                tooltip=f"{station['경찰서']} ({station['구']})",
            ).add_to(police_layer)
        police_layer.add_to(seoul_map)

        folium.LayerControl(position="topright", collapsed=False).add_to(seoul_map)
        swatches = "".join(
            f'<span style="display:inline-block;width:22px;height:14px;background:{color};"></span>' for color in COLORS
        )
        seoul_map.get_root().html.add_child(folium.Element(LEGEND_HTML.format(swatches=swatches)))

        path.parent.mkdir(parents=True, exist_ok=True)
        seoul_map.save(path)
        return path


if __name__ == "__main__":
    print(f"저장 완료: {FoliumInteractor.save_crime_map()}")
