import secrets
from dataclasses import dataclass

from ..constants.mail_constants import MailConstants


@dataclass(frozen=True)
class TeamInviteVo:
    """1팀 초대 메일 한 통: 받는 사람과 임시 비밀번호."""

    name: str
    email: str
    password: str

    @staticmethod
    def new_password() -> str:
        return "".join(secrets.choice(MailConstants.TEMP_PASSWORD_ALPHABET) for _ in range(16))

    def text(self) -> str:
        return (
            f"{self.name}님, 안녕하세요.\n\n"
            "1팀 프로젝트 작업장에 초대합니다.\n\n"
            f"로그인 주소: {MailConstants.TEAM_INVITE_LOGIN_URL}\n"
            f"아이디: {self.email}\n"
            f"임시 비밀번호: {self.password}\n\n"
            "로그인하면 라운지로 바로 들어갑니다. 에이전트 이름과 역할, 캐릭터를 정하고 작업장 이동을 눌러 주세요.\n"
            "처음 로그인한 뒤에는 왼쪽 위 메뉴의 '비밀번호 변경'에서 비밀번호를 꼭 바꿔 주세요.\n\n"
            "이 비밀번호는 다른 사람에게 알려 주지 마세요.\n"
            f"궁금한 점은 이 메일에 답장하거나 {MailConstants.TEAM_INVITE_CONTACT_NAME}에게 물어봐 주세요.\n"
        )
