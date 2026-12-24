class MailConstants:
    """메일 관리자(천왕성) 도메인 상수."""

    CONTACT_TO_EMAIL = "hello@sinbiworks.com"
    # Resend에서 인증한 sinbiworks.com 도메인 주소로 보낸다. CONTACT_FROM_EMAIL로 바꿀 수 있다.
    CONTACT_FROM_DEFAULT = "Sinbi <noreply@sinbiworks.com>"
    CONTACT_SEND_ERROR = "메일을 발송하지 못했습니다. 잠시 후 다시 시도하거나 메일 앱을 이용해 주세요."
    CONTACT_ATTACHMENT_MAX_COUNT = 3
    CONTACT_ATTACHMENT_LIMIT = 3 * 1024 * 1024
    CONTACT_ATTACHMENT_EXTENSIONS = frozenset({
        ".avif", ".bmp", ".gif", ".heic", ".heif", ".jpeg", ".jpg", ".png",
        ".tif", ".tiff", ".webp", ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
    })
    # 이 주소로 온 메일은 받은 메일 목록이 아니라 게임 관리자의 개발일지로 보낸다.
    GAME_REPORT_EMAIL = "game@sinbiworks.com"
    INBOX_LIST_LIMIT = 100
    TEAM_ONE = "1팀"
    TEAM_INVITE_LOGIN_URL = "https://sinbiworks.com/login"
    TEAM_INVITE_CONTACT_NAME = "김경식"
    TEAM_INVITE_SUBJECT = "[Sinbi] 1팀 작업장 로그인 안내"
    TEMP_PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"

    def __init__(self):
        pass
