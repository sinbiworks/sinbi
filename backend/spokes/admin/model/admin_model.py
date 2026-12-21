from pydantic import BaseModel, Field


class AdminModel:
    def __init__(self):
        pass


class AdminSummary(BaseModel):
    title: str
    item_count: int


class AdminCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class AdminCreateResponse(BaseModel):
    name: str
