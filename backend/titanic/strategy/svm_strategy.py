from sklearn.svm import SVC

from backend.titanic.strategy.learning_strategy import LearningStrategy


class SVMStrategy(LearningStrategy):
    name = "SVM"

    def create_model(self):
        return SVC(kernel="rbf")
