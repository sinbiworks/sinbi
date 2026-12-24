from pathlib import Path

import pandas as pd

from ..ports.seoul_repository_port import SeoulRepositoryPort

DERIVED_CCTV_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "derived_data" / "_cctv.csv"


class CctvInteractor:
    """필드 선별·이름 변환·자료형 변환 등 데이터 가공은 이 계층에서만 한다."""

    @staticmethod
    def summarize() -> dict[str, str | int]:
        # TODO: 실제 데이터 조회로 바꾼다. Supabase 접근도 백엔드 안에서만 한다.
        return {"title": "Cctv", "item_count": 0}

    @staticmethod
    def create(name: str) -> dict[str, str]:
        """이름이 비어 있으면 ValueError를 올린다. 라우터가 422로 바꾼다."""
        name = name.strip()
        if not name:
            raise ValueError("이름을 입력해 주세요.")
        # TODO: 저장 로직을 구현한다. 실패하면 성공으로 응답하지 말고 예외를 올린다.
        return {"name": name}

    @staticmethod
    def save_district_csv(repository: SeoulRepositoryPort, path: Path = DERIVED_CCTV_CSV_PATH) -> Path:
        """cctv.xlsx의 2025년 구별 CCTV 수(계 행 제외)를 _cctv.csv로 저장한다."""
        rows = repository.load_cctv_rows()
        path.parent.mkdir(parents=True, exist_ok=True)
        pd.DataFrame(rows).to_csv(path, index=False, encoding="utf-8-sig")
        return path

