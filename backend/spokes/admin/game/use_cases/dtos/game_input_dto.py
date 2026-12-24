from dataclasses import dataclass


@dataclass(frozen=True)
class GameInputDto:
    """받은 개발일지 메일. raw_base64는 원본 메일(MIME)이다."""

    subject: str
    from_email: str
    raw_base64: str | None


@dataclass(frozen=True)
class RoutineSaveInputDto:
    """id가 없으면 새 루틴, 있으면 그 루틴을 고친다."""

    id: str | None
    title: str
    content: str
