from fastapi import APIRouter, HTTPException

from ......adapter.outbound.repositories.file_feature_repository import FileFeatureRepository
from ......domain.feature_error import FeatureError
from ......use_cases.dtos.feature_input_dto import FeatureInputDto
from ......use_cases.interactors.feature_interactor import FeatureInteractor
from ..presenter.feature_presenter import FeaturePresenter
from ..schema.feature_schema import FeatureUploadRequest, FeatureUploadResponse

router = APIRouter(prefix="/feature")

ERROR_STATUS = {"unprocessable": 422, "too_large": 413, "failed": 500}


def feature_interactor() -> FeatureInteractor:
    """조립 지점: 인터랙터에 파일 저장소를 연결한다."""
    return FeatureInteractor(FileFeatureRepository())


@router.get("")
def feature():
    return {"message": "Feature engineering page"}


@router.post("/upload")
def upload_feature_files(data: FeatureUploadRequest) -> FeatureUploadResponse:
    files = [FeatureInputDto(filename=file.filename, content=file.content) for file in data.files]
    try:
        return FeaturePresenter.upload_response(feature_interactor().save_data_files(files))
    except FeatureError as error:
        raise HTTPException(ERROR_STATUS[error.code], error.message) from error
