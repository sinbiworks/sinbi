from ......use_cases.dtos.feature_output_dto import FeatureOutputDto
from ..schema.feature_schema import FeaturePreview, FeatureSavedFile, FeatureUploadResponse


class FeaturePresenter:
    def __init__(self):
        pass

    @staticmethod
    def upload_response(output: FeatureOutputDto) -> FeatureUploadResponse:
        return FeatureUploadResponse(saved_files=[
            FeatureSavedFile(
                filename=file.filename,
                size=file.size,
                preview=None if file.preview is None else FeaturePreview(
                    row_count=file.preview.row_count, column_count=file.preview.column_count,
                    columns=file.preview.columns, rows=file.preview.rows,
                ),
                preview_error=file.preview_error,
            )
            for file in output.saved_files
        ])
