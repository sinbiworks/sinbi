from ....domain.constants.inquiry_constants import InquiryConstants
from ....domain.entities.inquiry_entity import InquiryEntity
from ....use_cases.ports.inquiry_repository_port import InquiryRepositoryPort


class DemoInquiryRepository(InquiryRepositoryPort):
    """아직 문의 테이블이 없어 데모 문의를 돌려준다. 저장소가 생기면 Supabase 저장소로 바꾼다."""

    def __init__(self):
        pass

    def list_inquiries(self) -> list[InquiryEntity]:
        return [InquiryEntity(**inquiry) for inquiry in InquiryConstants.DEMO_INQUIRIES]
