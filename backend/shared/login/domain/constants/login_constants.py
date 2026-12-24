class LoginConstants:
    """구글 로그인 도메인 상수."""

    GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
    GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
    GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
    SCOPE = "openid email profile"
    SESSION_SECONDS = 60 * 60 * 24  # 1일
    STATE_SECONDS = 60 * 10  # 10분
    STATE_COOKIE = "google_oauth_state"
    SESSION_COOKIE = "naebiseo_google_session"

    def __init__(self):
        pass
