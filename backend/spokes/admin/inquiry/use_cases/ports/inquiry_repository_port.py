from abc import ABC, abstractmethod

from ...domain.entities.inquiry_entity import InquiryEntity


class InquiryRepositoryPort(ABC):
    @abstractmethod
    def list_inquiries(self) -> list[InquiryEntity]: ...
