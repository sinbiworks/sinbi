from ......domain.entities.inquiry_entity import InquiryEntity
from ......use_cases.dtos.inquiry_output_dto import InquiryOutputDto
from ..schema.inquiry_schema import Inquiry, InquiryOverview


class InquiryPresenter:
    def __init__(self):
        pass

    @staticmethod
    def inquiry(entity: InquiryEntity) -> Inquiry:
        return Inquiry.model_validate({"id": entity.id, "title": entity.title, "date": entity.date, "status": entity.status})

    @staticmethod
    def overview(output: InquiryOutputDto) -> InquiryOverview:
        return InquiryOverview(
            inquiries=[InquiryPresenter.inquiry(entity) for entity in output.inquiries],
            total_count=output.total_count, waiting_count=output.waiting_count,
        )
