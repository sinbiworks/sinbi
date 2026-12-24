from abc import ABC, abstractmethod

from ...domain.entities.inquiry_entity import InquiryEntity
from ..dtos.inquiry_output_dto import InquiryOutputDto


class InquiryInputPort(ABC):
    @abstractmethod
    def list_inquiries(self) -> list[InquiryEntity]: ...

    @abstractmethod
    def get_overview(self) -> InquiryOutputDto: ...
