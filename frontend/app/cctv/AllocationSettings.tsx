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

type AllocationSettingsProps = {
  result: AllocationOptimizationResponse | null;
  onResult: (result: AllocationOptimizationResponse | null) => void;
};

export function AllocationSettings({ result, onResult }: AllocationSettingsProps) {
  const [settings, setSettings] = useState<AllocationSettingsRequest>(DEFAULT_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const update = (next: Partial<AllocationSettingsRequest>) => {
    setSettings((current) => ({ ...current, ...next }));
    setError(null);
  };

  const reset = () => {
    setSettings(DEFAULT_SETTINGS);
    setError(null);
    onResult(null);
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      onResult(await api("/seoul/allocation", settings));
    } catch (caught: unknown) {
      onResult(null);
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

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[5.5rem_repeat(3,minmax(0,1fr))_9rem] lg:items-start">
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
          <div key={slider.key} className="grid gap-1.5 text-xs font-semibold">
            <label htmlFor={`allocation-${slider.key}`}>{slider.label}</label>
            <input
              type="range"
              min={0}
              max={slider.max}
              step={slider.step}
              value={settings[slider.key]}
              aria-label={`${slider.label} 슬라이더`}
              onChange={(event) => update({ [slider.key]: Number(event.target.value) })}
              className="h-9 w-full cursor-pointer accent-emerald-300"
            />
            <Input
              id={`allocation-${slider.key}`}
              type="number"
              min={0}
              max={slider.max}
              value={settings[slider.key]}
              onChange={(event) => update({ [slider.key]: Number(event.target.value) })}
              className="h-8 text-xs font-normal"
            />
          </div>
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
        <p className="text-muted-foreground">
          서울 25개 구 · 전송하면 예상 검거율이 가장 높아지도록 구별 신규 CCTV를 배분해 아래 표와 지도에 표시합니다. 검거율 효과는
          &quot;신규 CCTV가 그 구의 미검거 사건을 전체 CCTV 중 신규 비율만큼 검거로 바꾼다&quot;고 가정한 추정치입니다.
        </p>
        {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
        {result && (
          <div role="status" className="mt-4 grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p>
                {result.year}년 · <span className="font-semibold">{strategyLabel(result.strategy)}</span> ·{" "}
                {result.target_count.toLocaleString("ko-KR")}대 (구별 {result.min_per_district}~{result.max_per_district}대)
              </p>
              <p>
                서울 예상 검거율 <span className="tabular-nums">{result.current_arrest_rate.toFixed(2)}%</span> →{" "}
                <span className="font-semibold tabular-nums">{result.expected_arrest_rate.toFixed(2)}%</span>{" "}
                <span className="text-muted-foreground tabular-nums">
                  (+{(result.expected_arrest_rate - result.current_arrest_rate).toFixed(2)}%p)
                </span>
              </p>
            </div>
            <div className="max-h-72 overflow-auto rounded-xl border">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">순위</th>
                    <th scope="col" className="px-3 py-2 font-medium">자치구</th>
                    <th scope="col" className="px-3 py-2 font-medium">현재 CCTV</th>
                    <th scope="col" className="px-3 py-2 font-medium">신규 배분</th>
                    <th scope="col" className="px-3 py-2 font-medium">예상 검거율</th>
                  </tr>
                </thead>
                <tbody>
                  {result.allocations.map((allocation, index) => (
                    <tr key={allocation.district} className="border-t">
                      <td className="px-3 py-1.5 tabular-nums">{index + 1}</td>
                      <td className="px-3 py-1.5">{allocation.district}</td>
                      <td className="px-3 py-1.5 tabular-nums">{allocation.cctv_count.toLocaleString("ko-KR")}대</td>
                      <td className="px-3 py-1.5 tabular-nums">+{allocation.allocated_count.toLocaleString("ko-KR")}대</td>
                      <td className="px-3 py-1.5 tabular-nums">
                        {allocation.current_arrest_rate.toFixed(2)}% → {allocation.expected_arrest_rate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
