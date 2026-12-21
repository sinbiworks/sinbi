from pathlib import Path

import pandas as pd

from ...domain.model.crime_model import CrimeDistrictCount

DERIVED_CRIME_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "derived_data" / "_crime.csv"


class CrimeService:
    def __init__(self):
        pass

    @staticmethod
    def save_district_csv(path: Path = DERIVED_CRIME_CSV_PATH) -> Path:
        """crime.csv의 2021년 5대 범죄 발생·검거 건수를 구별로 합쳐 _crime.csv로 저장한다."""
        rows = CrimeDistrictCount.load_2021()
        path.parent.mkdir(parents=True, exist_ok=True)
        pd.DataFrame([row.model_dump() for row in rows]).to_csv(path, index=False, encoding="utf-8-sig")
        return path


if __name__ == "__main__":
    print(f"저장 완료: {CrimeService.save_district_csv()}")
