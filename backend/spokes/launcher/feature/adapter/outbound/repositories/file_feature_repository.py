from pathlib import Path

from ....domain.feature_error import FeatureError
from ....use_cases.ports.feature_repository_port import FeatureRepositoryPort

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


class FileFeatureRepository(FeatureRepositoryPort):
    """업로드한 파일을 launcher/feature/data 폴더에 저장한다."""

    def __init__(self):
        pass

    def save(self, filename: str, content: bytes) -> None:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        try:
            (DATA_DIR / filename).write_bytes(content)
        except OSError as error:
            raise FeatureError("failed", f"{filename}: 파일을 저장하지 못했습니다.") from error
