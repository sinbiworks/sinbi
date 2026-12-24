from ......domain.entities.login_entity import LoginEntity
from ..schema.login_schema import GoogleUser


class LoginPresenter:
    def __init__(self):
        pass

    @staticmethod
    def google_user(user: LoginEntity) -> GoogleUser:
        return GoogleUser(email=user.email, name=user.name, picture=user.picture)
