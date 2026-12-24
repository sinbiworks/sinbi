from ....use_cases.ports.seoul_repository_port import SeoulRepositoryPort
from ..orm.cctv_orm import CctvOrm
from ..orm.crime_orm import CrimeOrm
from ..orm.population_orm import PopulationOrm


class FileSeoulRepository(SeoulRepositoryPort):
    """seoul/data의 원본 파일(cctv.xlsx·crime.csv·population.csv)을 ORM 모델로 읽는다."""

    def __init__(self):
        pass

    def load_cctv_rows(self) -> list[dict[str, str | int]]:
        return [row.model_dump() for row in CctvOrm.load_2025()]

    def load_crime_rows(self) -> list[dict[str, str | int]]:
        return [row.model_dump() for row in CrimeOrm.load_2021()]

    def load_population_rows(self) -> list[dict[str, str | int]]:
        return [row.model_dump() for row in PopulationOrm.load_2025()]
