from pathlib import Path

import pandas as pd

from ..ports.seoul_repository_port import SeoulRepositoryPort

DERIVED_CRIME_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "derived_data" / "_crime.csv"


class CrimeInteractor:
    def __init__(self):
        pass

    @staticmethod
    def save_district_csv(repository: SeoulRepositoryPort, path: Path = DERIVED_CRIME_CSV_PATH) -> Path:
        """crime.csv의 2021년 5대 범죄 발생·검거 건수를 구별로 합쳐 _crime.csv로 저장한다."""
        rows = repository.load_crime_rows()
        path.parent.mkdir(parents=True, exist_ok=True)
        pd.DataFrame(rows).to_csv(path, index=False, encoding="utf-8-sig")
        return path

