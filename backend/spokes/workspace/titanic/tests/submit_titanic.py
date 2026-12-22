"""교차검증 점수가 가장 높은 전략으로 Kaggle 제출 파일(submission.csv)을 만든다.

실행: sinbi 폴더에서 `python backend/spokes/titanic/submit_titanic.py`
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from backend.spokes.workspace.titanic.app.use_cases.titanic_interactor import TitanicInteractor  # noqa: E402

OUTPUT_PATH = Path(__file__).resolve().parent / "submission.csv"


def main() -> None:
    service = TitanicInteractor()
    service.preprocess()

    scores = service.learning()
    for name, score in sorted(scores.items(), key=lambda item: item[1], reverse=True):
        print(f"{name}: {score:.4f}")

    best_name = max(scores, key=scores.get)
    best_strategy = next(strategy for strategy in service.strategies if strategy.name == best_name)
    service.modeling(best_strategy)
    service.postprocessing()
    rows = service.submit(OUTPUT_PATH)

    print(f"선택한 전략: {best_name} (교차검증 정확도 {scores[best_name]:.4f})")
    print(f"제출 파일: {OUTPUT_PATH} ({len(rows)}행)")


if __name__ == "__main__":
    main()
