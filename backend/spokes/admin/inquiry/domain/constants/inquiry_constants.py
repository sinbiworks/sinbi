class InquiryConstants:
    """문의 도메인 상수. 아직 저장소가 없어 데모 문의를 쓴다."""

    WAITING = "답변 대기"
    ANSWERED = "답변 완료"
    DEMO_INQUIRIES = (
        {"id": 1, "title": "대화 기록은 어디에서 확인하나요?", "date": "12.07", "status": "답변 대기"},
        {"id": 2, "title": "일정 알림 시간을 바꾸고 싶어요", "date": "12.07", "status": "답변 대기"},
        {"id": 3, "title": "비밀번호 변경은 어떻게 하나요?", "date": "12.06", "status": "답변 완료"},
    )

    def __init__(self):
        pass
