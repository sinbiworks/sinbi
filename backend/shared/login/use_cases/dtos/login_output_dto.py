from dataclasses import dataclass


@dataclass(frozen=True)
class LoginStartOutputDto:
    """구글 로그인 시작. redirect_url로 보내고, state가 있으면 쿠키에 넣는다."""

    redirect_url: str
    state: str | None


@dataclass(frozen=True)
class LoginOutputDto:
    """구글 로그인 완료. redirect_url로 보내고 session_token을 세션 쿠키에 넣는다."""

    redirect_url: str
    session_token: str
