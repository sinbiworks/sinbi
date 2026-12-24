from abc import ABC, abstractmethod


class AnswerStrategy(ABC):
    """질문 하나를 보고 답할 수 있으면 답을, 아니면 None을 돌려준다."""

    @abstractmethod
    def answer(self, question: str) -> str | None: ...
