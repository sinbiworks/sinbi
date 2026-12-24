from typing import Literal

from pydantic import BaseModel


class InquirySchema:
    def __init__(self):
        pass


class Inquiry(BaseModel):
    id: int
    title: str
    date: str
    status: Literal["답변 대기", "답변 완료"]


class InquiryOverview(BaseModel):
    inquiries: list[Inquiry]
    total_count: int
    waiting_count: int
