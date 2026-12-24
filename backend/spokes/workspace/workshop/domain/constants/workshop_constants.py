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
    # 작업장 가운데 원탁의 의자. 접속한 팀원이 모두 여기 앉으면 원탁 채팅이 열린다.
    MEETING_SPOTS = ("meeting-top", "meeting-right", "meeting-bottom", "meeting-left")
    # 스스로 원탁에 모여 채팅을 여는 데 필요한 최소 인원. 관리자가 모으면 인원과 관계없이 열린다.
    CHAT_MIN_MEMBERS = 2
    # 원탁 채팅에서 불러오는 최근 메시지 수와 메시지 한 개의 최대 길이.
    CHAT_HISTORY_LIMIT = 50
    CHAT_MESSAGE_MAX_LENGTH = 500

    def __init__(self):
        pass
