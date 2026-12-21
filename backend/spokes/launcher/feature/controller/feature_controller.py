from fastapi import APIRouter

from ..model.feature_model import FeatureUploadRequest, FeatureUploadResponse
from ..service.feature_service import FeatureService

router = APIRouter(prefix="/feature")

@router.get("")
def feature():
    return {"message": "Feature engineering page"}

@router.post("/upload")
def upload_feature_files(data: FeatureUploadRequest) -> FeatureUploadResponse:
    return FeatureUploadResponse(saved_files=FeatureService.save_data_files(data.files))
