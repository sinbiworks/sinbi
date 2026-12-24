from ..constants.chat_constants import ChatConstants
from .answer_strategy import AnswerStrategy


class CurrencyAnswerStrategy(AnswerStrategy):
    def answer(self, question: str) -> str | None:
        match = ChatConstants.CURRENCY_QUESTION.fullmatch(question)
        if not match:
            return None
        country = "한국" if match.group(1) == "대한민국" else match.group(1)
        return f"{ChatConstants.CURRENCIES[country]}입니다."
