from pathlib import Path

import pandas as pd

from ...domain.model.population_model import PopulationDistrictCount

DERIVED_POPULATION_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "derived_data" / "_population.csv"


class PopulationService:
    def __init__(self):
        pass

    @staticmethod
    def save_district_csv(path: Path = DERIVED_POPULATION_CSV_PATH) -> Path:
        """population.csv의 2025년 구별 총 인구수(계 행 제외)를 _population.csv로 저장한다."""
        rows = PopulationDistrictCount.load_2025()
        path.parent.mkdir(parents=True, exist_ok=True)
        pd.DataFrame([row.model_dump() for row in rows]).to_csv(path, index=False, encoding="utf-8-sig")
        return path


if __name__ == "__main__":
    print(f"저장 완료: {PopulationService.save_district_csv()}")
