from fastapi import APIRouter, Depends

from ......adapter.outbound.repositories.demo_inquiry_repository import DemoInquiryRepository
from ......use_cases.interactors.inquiry_interactor import InquiryInteractor
from ..presenter.inquiry_presenter import InquiryPresenter
from ..schema.inquiry_schema import Inquiry, InquiryOverview

if __package__ and __package__.startswith("backend."):
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_dependencies import admin_user
else:
    from shared.auth.adapter.inbound.api.v1.router.auth_dependencies import admin_user

router = APIRouter()


def inquiry_interactor() -> InquiryInteractor:
    """조립 지점: 인터랙터에 데모 문의 저장소를 연결한다."""
    return InquiryInteractor(DemoInquiryRepository())


@router.get("/admin/inquiries", dependencies=[Depends(admin_user)])
def inquiries() -> list[Inquiry]:
    return [InquiryPresenter.inquiry(entity) for entity in inquiry_interactor().list_inquiries()]


@router.get("/admin/inquiries/overview", dependencies=[Depends(admin_user)])
def inquiry_overview() -> InquiryOverview:
    return InquiryPresenter.overview(inquiry_interactor().get_overview())
