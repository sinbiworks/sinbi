from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
CRIME_CSV_PATH = DATA_DIR / "crime.csv"
CCTV_XLSX_PATH = DATA_DIR / "cctv.xlsx"
POPULATION_CSV_PATH = DATA_DIR / "population.csv"
# 프론트 /cctv 페이지 05단계가 public/cctv의 그래프를 그대로 보여준다.
CHART_DIR = Path(__file__).resolve().parents[5] / "frontend" / "public" / "cctv"
BASE_YEAR = "2021"
DISTRICT_COUNT = 25
SEED = 0
FONT_FAMILY = "Malgun Gothic"


class AnalysisInteractor:
    def __init__(self):
        pass

    @staticmethod
    def load_district_frame() -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
        """2021년 범죄 발생·검거(구×유형)와 구별 발생·검거·CCTV·인구·파생 지표를 만든다."""
        crime = pd.read_csv(CRIME_CSV_PATH).iloc[1:]  # 2번째 줄은 영문 열 이름
        crime = crime[crime["기준년"] == BASE_YEAR].copy()
        for column in ["발생(건)", "검거(건)"]:
            crime[column] = pd.to_numeric(crime[column])
        occurrence = crime.pivot(index="시군구", columns="범죄별", values="발생(건)")
        arrest = crime.pivot(index="시군구", columns="범죄별", values="검거(건)")

        cctv = pd.read_excel(CCTV_XLSX_PATH, header=2)
        cctv = cctv[cctv["구분"].notna() & (cctv["구분"] != "계")]
        cctv_count = cctv.set_index("구분")[f"{BASE_YEAR}년"].astype(float)

        population = pd.read_csv(POPULATION_CSV_PATH).iloc[1:]
        population = population[(population["통계연도"] == BASE_YEAR) & (population["구명"] != "계")]
        population_count = pd.to_numeric(population.set_index("구명")["인구수"])

        district = (
            pd.DataFrame({"occurrence": occurrence.sum(axis=1), "arrest": arrest.sum(axis=1)})
            .join(cctv_count.rename("cctv"), how="inner")
            .join(population_count.rename("population"), how="inner")
        )
        if len(district) != DISTRICT_COUNT or district.isna().any().any():
            raise ValueError(f"{BASE_YEAR}년 병합 결과가 {DISTRICT_COUNT}개 구가 아니거나 빈 값이 있습니다.")

        district["cctv_density"] = district["cctv"] / district["population"] * 1_000
        district["occurrence_rate"] = district["occurrence"] / district["population"] * 10_000
        district["arrest_rate"] = district["arrest"] / district["occurrence"] * 100
        return occurrence, arrest, district

    @staticmethod
    def _save(figure: plt.Figure, name: str) -> Path:
        path = CHART_DIR / name
        figure.savefig(path, dpi=130, bbox_inches="tight", facecolor="white")
        plt.close(figure)
        return path

    @staticmethod
    def _annotate_r(x: pd.Series, y: pd.Series, **_: object) -> None:
        plt.gca().annotate(f"r = {x.corr(y):+.2f}", xy=(0.05, 0.9), xycoords="axes fraction", fontsize=9)

    @staticmethod
    def _scatter_pair(district: pd.DataFrame, pairs: list[tuple[str, str, str, str]], name: str) -> Path:
        figure, axes = plt.subplots(1, len(pairs), figsize=(4.2 * len(pairs), 3.6))
        for ax, (x, y, x_label, y_label) in zip(axes, pairs):
            sns.regplot(data=district, x=x, y=y, ax=ax, seed=SEED, scatter_kws={"s": 18})
            ax.set_xlabel(x_label)
            ax.set_ylabel(y_label)
            ax.annotate(f"r = {district[x].corr(district[y]):+.2f}", xy=(0.05, 0.9), xycoords="axes fraction", fontsize=10)
        figure.tight_layout()
        return AnalysisInteractor._save(figure, name)

    @staticmethod
    def save_charts() -> list[Path]:
        """05 자치구별 지표 비교에 쓰는 산점도 4개와 히트맵 2개를 PNG로 저장한다."""
        CHART_DIR.mkdir(parents=True, exist_ok=True)
        sns.set_theme(style="ticks", font=FONT_FAMILY, rc={"axes.unicode_minus": False})
        occurrence, arrest, district = AnalysisInteractor.load_district_frame()
        occurrence_index = occurrence / occurrence.max()
        paths = []

        grid = sns.PairGrid(occurrence_index[["강도", "살인", "폭력"]], height=2.2)
        grid.map_diag(sns.histplot, bins=6)
        grid.map_offdiag(sns.regplot, seed=SEED, scatter_kws={"s": 14})
        grid.map_offdiag(AnalysisInteractor._annotate_r)
        paths.append(AnalysisInteractor._save(grid.figure, "crime_type_pairplot.png"))

        paths.append(AnalysisInteractor._scatter_pair(district, [
            ("population", "occurrence", "인구 (명)", "5대 범죄 발생 (건)"),
            ("cctv", "occurrence", "CCTV (대)", "5대 범죄 발생 (건)"),
        ], "population_cctv_occurrence.png"))
        paths.append(AnalysisInteractor._scatter_pair(district, [
            ("population", "arrest_rate", "인구 (명)", "검거율 (%)"),
            ("cctv", "arrest_rate", "CCTV (대)", "검거율 (%)"),
        ], "population_cctv_arrest_rate.png"))
        paths.append(AnalysisInteractor._scatter_pair(district, [
            ("cctv", "occurrence", "CCTV (대)", "발생 (건)"),
            ("cctv_density", "occurrence_rate", "인구 1천 명당 CCTV (대)", "인구 1만 명당 발생 (건)"),
        ], "population_adjustment.png"))

        # 검거율은 100%를 넘는 값도 그대로 표시하고 색만 100에서 자른다.
        arrest_rate = (arrest / occurrence * 100).loc[district["arrest_rate"].sort_values(ascending=False).index]
        figure, ax = plt.subplots(figsize=(7, 9))
        sns.heatmap(arrest_rate, annot=True, fmt=".1f", vmin=0, vmax=100, cmap="rocket",
                    linewidths=0.5, cbar_kws={"label": "검거율 (%)"}, ax=ax)
        ax.set_xlabel("")
        ax.set_ylabel("")
        paths.append(AnalysisInteractor._save(figure, "arrest_rate_heatmap.png"))

        index_sorted = occurrence_index.loc[occurrence_index.mean(axis=1).sort_values(ascending=False).index]
        figure, ax = plt.subplots(figsize=(7, 9))
        sns.heatmap(index_sorted, annot=True, fmt=".2f", vmin=0, vmax=1, cmap="rocket_r",
                    linewidths=0.5, cbar_kws={"label": "발생 지수"}, ax=ax)
        ax.set_xlabel("")
        ax.set_ylabel("")
        paths.append(AnalysisInteractor._save(figure, "occurrence_index_heatmap.png"))
        return paths


if __name__ == "__main__":
    for chart_path in AnalysisInteractor.save_charts():
        print(f"저장 완료: {chart_path}")
