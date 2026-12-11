from math import isfinite, isnan


TITLE_CODES = {
    "Rev": 1,
    "Dr": 2,
    "Col": 2,
    "Major": 2,
    "Capt": 2,
    "Sir": 3,
    "Lady": 3,
    "the Countess": 3,
    "Don": 3,
    "Jonkheer": 3,
    "Dona": 3,
    "Mr": 4,
    "Miss": 5,
    "Mlle": 5,
    "Mrs": 6,
    "Mme": 6,
    "Master": 7,
    "Ms": 8,
}


class Passenger:
    def __init__(
        self,
        passenger_id,
        survived,
        pclass,
        name,
        gender,
        age,
        sib_sp,
        parch,
        ticket,
        fare,
        cabin,
        embarked,
    ):
        self.passenger_id = passenger_id
        self.survived = survived
        self.pclass = pclass
        self.name = name
        self.gender = gender
        self.age = age
        self.sib_sp = sib_sp
        self.parch = parch
        self.ticket = ticket
        self.fare = fare
        self.cabin = cabin
        self.embarked = embarked

    def encode_gender(self) -> int:
        if self.gender == "male":
            return 1
        if self.gender == "female":
            return 2
        raise ValueError("gender must be 'male' or 'female'")

    def encode_embarked(self) -> int:
        embarked = self.embarked
        if (
            embarked is None
            or (isinstance(embarked, str) and not embarked.strip())
            or (isinstance(embarked, float) and isnan(embarked))
            or embarked == "S"
        ):
            return 1
        if embarked == "C":
            return 2
        if embarked == "Q":
            return 3
        raise ValueError("embarked must be 'S', 'C', or 'Q'")

    def encode_fare(self) -> int:
        if self.fare is None or (isinstance(self.fare, str) and not self.fare.strip()):
            return 3
        fare = float(self.fare)
        if isnan(fare):
            return 3
        if not isfinite(fare) or fare < 0:
            raise ValueError("fare must be finite and non-negative")

        # Split the training fare range (0 to 512.3292) into equal widths.
        if fare < 170.7764:
            return 3
        if fare < 341.5528:
            return 2
        return 1

    def encode_age(self) -> int:
        if self.age is None or (isinstance(self.age, str) and not self.age.strip()):
            return 0
        age = float(self.age)
        if isnan(age):
            return 0
        if not isfinite(age) or age < 0:
            raise ValueError("age must be finite and non-negative")
        if age < 7:
            return 1
        if age < 19:
            return 2
        if age < 40:
            return 3
        if age < 65:
            return 4
        return 5

    def encode_title(self) -> int:
        if not isinstance(self.name, str):
            return 0
        _, _, after_comma = self.name.partition(",")
        title, period, _ = after_comma.partition(".")
        if not period:
            return 0
        return TITLE_CODES.get(title.strip(), 0)
