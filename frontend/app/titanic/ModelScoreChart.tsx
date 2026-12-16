"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { TitanicModelScores } from "@/lib/api-contract";

const formatPercent = (value: number) => `${value.toFixed(2)}%`;

function ScoreBar({ label, accuracy, muted = false }: { label: string; accuracy: number; muted?: boolean }) {
  return (
    <li>
      <div className={`mb-1.5 flex items-center justify-between gap-2 text-sm ${muted ? "text-muted-foreground" : ""}`}>
        <span>{label}</span>
        <span className="tabular-nums">{formatPercent(accuracy)}</span>
      </div>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${muted ? "bg-muted-foreground/50" : "bg-foreground"}`}
          style={{ width: `${accuracy}%` }}
        />
      </div>
    </li>
  );
}

export function ModelScoreChart() {
  const [scores, setScores] = useState<TitanicModelScores | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api("/titanic/model-scores")
      .then((data) => {
        if (active) setScores(data);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "알고리즘별 정확도를 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section aria-labelledby="model-scores" className="min-w-0">
      <h3 id="model-scores" className="text-lg font-semibold">알고리즘별 정확도</h3>
      <p className="mt-1 text-sm text-muted-foreground">학습 데이터 5겹 교차검증 평균 정확도</p>
      {scores ? (
        <ol aria-labelledby="model-scores" className="mt-4 grid gap-3.5">
          {scores.model_scores.map(({ rank, name, accuracy }) => (
            <ScoreBar key={name} label={`${rank}. ${name}`} accuracy={accuracy} />
          ))}
          <ScoreBar label="기준선 (전원 사망으로 예측)" accuracy={scores.baseline_accuracy} muted />
        </ol>
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>
      ) : (
        <p role="status" className="mt-4 text-sm text-muted-foreground">알고리즘별 정확도를 계산하는 중입니다.</p>
      )}
    </section>
  );
}
