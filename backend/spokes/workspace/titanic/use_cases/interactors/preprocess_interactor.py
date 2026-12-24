import statistics

import pandas as pd

from ...domain.titanic_error import TitanicError
from ..ports.titanic_input_port import PreprocessUseCase
from .extract_interactor import FEATURE_DEFINITIONS, ExtractInteractor

TARGET_COLUMN = "Survived"
PREVIEW_ROW_COUNT = 10
PREVIEW_COLUMN_LIMIT = 40
BIN_COUNT = 5
# 행을 지우는 처리. 02단계 진단값(원본 891행 기준)으로 한꺼번에 거른 뒤 열 변환을 한다.
ROW_FILTER_HANDLINGS = {"drop_missing_rows", "remove_outliers"}
NUMERIC_HANDLINGS = {"fill_mean", "fill_median", "remove_outliers", "clip_outliers", "binning", "standardize"}
STRING_HANDLINGS = {"label_encode", "extract"}
# 열 이름과 의미가 그대로라 같은 IQR 경계로 아웃라이어를 다시 셀 수 있는 처리
SAME_SCALE_HANDLINGS = {"keep", "fill_mean", "fill_median", "fill_mode", "drop_missing_rows", "remove_outliers", "clip_outliers"}
# 파생 피처 추출: 원본 피처 → 만들 파생 피처 (02단계 파생 피처 표와 같은 이름)
EXTRACTED_FEATURES = {"Name": "Title", "Cabin": "Deck", "Ticket": "TicketGroupSize"}
LABELS = {name: label for name, label, _ in FEATURE_DEFINITIONS}


