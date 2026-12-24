from ..constants.chat_constants import ChatConstants
from .answer_strategy import AnswerStrategy


class PlanetAnswerStrategy(AnswerStrategy):
    def answer(self, question: str) -> str | None:
        match = ChatConstants.PLANET_QUESTION.fullmatch(question)
        return f"태양에서 {ChatConstants.PLANETS[match.group(1)]} 행성입니다." if match else None
