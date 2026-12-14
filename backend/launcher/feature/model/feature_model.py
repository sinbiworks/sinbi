from pydantic import BaseModel, Field


class FeatureModel:
    def __init__(self):
        pass


class FeatureUploadFile(BaseModel):
    # 경로 구분자와 Windows에서 파일명에 쓸 수 없는 문자를 막는다.
    filename: str = Field(min_length=1, max_length=120, pattern=r'^[^/\\:*?"<>|\x00-\x1f\x7f]+$')
    content: str


class FeatureUploadRequest(BaseModel):
    files: list[FeatureUploadFile] = Field(min_length=1, max_length=10)


class FeatureSavedFile(BaseModel):
    filename: str
    size: int


class FeatureUploadResponse(BaseModel):
    saved_files: list[FeatureSavedFile]
