from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
DERIVED_DIR = DATA_DIR / "derived_data"
MERGE_CSV_PATH = DERIVED_DIR / "_merge.csv"
DISTRICT_FILES = ["_cctv.csv", "_crime.csv", "_population.csv"]
POLICE_STATION_FILE = "_police_station.csv"
DISTRICT_COUNT = 25
KOREAN_COLUMNS = {
    "district": "구",
    "cctv_count": "CCTV",
    "crime_count": "범죄(건)",
    "arrest_count": "검거(건)",
    "population_count": "인구수",
    "police_latitude": "위도",
    "police_longitude": "경도",
}


class MergeInteractor:
    @staticmethod
    def _read(name: str) -> pd.DataFrame:
        return pd.read_csv(DERIVED_DIR / name, encoding="utf-8-sig")

    @staticmethod
    def save_merge_csv(path: Path = MERGE_CSV_PATH) -> Path:
        """derived_data의 구별 파일을 구(district) 기준으로 합쳐 _merge.csv로 저장한다.
        경찰서가 2곳 이상인 구는 위도·경도를 평균 낸다."""
        police = (
            MergeInteractor._read(POLICE_STATION_FILE)
            .groupby("district")
            .agg(
                police_latitude=("latitude", "mean"),
                police_longitude=("longitude", "mean"),
            )
            .reset_index()
        )

        merged = MergeInteractor._read(DISTRICT_FILES[0])
        for other in [MergeInteractor._read(name) for name in DISTRICT_FILES[1:]] + [police]:
            merged = merged.merge(other, on="district", how="outer", validate="one_to_one", indicator=True)
            unmatched = merged.loc[merged["_merge"] != "both", "district"].tolist()
            if unmatched:
                raise ValueError(f"구 이름이 파일마다 다릅니다: {unmatched}")
            merged = merged.drop(columns="_merge")

        if len(merged) != DISTRICT_COUNT or merged.isna().any().any():
            raise ValueError(f"합친 결과가 {DISTRICT_COUNT}개 구가 아니거나 빈 값이 있습니다.")

        merged[["police_latitude", "police_longitude"]] = merged[["police_latitude", "police_longitude"]].round(7)
        merged = merged.sort_values("district")[list(KOREAN_COLUMNS)].rename(columns=KOREAN_COLUMNS)
        merged.to_csv(path, index=False, encoding="utf-8-sig")
        return path


if __name__ == "__main__":
    print(f"저장 완료: {MergeInteractor.save_merge_csv()}")
