"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { isTitanicHandling } from "@/lib/api-contract";
import type { TitanicDerivedFeature, TitanicFeature, TitanicHandling, TitanicPreprocessResult } from "@/lib/api-contract";

const DATA_TYPE_LABELS: Record<TitanicFeature["data_type"], string> = {
  integer: "정수",
  float: "실수",
  string: "문자열",
};

const SCALE_LABELS: Record<TitanicFeature["scale"], string> = {
  nominal: "명목",
  ordinal: "서열",
  interval: "등간",
  ratio: "비율",
};

const isNumeric = (feature: TitanicFeature) => feature.data_type !== "string";

// 파생 피처를 뽑을 수 있는 원본 피처 (Name → Title, Cabin → Deck, Ticket → TicketGroupSize)
const EXTRACTABLE_FEATURES = ["Name", "Cabin", "Ticket"];

export const HANDLING_OPTIONS: { value: TitanicHandling; label: string; applies: (feature: TitanicFeature) => boolean }[] = [
  { value: "keep", label: "그대로 사용", applies: () => true },
  { value: "fill_mean", label: "결측치 평균 대체", applies: (f) => f.missing_count > 0 && isNumeric(f) },
  { value: "fill_median", label: "결측치 중앙값 대체", applies: (f) => f.missing_count > 0 && isNumeric(f) },
  { value: "fill_mode", label: "결측치 최빈값 대체", applies: (f) => f.missing_count > 0 },
  { value: "drop_missing_rows", label: "결측 행 삭제", applies: (f) => f.missing_count > 0 },
  { value: "remove_outliers", label: "이상치 제거", applies: (f) => (f.outlier_count ?? 0) > 0 },
  { value: "clip_outliers", label: "이상치 경계값 대체", applies: (f) => (f.outlier_count ?? 0) > 0 },
  { value: "binning", label: "구간화", applies: isNumeric },
  { value: "standardize", label: "표준화", applies: isNumeric },
  { value: "label_encode", label: "라벨 인코딩", applies: (f) => f.data_type === "string" },
  { value: "one_hot_encode", label: "원-핫 인코딩", applies: (f) => f.scale === "nominal" || f.scale === "ordinal" },
  { value: "extract", label: "파생 피처 추출", applies: (f) => EXTRACTABLE_FEATURES.includes(f.name) },
];

const HEADERS = ["사용", "피처", "데이터 타입", "스케일", "결측치", "아웃라이어", "처리 방법"];

// 호칭·나이대·운임 밴드처럼 사람이 정하는 파생 피처의 처리 방법
const DERIVED_METHOD_OPTIONS = [
  { value: "existing_criteria", label: "기존 기준 적용" },
  { value: "label_encode", label: "라벨 인코딩" },
  { value: "one_hot_encode", label: "원-핫 인코딩" },
];

const CELL_SELECT_CLASS =
  "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

type FeatureLists = { features: TitanicFeature[]; derived_features: TitanicDerivedFeature[] };

