from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
POLICE_STATION_CSV_PATH = DATA_DIR / "police_station.csv"
DERIVED_POLICE_STATION_CSV_PATH = DATA_DIR / "derived_data" / "_police_station.csv"
SOURCE_COLUMNS = {"구": "district", "위도": "latitude", "경도": "longitude"}
DISTRICT_COUNT = 25


class PoliceStationInteractor:
    @staticmethod
    def save_district_coordinates_csv(
        source: Path = POLICE_STATION_CSV_PATH, path: Path = DERIVED_POLICE_STATION_CSV_PATH,
    ) -> Path:
        """police_station.csv에서 구·위도·경도만 뽑아(경찰서마다 한 줄) _police_station.csv로 저장한다."""
        df = pd.read_csv(source, encoding="utf-8-sig")
        missing = set(SOURCE_COLUMNS) - set(df.columns)
        if missing:
            raise ValueError(f"police_station.csv 필수 열 누락: {sorted(missing)}")

        df = df[list(SOURCE_COLUMNS)].rename(columns=SOURCE_COLUMNS)
        if df.isna().any().any():
            raise ValueError("구·위도·경도에 빈 값이 있습니다.")
        if df["district"].nunique() != DISTRICT_COUNT:
            raise ValueError(f"구가 {df['district'].nunique()}개입니다 (기대 {DISTRICT_COUNT}개).")

        path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(path, index=False, encoding="utf-8-sig")
        return path


if __name__ == "__main__":
    print(f"저장 완료: {PoliceStationInteractor.save_district_coordinates_csv()}")
