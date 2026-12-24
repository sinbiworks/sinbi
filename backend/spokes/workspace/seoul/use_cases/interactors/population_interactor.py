from pathlib import Path

import pandas as pd

from ..ports.seoul_repository_port import SeoulRepositoryPort

DERIVED_POPULATION_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "derived_data" / "_population.csv"


class PopulationInteractor:
    def __init__(self):
        pass

    @staticmethod
    def save_district_csv(repository: SeoulRepositoryPort, path: Path = DERIVED_POPULATION_CSV_PATH) -> Path:
        """population.csv의 2025년 구별 총 인구수(계 행 제외)를 _population.csv로 저장한다."""
        rows = repository.load_population_rows()
        path.parent.mkdir(parents=True, exist_ok=True)
        pd.DataFrame(rows).to_csv(path, index=False, encoding="utf-8-sig")
        return path

