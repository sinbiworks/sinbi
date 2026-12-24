from ......domain.entities.auth_entity import AuthEntity
from ..schema.auth_schema import SessionUser


class AuthPresenter:
    def __init__(self):
        pass

    @staticmethod
    def session_user(user: AuthEntity) -> SessionUser:
        return SessionUser(email=user.email, is_admin=user.is_admin)
