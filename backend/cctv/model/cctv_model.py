from pydantic import BaseModel, Field


class CctvSummary(BaseModel):
    title: str
    item_count: int


class CctvCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class CctvCreateResponse(BaseModel):
    name: str