class PreprocessInteractor(PreprocessUseCase):
    """02단계에서 고른 피처·처리 방법을 학습 데이터(train.csv)에 적용한 결과를 만든다."""

    def __init__(self):
        pass

    def preprocess(self, selections: list[tuple[str, str]]) -> dict:
        summaries = {feature["name"]: feature for feature in ExtractInteractor().summarize_features()}
        PreprocessInteractor._validate(selections, summaries)

        original = PreprocessInteractor._load_frame(summaries)
        fences = {
            name: PreprocessInteractor._iqr_fences(original[name])
            for name, _ in selections
            if summaries[name]["data_type"] != "string"
        }

        keep_rows = pd.Series(True, index=original.index)
        for name, handling in selections:
            if handling == "drop_missing_rows":
                keep_rows &= original[name].notna()
            elif handling == "remove_outliers":
                low, high = fences[name]
                keep_rows &= original[name].isna() | original[name].between(low, high)
        frame = original[keep_rows].reset_index(drop=True)
        if frame.empty:
            raise TitanicError("unprocessable", "선택한 처리로 남는 행이 없습니다. 결측 행 삭제·이상치 제거를 줄여 주세요.")

        result_columns: list[pd.Series] = [frame[TARGET_COLUMN]]
        feature_results = []
        for name, handling in selections:
            transformed = PreprocessInteractor._transform(name, handling, frame[name], fences.get(name))
            result_columns.extend(transformed)
            same_scale = handling in SAME_SCALE_HANDLINGS and summaries[name]["outlier_count"] is not None
            feature_results.append({
                "name": name,
                "label": LABELS[name],
                "handling": handling,
                "missing_before": summaries[name]["missing_count"],
                "missing_after": int(sum(column.isna().sum() for column in transformed)),
                "outlier_before": summaries[name]["outlier_count"],
                "outlier_after": PreprocessInteractor._count_outliers(transformed[0], fences[name]) if same_scale else None,
                "result_columns": [str(column.name) for column in transformed],
            })

        result = pd.concat(result_columns, axis=1)
        used = {name for name, _ in selections}
        preview_columns = list(result.columns[:PREVIEW_COLUMN_LIMIT])
        return {
            "row_count_before": len(original),
            "row_count_after": len(result),
            "column_count": len(result.columns) - 1,
            "missing_count_after": int(result.drop(columns=TARGET_COLUMN).isna().sum().sum()),
            "excluded_features": [
                {"name": name, "label": label} for name, label, _ in FEATURE_DEFINITIONS if name not in used
            ],
            "feature_results": feature_results,
            "preview": {
                "column_total": len(result.columns),
                "columns": [str(column) for column in preview_columns],
                "rows": [
                    [PreprocessInteractor._format(value) for value in row]
                    for row in result[preview_columns].head(PREVIEW_ROW_COUNT).itertuples(index=False)
                ],
            },
        }

    @staticmethod
    def _validate(selections: list[tuple[str, str]], summaries: dict[str, dict]) -> None:
        names = [name for name, _ in selections]
        if not names:
            raise TitanicError("unprocessable", "사용할 피처를 하나 이상 선택해 주세요.")
        if len(set(names)) != len(names):
            raise TitanicError("unprocessable", "같은 피처가 두 번 들어 있습니다.")
        for name, handling in selections:
            summary = summaries[name]
            label = f"{summary['label']}({name})"
            if handling in NUMERIC_HANDLINGS and summary["data_type"] == "string":
                raise TitanicError("unprocessable", f"{label}: 문자열 피처에는 이 처리 방법을 쓸 수 없습니다.")
            if handling in STRING_HANDLINGS and summary["data_type"] != "string":
                raise TitanicError("unprocessable", f"{label}: 숫자 피처에는 이 처리 방법을 쓸 수 없습니다.")
            if handling == "extract" and name not in EXTRACTED_FEATURES:
                raise TitanicError("unprocessable", f"{label}: 추출할 파생 피처가 없습니다. 이름·객실 번호·승선권 번호만 추출할 수 있습니다.")

    @staticmethod
    def _load_frame(summaries: dict[str, dict]) -> pd.DataFrame:
        frame = pd.DataFrame(ExtractInteractor.extract_train_data()).replace(r"^\s*$", pd.NA, regex=True)
        for name, summary in summaries.items():
            if summary["data_type"] == "string":
                frame[name] = frame[name].str.strip()
            else:
                frame[name] = pd.to_numeric(frame[name])
        frame[TARGET_COLUMN] = pd.to_numeric(frame[TARGET_COLUMN])
        return frame

    @staticmethod
    def _iqr_fences(series: pd.Series) -> tuple[float, float]:
        # 02단계 진단(ExtractInteractor.summarize_features)과 같은 IQR 1.5배 경계
        q1, _, q3 = statistics.quantiles(series.dropna().astype(float), n=4, method="inclusive")
        fence = (q3 - q1) * 1.5
        return q1 - fence, q3 + fence

    @staticmethod
    def _count_outliers(series: pd.Series, fences: tuple[float, float]) -> int:
        low, high = fences
        values = series.dropna()
        return int(((values < low) | (values > high)).sum())

    @staticmethod
    def _transform(name: str, handling: str, series: pd.Series, fences: tuple[float, float] | None) -> list[pd.Series]:
        """한 피처에 처리 방법을 적용해 결과 열 목록을 돌려준다. 통계는 행 필터 후의 학습 데이터에서 구한다."""
        if handling in {"keep", "drop_missing_rows", "remove_outliers"}:
            return [series]
        if handling == "fill_mean":
            return [series.fillna(round(series.mean(), 4))]
        if handling == "fill_median":
            return [series.fillna(series.median())]
        if handling == "fill_mode":
            modes = series.mode()
            return [series.fillna(modes.iloc[0]) if not modes.empty else series]
        if handling == "clip_outliers" and fences is not None:
            return [series.clip(*fences)]
        if handling == "binning":
            try:
                bins = pd.qcut(series, BIN_COUNT, labels=False, duplicates="drop")
            except ValueError as error:
                raise TitanicError("unprocessable", f"{LABELS[name]}({name}): 값이 한 가지뿐이라 구간화할 수 없습니다.") from error
            return [bins.astype("Int64")]
        if handling == "standardize":
            deviation = series.std(ddof=0)
            if not deviation:
                raise TitanicError("unprocessable", f"{LABELS[name]}({name}): 값이 모두 같아 표준화할 수 없습니다.")
            return [((series - series.mean()) / deviation).round(4)]
        if handling == "label_encode":
            categories = sorted(series.dropna().unique())
            return [series.map({value: code for code, value in enumerate(categories)}).astype("Int64")]
        if handling == "one_hot_encode":
            return [column for _, column in pd.get_dummies(series, prefix=name, dtype=int).items()]
        if handling == "extract":
            return [PreprocessInteractor._extract(name, series)]
        raise TitanicError("unprocessable", f"알 수 없는 처리 방법입니다: {handling}")

    @staticmethod
    def _extract(name: str, series: pd.Series) -> pd.Series:
        derived = EXTRACTED_FEATURES[name]
        if name == "Name":
            # 쉼표와 마침표 사이의 호칭 (TitanicEntity.encode_title과 같은 기준)
            values = series.str.extract(r",\s*([^.]+)\.", expand=False).str.strip()
        elif name == "Cabin":
            values = series.str[0]
        else:
            values = series.map(series.value_counts()).astype("Int64")
        return values.rename(derived)

    @staticmethod
    def _format(value: object) -> str:
        if value is None or value is pd.NA or (isinstance(value, float) and pd.isna(value)):
            return ""
        if isinstance(value, float):
            return f"{value:g}" if value.is_integer() else f"{round(value, 4)}"
        return str(value)
