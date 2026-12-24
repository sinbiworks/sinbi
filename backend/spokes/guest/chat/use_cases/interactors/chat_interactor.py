from ...domain.constants.chat_constants import ChatConstants
from ...domain.strategies.answer_strategy import AnswerStrategy
from ...domain.strategies.capital_answer_strategy import CapitalAnswerStrategy
from ...domain.strategies.currency_answer_strategy import CurrencyAnswerStrategy
from ...domain.strategies.planet_answer_strategy import PlanetAnswerStrategy
from ..ports.chat_input_port import ChatInputPort


class ChatInteractor(ChatInputPort):
    """수도 → 행성 → 화폐 순서로 답을 찾고, 없으면 모른다고 답한다."""

    def __init__(self, strategies: list[AnswerStrategy] | None = None):
        self.strategies = strategies or [CapitalAnswerStrategy(), PlanetAnswerStrategy(), CurrencyAnswerStrategy()]

    def answer_question(self, question: str) -> str:
        question = question.strip()
        for strategy in self.strategies:
            answer = strategy.answer(question)
            if answer is not None:
                return answer
        return ChatConstants.NO_ANSWER
