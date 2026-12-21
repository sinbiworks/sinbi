from pydantic import BaseModel, Field


class AuthModel:
    def __init__(self):
        pass


class AuthSummary(BaseModel):
    title: str
    item_count: int


class AuthCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class AuthCreateResponse(BaseModel):
    name: str
