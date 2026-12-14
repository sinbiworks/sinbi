import csv
import statistics
from pathlib import Path


# 학습 데이터의 피처별 한글 이름과 측정 척도 (타깃인 Survived는 제외)
FEATURE_DEFINITIONS = [
    ("PassengerId", "승객 번호", "nominal"),
    ("Pclass", "객실 등급", "ordinal"),
    ("Name", "이름", "nominal"),
    ("Sex", "성별", "nominal"),
    ("Age", "나이", "ratio"),
    ("SibSp", "동승 형제자매·배우자 수", "ratio"),
    ("Parch", "동승 부모·자녀 수", "ratio"),
    ("Ticket", "승선권 번호", "nominal"),
    ("Fare", "운임", "ratio"),
    ("Cabin", "객실 번호", "nominal"),
    ("Embarked", "승선 항구", "nominal"),
]


class TitanicService():
    def __init__(self):
        pass

    @staticmethod
    def extract_train_data() -> list[dict[str, str]]:
        train_path = Path(__file__).resolve().parents[1] / "data" / "train.csv"
        with train_path.open(encoding="utf-8-sig", newline="") as train_file:
            train_data = list(csv.DictReader(train_file))

        print(f"학습 데이터 {len(train_data)}행")
        return train_data

    @staticmethod
    def summarize_data() -> dict[str, list[str] | list[dict[str, str | int]] | int | float]:
        train_data = TitanicService.extract_train_data()
        test_path = Path(__file__).resolve().parents[1] / "data" / "test.csv"
        with test_path.open(encoding="utf-8-sig", newline="") as test_file:
            test_count = sum(1 for _ in csv.DictReader(test_file))

        train_count = len(train_data)
        survivor_count = sum(row["Survived"] == "1" for row in train_data)
        survival_rate = round(survivor_count / train_count * 100, 1) if train_count else 0.0
        print(f"테스트 데이터 {test_count}행, 학습 데이터 생존자 {survivor_count}명, 생존율 {survival_rate}%")
        return {
            "steps": ["데이터 탐색", "전처리", "모델 학습", "생존 예측"],
            "train_count": train_count,
            "test_count": test_count,
            "survivor_count": survivor_count,
            "survival_rate": survival_rate,
            "model_accuracies": [
                {"name": "Logistic Regression", "accuracy": 79},
                {"name": "Decision Tree", "accuracy": 77},
                {"name": "Random Forest", "accuracy": 82},
                {"name": "KNN", "accuracy": 75},
            ],
        }

    @staticmethod
    def summarize_features() -> list[dict[str, str | int | None]]:
        train_data = TitanicService.extract_train_data()
        features = []
        for name, label, scale in FEATURE_DEFINITIONS:
            values = [row[name].strip() for row in train_data if row[name].strip()]
            data_type = TitanicService.infer_data_type(values)
            outlier_count = None
            if scale in ("interval", "ratio") and data_type != "string" and len(values) >= 2:
                # IQR 규칙: Q1 - 1.5×IQR 미만 또는 Q3 + 1.5×IQR 초과를 이상치로 본다.
                numbers = [float(value) for value in values]
                q1, _, q3 = statistics.quantiles(numbers, n=4, method="inclusive")
                fence = (q3 - q1) * 1.5
                outlier_count = sum(number < q1 - fence or number > q3 + fence for number in numbers)
            features.append({
                "name": name,
                "label": label,
                "data_type": data_type,
                "scale": scale,
                "missing_count": len(train_data) - len(values),
                "outlier_count": outlier_count,
            })
        return features

    @staticmethod
    def summarize_derived_features() -> list[dict[str, str | None]]:
        # method가 None인 피처는 사람이 처리 방법을 고른다.
        # Title·AgeBand·FareBand는 Passenger.encode_title·encode_age·encode_fare 기준으로 나눈다.
        derived_definitions = [
            ("Title", "호칭", "string", "nominal", None),
            ("AgeBand", "나이대", "string", "ordinal", None),
            ("FareBand", "운임 밴드", "string", "ordinal", None),
            ("FamilySize", "가족 수", "integer", "ratio", "가족 수 합산"),
            ("IsAlone", "단독 탑승 여부", "integer", "nominal", "단독 탑승 구분"),
            ("Deck", "갑판", "string", "nominal", "객실 첫 문자 추출"),
            ("TicketGroupSize", "동일 승차권 인원수", "integer", "ratio", "승차권별 집계"),
            ("FarePerPerson", "1인당 추정 운임", "float", "ratio", "인원별 운임 배분"),
        ]
        return [
            {"name": name, "label": label, "data_type": data_type, "scale": scale, "method": method}
            for name, label, data_type, scale, method in derived_definitions
        ]

    @staticmethod
    def infer_data_type(values: list[str]) -> str:
        try:
            numbers = [float(value) for value in values]
        except ValueError:
            return "string"
        return "integer" if all(number.is_integer() for number in numbers) else "float"

    @staticmethod
    def predict_survival(sex: str, age: float, passenger_class: int) -> dict[str, bool]:
        factors = (sex == "female", age < 18, passenger_class == 1)
        return {"survives": sum(factors) >= 2}


if __name__ == "__main__":
    TitanicService.summarize_data()
