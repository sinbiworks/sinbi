from pydantic import BaseModel, Field


class AuthOrm(BaseModel):
    """Supabase Auth의 사용자 응답 중 쓰는 부분."""

    email: str = Field(min_length=1)


class AuthSessionOrm(BaseModel):
    """Supabase Auth의 로그인(token) 응답 중 쓰는 부분."""

    access_token: str = Field(min_length=1)
    expires_in: int = Field(gt=0)
    user: AuthOrm
