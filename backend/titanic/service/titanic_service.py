import csv
from pathlib import Path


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
    def predict_survival(sex: str, age: float, passenger_class: int) -> dict[str, bool]:
        factors = (sex == "female", age < 18, passenger_class == 1)
        return {"survives": sum(factors) >= 2}


if __name__ == "__main__":
    TitanicService.summarize_data()
