from dataclasses import dataclass

from ..constants.workshop_constants import WorkshopConstants


@dataclass(frozen=True)
class TeamMemberEntity:
    """수강생 명단의 이름과 팀."""

    name: str
    team: str

    @staticmethod
    def admit(student: "TeamMemberEntity | None", is_admin: bool) -> "TeamMemberEntity | None":
        """1팀이거나 관리자일 때만 입장시킨다. 들어갈 수 없으면 None이다.
        관리자 로그인 이메일은 수강생 명단과 다를 수 있어 팀과 관계없이 들여보낸다."""
        if student is not None and student.team == WorkshopConstants.TEAM_ONE:
            return student
        if is_admin:
            return TeamMemberEntity(name=student.name if student else "관리자", team=WorkshopConstants.TEAM_ONE)
        return None