export function FeatureEngineering({ onApplied }: { onApplied: (result: TitanicPreprocessResult | null) => void }) {
  const [lists, setLists] = useState<FeatureLists | null>(null);
  const [error, setError] = useState("");
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [handlings, setHandlings] = useState<Record<string, TitanicHandling>>({});
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api("/titanic/features"), api("/titanic/derived-features")])
      .then(([features, derived_features]) => {
        if (active) setLists({ features, derived_features });
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "피처 정보를 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  function toggle(name: string, used: boolean) {
    setExcluded((current) => {
      const next = new Set(current);
      if (used) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function handle(name: string, handling: string) {
    if (!isTitanicHandling(handling)) return;
    setHandlings((current) => ({ ...current, [name]: handling }));
  }

  // 사용하는 피처와 처리 방법을 백엔드로 보내고, 성공했을 때만 03단계 결과를 연다.
  async function apply() {
    if (!lists || applying) return;
    const used = lists.features.filter((feature) => !excluded.has(feature.name));
    const unselected = used.filter((feature) => !handlings[feature.name]);
    setApplyError("");
    if (used.length === 0) {
      setApplyError("사용할 피처를 하나 이상 선택해 주세요.");
      onApplied(null);
      return;
    }
    if (unselected.length > 0) {
      setApplyError(`처리 방법을 선택하지 않은 피처가 있습니다: ${unselected.map((feature) => feature.label).join(", ")}`);
      onApplied(null);
      return;
    }

    setApplying(true);
    try {
      const result = await api("/titanic/preprocess", {
        features: used.map((feature) => ({ name: feature.name, handling: handlings[feature.name] })),
      });
      onApplied(result);
    } catch (caught) {
      setApplyError(caught instanceof Error ? caught.message : "전처리를 적용하지 못했습니다.");
      onApplied(null);
    } finally {
      setApplying(false);
    }
  }

  const totalCount = lists ? lists.features.length : 0;

  return (
    <section aria-labelledby="feature-engineering" className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 id="feature-engineering" className="text-lg font-semibold">피처 엔지니어링</h3>
          <p className="mt-1 text-sm text-muted-foreground">학습 데이터 기준 · 아웃라이어는 IQR 1.5배 기준</p>
        </div>
        {lists && (
          <p className="text-sm text-muted-foreground tabular-nums">
            사용 피처 {totalCount - excluded.size} / {totalCount}
          </p>
        )}
      </div>

      {lists ? (
        <>
          <FeatureTable
            labelledBy="feature-engineering"
            features={lists.features}
            excluded={excluded}
            handlings={handlings}
            onToggle={toggle}
            onHandle={handle}
          />
          <DerivedFeatureTable features={lists.derived_features} />

          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            {applyError && <p role="alert" className="text-sm text-destructive">{applyError}</p>}
            <Button type="button" onClick={apply} disabled={applying}>
              {applying ? "적용 중…" : "전처리 적용"}
            </Button>
          </div>
        </>
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>
      ) : (
        <p role="status" className="mt-4 text-sm text-muted-foreground">피처 정보를 불러오는 중입니다.</p>
      )}
    </section>
  );
}

// 두 표의 열 너비를 맞춰 같은 구조로 보이게 한다.
function FeatureTableShell({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border">
      <table aria-labelledby={labelledBy} className="w-full min-w-[52rem] table-fixed text-sm">
        <colgroup>
          <col className="w-14" />
          <col />
          <col className="w-32" />
          <col className="w-32" />
          <col className="w-20" />
          <col className="w-24" />
          <col className="w-52" />
        </colgroup>
        <thead className="bg-muted">
          <tr>
            {HEADERS.map((header) => (
              <th key={header} scope="col" className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function FeatureRow({
  feature,
  used,
  onToggle,
  missing,
  outlier,
  handling,
}: {
  feature: Pick<TitanicFeature, "name" | "label" | "data_type" | "scale">;
  used: boolean;
  onToggle: (checked: boolean) => void;
  missing: string;
  outlier: string;
  handling: ReactNode;
}) {
  return (
    <tr className={`border-t ${used ? "" : "text-muted-foreground"}`}>
      <td className="px-3 py-2">
        <input
          type="checkbox"
          checked={used}
          onChange={(event) => onToggle(event.target.checked)}
          aria-label={`${feature.label} 사용`}
          className="size-4 accent-sky-700 dark:accent-sky-400"
        />
      </td>
      <th scope="row" className="truncate px-3 py-2 text-left font-medium">
        {feature.label}({feature.name})
      </th>
      <td className="px-3 py-2 whitespace-nowrap">
        {DATA_TYPE_LABELS[feature.data_type]}({feature.data_type})
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        {SCALE_LABELS[feature.scale]}({feature.scale})
      </td>
      <td className="px-3 py-2 tabular-nums whitespace-nowrap">{missing}</td>
      <td className="px-3 py-2 tabular-nums whitespace-nowrap">{outlier}</td>
      <td className="px-3 py-2">{handling}</td>
    </tr>
  );
}

function formatCount(count: number) {
  return count > 0 ? `${count.toLocaleString("ko-KR")}개` : "없음";
}

function FeatureTable({
  labelledBy,
  features,
  excluded,
  handlings,
  onToggle,
  onHandle,
}: {
  labelledBy: string;
  features: TitanicFeature[];
  excluded: ReadonlySet<string>;
  handlings: Record<string, TitanicHandling>;
  onToggle: (name: string, used: boolean) => void;
  onHandle: (name: string, handling: string) => void;
}) {
  return (
    <FeatureTableShell labelledBy={labelledBy}>
      {features.map((feature) => {
        const used = !excluded.has(feature.name);
        return (
          <FeatureRow
            key={feature.name}
            feature={feature}
            used={used}
            onToggle={(checked) => onToggle(feature.name, checked)}
            missing={formatCount(feature.missing_count)}
            outlier={feature.outlier_count === null ? "해당 없음" : formatCount(feature.outlier_count)}
            handling={
              <select
                value={handlings[feature.name] ?? ""}
                onChange={(event) => onHandle(feature.name, event.target.value)}
                disabled={!used}
                aria-label={`${feature.label} 처리 방법`}
                className={CELL_SELECT_CLASS}
              >
                <option value="" disabled>처리 방법 선택</option>
                {HANDLING_OPTIONS.filter((option) => option.applies(feature)).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            }
          />
        );
      })}
    </FeatureTableShell>
  );
}

function DerivedFeatureTable({ features }: { features: TitanicDerivedFeature[] }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [methods, setMethods] = useState<Record<string, string>>({});

  function toggle(name: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(name);
      else next.delete(name);
      return next;
    });
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h4 id="derived-features" className="text-lg font-semibold">파생 피처</h4>
          <p className="mt-1 text-sm text-muted-foreground">연습용 선택입니다. 전처리 결과에는 반영되지 않습니다.</p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          사용 피처 {selected.size} / {features.length}
        </p>
      </div>
      <FeatureTableShell labelledBy="derived-features">
        {features.map((feature) => {
          const used = selected.has(feature.name);
          return (
            <FeatureRow
              key={feature.name}
              feature={feature}
              used={used}
              onToggle={(checked) => toggle(feature.name, checked)}
              missing="—"
              outlier="—"
              handling={
                feature.method ?? (
                  <select
                    value={methods[feature.name] ?? ""}
                    onChange={(event) => setMethods((current) => ({ ...current, [feature.name]: event.target.value }))}
                    disabled={!used}
                    aria-label={`${feature.label} 처리 방법`}
                    className={CELL_SELECT_CLASS}
                  >
                    <option value="" disabled>처리 방법 선택</option>
                    {DERIVED_METHOD_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                )
              }
            />
          );
        })}
      </FeatureTableShell>
    </div>
  );
}
