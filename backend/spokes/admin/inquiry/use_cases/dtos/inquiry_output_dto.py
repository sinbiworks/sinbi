from dataclasses import dataclass

from ...domain.entities.inquiry_entity import InquiryEntity


@dataclass(frozen=True)
class InquiryOutputDto:
    """관리실 문의 요약: 문의 목록과 전체·대기 건수."""

    inquiries: list[InquiryEntity]
    total_count: int
    waiting_count: int
