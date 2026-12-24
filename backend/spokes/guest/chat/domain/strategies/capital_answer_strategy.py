from ..constants.chat_constants import ChatConstants
from .answer_strategy import AnswerStrategy


class CapitalAnswerStrategy(AnswerStrategy):
    def answer(self, question: str) -> str | None:
        match = ChatConstants.CAPITAL_QUESTION.fullmatch(question)
        return f"{ChatConstants.CAPITALS[match.group(1)]}입니다." if match else None
