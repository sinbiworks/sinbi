from datetime import timedelta


class WorkshopConstants:
    """작업장·라운지 도메인 상수."""

    # 라운지·작업장은 1팀 전용이다.
    TEAM_ONE = "1팀"
    # 라운지·작업장 방 그림의 크기(좌표 범위).
    ROOM_WIDTH = 1672
    ROOM_HEIGHT = 941
    ROOMS = ("lounge", "workshop")
    # 로그아웃 없이 브라우저를 닫거나 세션이 끝난 사람은 마지막 활동 뒤 이 시간이 지나면 오프라인으로 본다.
    PRESENCE_TIMEOUT = timedelta(minutes=30)
    # 라운지 모임 요청은 이 시간 동안만 다른 팀원에게 묻는다.
    LOUNGE_CALL_TTL = timedelta(minutes=10)

    def __init__(self):
        pass
