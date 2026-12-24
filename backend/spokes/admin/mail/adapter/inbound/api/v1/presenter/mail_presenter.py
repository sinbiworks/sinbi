from datetime import datetime, timedelta, timezone

from ......use_cases.dtos.mail_output_dto import MailOutputDto, StudentListOutputDto, TeamInviteOutputDto
from ..schema.mail_schema import AdminMail, AdminMailList, Student, StudentList, TeamInviteResponse, TeamInviteResult

KST = timezone(timedelta(hours=9))


class MailPresenter:
    """출력 DTO → API 응답. 시각은 한국 시간 'YYYY.MM.DD HH:MM'으로 보여 준다."""

    def __init__(self):
        pass

    @staticmethod
    def kst(value: datetime) -> str:
        return f"{value.astimezone(KST):%Y.%m.%d %H:%M}"

    @staticmethod
    def mail_list(output: MailOutputDto) -> AdminMailList:
        return AdminMailList(mails=[
            AdminMail(id=mail.id, subject=mail.subject, from_email=mail.from_email, received_at=MailPresenter.kst(mail.received_at))
            for mail in output.mails
        ])

    @staticmethod
    def student_list(output: StudentListOutputDto) -> StudentList:
        return StudentList(students=[
            Student(
                id=student.id, name=student.name, email=student.email, team=student.team, role=student.role,
                last_login_at=None if student.last_login_at is None else MailPresenter.kst(student.last_login_at),
            )
            for student in output.students
        ])

    @staticmethod
    def invite_response(output: TeamInviteOutputDto) -> TeamInviteResponse:
        return TeamInviteResponse(results=[
            TeamInviteResult(
                student_id=result.student_id, name=result.name, email=result.email, ok=result.ok, message=result.message,
            )
            for result in output.results
        ])
