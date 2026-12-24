from fastapi import APIRouter, Depends

from ......use_cases.interactors.chat_interactor import ChatInteractor
from ..schema.chat_schema import ChatAnswer, Question

if __package__ and __package__.startswith("backend."):
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_dependencies import current_user, require_frontend
else:
    from shared.auth.adapter.inbound.api.v1.router.auth_dependencies import current_user, require_frontend

router = APIRouter()


@router.post("/chat", dependencies=[Depends(require_frontend), Depends(current_user)])
def chat(data: Question) -> ChatAnswer:
    return ChatAnswer(answer=ChatInteractor().answer_question(data.question))
