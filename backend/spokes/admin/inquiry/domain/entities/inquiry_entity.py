from dataclasses import dataclass

from ..constants.inquiry_constants import InquiryConstants


@dataclass(frozen=True)
class InquiryEntity:
    id: int
    title: str
    date: str
    status: str

    def is_waiting(self) -> bool:
        return self.status == InquiryConstants.WAITING
