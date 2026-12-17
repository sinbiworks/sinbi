from pydantic import BaseModel


class LoginModel:
    def __init__(self):
        pass


class GoogleUser(BaseModel):
    email: str
    name: str
    picture: str


class LogoutResponse(BaseModel):
    success: bool
