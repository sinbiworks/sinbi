"use client";

import { useState } from "react";
import { RotateCcw, Send, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { AllocationOptimizationResponse, AllocationSettingsRequest, AllocationStrategyName } from "@/lib/api-contract";

const DEFAULT_SETTINGS: AllocationSettingsRequest = {
  year: 2027,
  target_count: 1000,
  min_per_district: 10,
  max_per_district: 150,
  strategy: "integer_programming",
};

const STRATEGIES: { value: AllocationStrategyName; label: string }[] = [
  { value: "equal", label: "균등 배분" },
  { value: "proportional", label: "비례 배분" },
  { value: "weighted", label: "가중치 배분" },
  { value: "greedy", label: "탐욕 알고리즘" },
  { value: "integer_programming", label: "정수계획법" },
];

const SLIDERS: { key: "target_count" | "min_per_district" | "max_per_district"; label: string; max: number; step: number }[] = [
  { key: "target_count", label: "신규 설치 목표(대)", max: 5000, step: 50 },
  { key: "min_per_district", label: "자치구별 최소(대)", max: 120, step: 1 },
  { key: "max_per_district", label: "자치구별 최대(대)", max: 200, step: 1 },
];

const strategyLabel = (value: AllocationStrategyName) => STRATEGIES.find((strategy) => strategy.value === value)?.label ?? value;

export function AllocationSettings() {
  const [settings, setSettings] = useState<AllocationSettingsRequest>(DEFAULT_SETTINGS);
  const [result, setResult] = useState<AllocationOptimizationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const update = (next: Partial<AllocationSettingsRequest>) => {
    setSettings((current) => ({ ...current, ...next }));
    setResult(null);
    setError(null);
  };

  const reset = () => {
    setSettings(DEFAULT_SETTINGS);
    setResult(null);
    setError(null);
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      setResult(await api("/seoul/allocation", settings));
    } catch (caught: unknown) {
      setResult(null);
      setError(caught instanceof Error ? caught.message : "배분 조건을 전송하지 못했습니다.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-labelledby="allocation-settings-title" className="rounded-2xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          <h4 id="allocation-settings-title" className="text-sm font-semibold">시뮬레이션 설정</h4>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">입력 예시</span>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            초기화
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={sending}
            onClick={send}
            className="bg-emerald-300 text-neutral-900 hover:bg-emerald-400"
          >
            <Send aria-hidden="true" />
            {sending ? "전송 중" : "전송"}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[5.5rem_repeat(3,minmax(0,1fr))_9rem] lg:items-end">
        <label className="grid gap-1.5 text-xs font-semibold">
          배분 연도
          <Input
            type="number"
            min={2025}
            max={2035}
            value={settings.year}
            onChange={(event) => update({ year: Number(event.target.value) })}
            className="h-9 text-xs"
          />
        </label>
        {SLIDERS.map((slider) => (
          <label key={slider.key} className="grid gap-2 text-xs font-semibold">
            <span className="flex justify-between gap-2">
              {slider.label}
              <span className="font-normal tabular-nums">{settings[slider.key].toLocaleString("ko-KR")}</span>
            </span>
            <input
              type="range"
              min={0}
              max={slider.max}
              step={slider.step}
              value={settings[slider.key]}
              onChange={(event) => update({ [slider.key]: Number(event.target.value) })}
              className="h-9 w-full cursor-pointer accent-emerald-300"
            />
          </label>
        ))}
        <label className="grid gap-1.5 text-xs font-semibold">
          배분 전략
          <select
            value={settings.strategy}
            onChange={(event) => {
              const strategy = STRATEGIES.find((option) => option.value === event.target.value);
              if (strategy) update({ strategy: strategy.value });
            }}
            className="h-9 cursor-pointer rounded-md border bg-transparent px-2 text-xs font-normal"
          >
            {STRATEGIES.map((strategy) => (
              <option key={strategy.value} value={strategy.value} className="bg-background">
                {strategy.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 border-t pt-3 text-[11px]">
        <p className="text-muted-foreground">서울 25개 구 · 입력값만 확인하며 아래 지도는 바뀌지 않습니다.</p>
        {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
        {result && (
          <div role="status" className="mt-3 grid gap-3">
            <p className="font-semibold">
              전송 완료 · {result.year}년 · {result.target_count.toLocaleString("ko-KR")}대 · 구별 {result.min_per_district}~
              {result.max_per_district}대 · {strategyLabel(result.strategy)}
            </p>
            <p>
              서울 전체 검거율 <span className="tabular-nums">{result.current_arrest_rate.toFixed(2)}%</span> →{" "}
              <span className="font-semibold text-emerald-500 tabular-nums">{result.expected_arrest_rate.toFixed(2)}%</span>{" "}
              <span className="text-muted-foreground">(모델 추정)</span>
            </p>
            <div className="max-h-72 overflow-auto rounded-xl border">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th scope="col" className="px-3 py-1.5 font-medium">자치구</th>
                    <th scope="col" className="px-3 py-1.5 text-right font-medium">신규 배분</th>
                    <th scope="col" className="px-3 py-1.5 text-right font-medium">기존 CCTV</th>
                    <th scope="col" className="px-3 py-1.5 text-right font-medium">검거율 현재 → 예상</th>
                  </tr>
                </thead>
                <tbody>
                  {result.allocations.map((allocation) => (
                    <tr key={allocation.district} className="border-t">
                      <td className="px-3 py-1.5">{allocation.district}</td>
                      <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                        {allocation.allocated_count.toLocaleString("ko-KR")}대
                      </td>
                      <td className="px-3 py-1.5 text-right text-muted-foreground tabular-nums">
                        {allocation.cctv_count.toLocaleString("ko-KR")}대
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums">
                        {allocation.current_arrest_rate.toFixed(2)}% → {allocation.expected_arrest_rate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-muted-foreground">
              예상 검거율은 &quot;신규 CCTV가 그 구의 미검거 사건을 전체 CCTV 중 신규 비율만큼 검거로 바꾼다&quot;는 가정으로 계산한 값입니다.
              05단계에서 CCTV 대수와 검거율은 뚜렷한 관계가 없었으므로 실제 효과는 따로 검증해야 합니다.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
