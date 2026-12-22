"""TitanicInteractor 흐름을 전처리 → 학습(스코어링) → 후처리까지 검증한다. submit()은 범위 밖이다.

실행: sinbi 폴더에서 `python -m unittest backend.spokes.titanic.test_titanic -v`
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

from backend.spokes.workspace.titanic.app.use_cases.titanic_interactor import TitanicInteractor  # noqa: E402
from backend.spokes.workspace.titanic.domain.strategies.random_forest_strategy import RandomForestStrategy  # noqa: E402

TRAIN_COUNT = 891
TEST_COUNT = 418


class TestTitanicInteractor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.service = TitanicInteractor()
        cls.service.preprocess()

    def test_preprocess(self):
        service = self.service
        self.assertEqual(service.train.shape, (TRAIN_COUNT, len(TitanicInteractor.FEATURE_COLUMNS)))
        self.assertEqual(service.test.shape, (TEST_COUNT, len(TitanicInteractor.FEATURE_COLUMNS)))
        self.assertEqual(len(service.label), TRAIN_COUNT)
        self.assertEqual(len(service.test_ids), TEST_COUNT)
        self.assertFalse(service.train.isna().any().any())
        self.assertFalse(service.test.isna().any().any())
        self.assertTrue(set(service.label.unique()) <= {0, 1})

    def test_learning_scores_all_strategies(self):
        scores = self.service.learning()
        expected_names = {strategy.name for strategy in self.service.strategies}
        self.assertEqual(set(scores), expected_names)
        # 모두 '사망'으로 찍었을 때의 정확도(약 0.616)보다는 나아야 한다.
        baseline = float(self.service.label.value_counts(normalize=True).max())
        for name, score in scores.items():
            print(f"{name}: {score:.4f}")
            with self.subTest(strategy=name):
                self.assertGreater(score, baseline)
                self.assertLessEqual(score, 1.0)

    def test_learning_scores_selected_strategy(self):
        scores = self.service.learning(RandomForestStrategy())
        self.assertEqual(list(scores), ["RandomForest"])

    def test_postprocessing_without_strategy_fails(self):
        service = TitanicInteractor()
        service.preprocess()
        with self.assertRaises(RuntimeError):
            service.postprocessing()

    def test_postprocessing_predicts_test_set(self):
        service = TitanicInteractor()
        service.preprocess()
        service.modeling(RandomForestStrategy())
        predictions = service.postprocessing()

        self.assertEqual(len(predictions), TEST_COUNT)
        self.assertTrue(set(predictions) <= {0, 1})
        self.assertIs(service.predictions, predictions)
        self.assertIsNotNone(service.estimator)


if __name__ == "__main__":
    unittest.main()
