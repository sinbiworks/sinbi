"""서울 원본 데이터를 자치구별 파생 CSV(data/derived_data/_*.csv)로 저장하는 실행 진입점.

프로젝트 루트에서: python -m backend.spokes.workspace.seoul.adapter.inbound.seoul_data_cli cctv|crime|population
"""

import sys

from ...adapter.outbound.repositories.file_seoul_repository import FileSeoulRepository
from ...use_cases.interactors.cctv_interactor import CctvInteractor
from ...use_cases.interactors.crime_interactor import CrimeInteractor
from ...use_cases.interactors.population_interactor import PopulationInteractor

SAVERS = {
    "cctv": CctvInteractor.save_district_csv,
    "crime": CrimeInteractor.save_district_csv,
    "population": PopulationInteractor.save_district_csv,
}


class SeoulDataCli:
    def __init__(self):
        pass


def main(argv: list[str]) -> int:
    if len(argv) != 1 or argv[0] not in SAVERS:
        print(f"사용법: python -m backend.spokes.workspace.seoul.adapter.inbound.seoul_data_cli {'|'.join(SAVERS)}")
        return 2
    print(f"저장 완료: {SAVERS[argv[0]](FileSeoulRepository())}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
