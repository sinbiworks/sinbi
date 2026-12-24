from abc import ABC, abstractmethod


class ChatInputPort(ABC):
    @abstractmethod
    def answer_question(self, question: str) -> str: ...
