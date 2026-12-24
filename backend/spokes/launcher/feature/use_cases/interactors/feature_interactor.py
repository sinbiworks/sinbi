from ...domain.entities.feature_entity import FeatureEntity
from ...domain.vos.feature_file_vo import FeatureFileVo
from ...domain.vos.feature_preview_vo import FeaturePreviewVo
from ..dtos.feature_input_dto import FeatureInputDto
from ..dtos.feature_output_dto import FeatureOutputDto
from ..ports.feature_input_port import FeatureInputPort
from ..ports.feature_repository_port import FeatureRepositoryPort


class FeatureInteractor(FeatureInputPort):
    def __init__(self, repository: FeatureRepositoryPort):
        self.repository = repository

    def save_data_files(self, files: list[FeatureInputDto]) -> FeatureOutputDto:
        # 모든 파일을 먼저 검증한 뒤 저장해, 일부만 저장되는 일이 없게 한다.
        checked = [FeatureFileVo.from_upload(file.filename, file.content) for file in files]
        saved_files = []
        for file in checked:
            self.repository.save(file.filename, file.content)
            preview, preview_error = FeaturePreviewVo.build(file.filename, file.content)
            saved_files.append(FeatureEntity(
                filename=file.filename, size=len(file.content), preview=preview, preview_error=preview_error,
            ))
        return FeatureOutputDto(saved_files=saved_files)
