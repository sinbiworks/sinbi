from typing import Literal

from pydantic import BaseModel, Field


class AuthSchema:
    def __init__(self):
        pass


# 다른 API의 SuccessResponse와 같은 모양({ok: true})이다.
class AuthSuccessResponse(BaseModel):
    ok: Literal[True]


class Credentials(BaseModel):
    email: str = Field(min_length=1)
    password: str = Field(min_length=1)


class SessionUser(BaseModel):
    email: str = Field(min_length=1)
    is_admin: bool = False


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=72)
