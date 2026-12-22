import type { TitanicPreprocessResult } from "@/lib/api-contract";
import { HANDLING_OPTIONS } from "./FeatureEngineering";

const HANDLING_LABELS = new Map(HANDLING_OPTIONS.map((option) => [option.value, option.label]));

const formatNumber = (value: number) => value.toLocaleString("ko-KR");

function formatChange(before: number | null, after: number | null) {
  if (before === null) return "해당 없음";
  if (after === null) return `${formatNumber(before)}개 → 다시 세지 않음`;
  return `${formatNumber(before)}개 → ${formatNumber(after)}개`;
}

export function PreprocessResult({ result }: { result: TitanicPreprocessResult }) {
  const summary = [
    { label: "원본 행 수", value: `${formatNumber(result.row_count_before)}행` },
    { label: "전처리 후 행 수", value: `${formatNumber(result.row_count_after)}행` },
    { label: "피처 열 수", value: `${formatNumber(result.column_count)}개` },
    { label: "남은 결측치", value: `${formatNumber(result.missing_count_after)}개` },
  ];
  const { preview } = result;

  return (
    <div className="grid min-w-0 gap-8">
      <section aria-labelledby="preprocess-summary" className="min-w-0">
        <h3 id="preprocess-summary" className="text-lg font-semibold">전처리 요약</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          02단계에서 고른 피처와 처리 방법을 학습 데이터에 적용한 결과 · 피처 열 수는 생존 여부(Survived) 제외
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {summary.map(({ label, value }) => (
            <div key={label} className="rounded-2xl border bg-muted p-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{value}</dd>
            </div>
          ))}
        </dl>
        {result.excluded_features.length > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            제외한 피처: {result.excluded_features.map((feature) => `${feature.label}(${feature.name})`).join(", ")}
          </p>
        )}
      </section>

      <section aria-labelledby="preprocess-features" className="min-w-0">
        <h3 id="preprocess-features" className="text-lg font-semibold">피처별 처리 결과</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          결측치·아웃라이어는 적용 전 → 적용 후 · 아웃라이어는 02단계와 같은 IQR 1.5배 경계로 다시 셈
        </p>
        <div className="mt-4 overflow-x-auto rounded-lg border">
          <table aria-labelledby="preprocess-features" className="w-full min-w-[52rem] table-fixed text-sm">
            <colgroup>
              <col />
              <col className="w-40" />
              <col className="w-36" />
              <col className="w-44" />
              <col className="w-56" />
            </colgroup>
            <thead className="bg-muted">
              <tr>
                {["피처", "처리 방법", "결측치", "아웃라이어", "결과 열"].map((header) => (
                  <th key={header} scope="col" className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.feature_results.map((feature) => {
                const columns = feature.result_columns;
                const columnText = columns.length > 3
                  ? `${columns.slice(0, 2).join(", ")} 외 ${formatNumber(columns.length - 2)}개`
                  : columns.join(", ");
                return (
                  <tr key={feature.name} className="border-t">
                    <th scope="row" className="truncate px-3 py-2 text-left font-medium">
                      {feature.label}({feature.name})
                    </th>
                    <td className="px-3 py-2 whitespace-nowrap">{HANDLING_LABELS.get(feature.handling)}</td>
                    <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                      {formatChange(feature.missing_before, feature.missing_after)}
                    </td>
                    <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                      {formatChange(feature.outlier_before, feature.outlier_after)}
                    </td>
                    <td className="truncate px-3 py-2" title={columns.join(", ")}>{columnText}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="preprocess-preview" className="min-w-0">
        <h3 id="preprocess-preview" className="text-lg font-semibold">처리 후 데이터 미리보기</h3>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          상위 {formatNumber(preview.rows.length)}행 · 전체 {formatNumber(preview.column_total)}열 중{" "}
          {formatNumber(preview.columns.length)}열 표시 · 빈 칸은 결측치
        </p>
        <div className="mt-4 overflow-x-auto rounded-lg border">
          <table aria-labelledby="preprocess-preview" className="text-sm">
            <thead className="bg-muted">
              <tr>
                {preview.columns.map((column) => (
                  <th key={column} scope="col" className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-t">
                  {row.map((value, columnIndex) => (
                    <td key={preview.columns[columnIndex]} className="px-3 py-2 tabular-nums whitespace-nowrap">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
