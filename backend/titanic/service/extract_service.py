import csv
import statistics
from math import isfinite
from pathlib import Path

from fastapi import HTTPException


DATA_DIR = Path(__file__).resolve().parents[1] / "data"

# 학습 데이터의 피처별 한글 이름과 측정 척도 (타깃인 Survived는 제외)
FEATURE_DEFINITIONS = [
    ("PassengerId", "승객 번호", "nominal"),
    ("Pclass", "객실 등급", "ordinal"),
    ("Name", "이름", "nominal"),
    ("Gender", "성별", "nominal"),
    ("Age", "나이", "ratio"),
    ("SibSp", "동승 형제자매·배우자 수", "ratio"),
    ("Parch", "동승 부모·자녀 수", "ratio"),
    ("Ticket", "승선권 번호", "nominal"),
    ("Fare", "운임", "ratio"),
    ("Cabin", "객실 번호", "nominal"),
    ("Embarked", "승선 항구", "nominal"),
]
TRAIN_COLUMNS = ["Survived", *(name for name, _, _ in FEATURE_DEFINITIONS)]
# 원본 CSV의 옛 열 이름을 프로젝트에서 쓰는 이름으로 바꾼다.
CSV_COLUMN_RENAMES = {"Sex": "Gender"}


class ExtractService():
    def __init__(self):
        pass

    @staticmethod
    def read_csv(filename: str, required_columns: list[str]) -> list[dict[str, str]]:
        # 파일이 없거나, 읽을 수 없거나, 필요한 열이 빠졌으면 500으로 실패를 알린다.
        csv_path = DATA_DIR / filename
        try:
            with csv_path.open(encoding="utf-8-sig", newline="") as csv_file:
                reader = csv.DictReader(csv_file)
                reader.fieldnames = [CSV_COLUMN_RENAMES.get(column, column) for column in (reader.fieldnames or [])]
                missing_columns = [column for column in required_columns if column not in (reader.fieldnames or [])]
                if missing_columns:
                    raise HTTPException(500, f"{filename}에 필요한 열이 없습니다: {', '.join(missing_columns)}")
                # 열 개수가 모자란 행은 값이 None이 되므로 빈 문자열로 맞춘다.
                rows = [{column: (row.get(column) or "") for column in required_columns} for row in reader]
        except FileNotFoundError as error:
            raise HTTPException(500, f"{filename} 파일을 찾을 수 없습니다.") from error
        except (OSError, UnicodeDecodeError, csv.Error) as error:
            raise HTTPException(500, f"{filename} 파일을 읽을 수 없습니다.") from error
        return rows

    @staticmethod
    def extract_train_data() -> list[dict[str, str]]:
        train_data = ExtractService.read_csv("train.csv", TRAIN_COLUMNS)
        if not train_data:
            raise HTTPException(500, "train.csv에 학습 데이터가 없습니다.")

        print(f"학습 데이터 {len(train_data)}행")
        return train_data

    @staticmethod
    def summarize_data() -> dict[str, list[str] | list[dict[str, str | int]] | int | float]:
        train_data = ExtractService.extract_train_data()
        test_count = len(ExtractService.read_csv("test.csv", []))

        train_count = len(train_data)
        survivor_count = sum(row["Survived"].strip() == "1" for row in train_data)
        survival_rate = round(survivor_count / train_count * 100, 1)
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
            ],
        }

    @staticmethod
    def summarize_features() -> list[dict[str, str | int | None]]:
        train_data = ExtractService.extract_train_data()
        features = []
        for name, label, scale in FEATURE_DEFINITIONS:
            values = [row[name].strip() for row in train_data if row[name].strip()]
            data_type = ExtractService.infer_data_type(values)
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
        # Title·AgeGroup·FareBand는 TitanicModel.encode_title·encode_age·encode_fare 기준으로 나눈다.
        derived_definitions = [
            ("Title", "호칭", "string", "nominal", None),
            ("AgeGroup", "나이대", "string", "ordinal", None),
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
        # nan·inf 같은 값은 숫자 통계를 낼 수 없으므로 문자열로 본다.
        if not all(isfinite(number) for number in numbers):
            return "string"
        return "integer" if all(number.is_integer() for number in numbers) else "float"

    @staticmethod
    def predict_survival(sex: str, age: float, passenger_class: int) -> dict[str, bool]:
        factors = (sex == "female", age < 18, passenger_class == 1)
        return {"survives": sum(factors) >= 2}


if __name__ == "__main__":
    ExtractService.summarize_data()
