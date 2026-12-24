from ...domain.entities.inquiry_entity import InquiryEntity
from ..dtos.inquiry_output_dto import InquiryOutputDto
from ..ports.inquiry_input_port import InquiryInputPort
from ..ports.inquiry_repository_port import InquiryRepositoryPort


class InquiryInteractor(InquiryInputPort):
    def __init__(self, repository: InquiryRepositoryPort):
        self.repository = repository

    def list_inquiries(self) -> list[InquiryEntity]:
        return self.repository.list_inquiries()

    def get_overview(self) -> InquiryOutputDto:
        inquiries = self.repository.list_inquiries()
        return InquiryOutputDto(
            inquiries=inquiries, total_count=len(inquiries),
            waiting_count=sum(inquiry.is_waiting() for inquiry in inquiries),
        )
