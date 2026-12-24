from pydantic import BaseModel


class ChatSchema:
    def __init__(self):
        pass


class Question(BaseModel):
    question: str


class ChatAnswer(BaseModel):
    answer: str
