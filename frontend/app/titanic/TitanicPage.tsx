"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Ship } from "lucide-react";
import titanicHero from "@/assets/titanic-hero.jpg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { TitanicPassenger, TitanicSummary } from "@/lib/api-contract";
import { FeatureEngineering } from "./FeatureEngineering";

const DATA_SUMMARY = [
  { label: "학습 데이터", key: "train_count", unit: "명", href: "/titanic/training-data" },
  { label: "테스트 데이터", key: "test_count", unit: "명", href: "/titanic/test-data" },
  { label: "학습 데이터 생존자", key: "survivor_count", unit: "명", href: "/titanic/training-survivors" },
  { label: "학습 데이터 생존율", key: "survival_rate", unit: "%", href: null },
] as const satisfies readonly {
  label: string;
  key: Exclude<keyof TitanicSummary, "steps" | "model_accuracies">;
  unit: string;
  href: string | null;
}[];

const FIELD_CLASS =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function TitanicPage() {
  const [survives, setSurvives] = useState<boolean | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState("");
  const [summary, setSummary] = useState<TitanicSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");

  useEffect(() => {
    let active = true;
    api("/titanic")
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((error: unknown) => {
        if (active) {
          setSummaryError(error instanceof Error ? error.message : "타이타닉 데이터 요약을 불러오지 못했습니다.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function predict(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (predicting) return;
    const fields = new FormData(event.currentTarget);
    const sex = fields.get("sex");
    setPredictionError("");
    setSurvives(null);
    if (sex !== "female" && sex !== "male") {
      setPredictionError("성별을 선택해 주세요.");
      return;
    }

    const passenger: TitanicPassenger = {
      sex,
      age: Number(fields.get("age")),
      passenger_class: Number(fields.get("passenger_class")),
    };
    setPredicting(true);
    try {
      const prediction = await api("/titanic/predict", passenger);
      setSurvives(prediction.survives);
    } catch (error) {
      setPredictionError(error instanceof Error ? error.message : "예측 결과를 불러오지 못했습니다.");
    } finally {
      setPredicting(false);
    }
  }

  return (
    <main aria-labelledby="titanic-title" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-6 pt-3 pb-8">
      <section className="grid items-center gap-5 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground">
              <Ship className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 id="titanic-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
                타이타닉 생존자 예측
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Titanic · Machine Learning Project</p>
            </div>
          </div>
          {summary && (
            <ol aria-label="실습 단계" className="mt-5 grid grid-cols-2 gap-2.5 border-t pt-4 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
              {summary.steps.map((step, index) => (
                <li key={step} className="flex items-center gap-2 text-sm">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          )}
        </div>
        <Image
          src={titanicHero}
          alt="밤바다에서 기울어진 타이타닉호와 주변 구명정을 그린 그림"
          width={590}
          height={382}
          fetchPriority="high"
          loading="eager"
          className="mx-auto h-auto w-full max-w-sm rounded-xl md:mr-0"
        />
      </section>

      {summary ? (
        <dl aria-label="타이타닉 데이터 요약" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DATA_SUMMARY.map(({ label, key, unit, href }) => {
            const value = summary[key].toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + unit;

            return (
              <div key={key} className="rounded-xl border bg-card px-4 py-3 text-card-foreground">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                  {href ? (
                    <Link href={href} className="rounded-sm hover:underline focus-visible:outline-2">
                      {value}
                    </Link>
                  ) : value}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : summaryError ? (
        <p role="alert" className="text-sm text-destructive">{summaryError}</p>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">타이타닉 데이터 요약을 불러오는 중입니다.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="model-comparison" className="min-w-0 rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
          <h2 id="model-comparison" className="text-lg font-semibold">알고리즘 성능 비교</h2>
          <p className="mt-1 text-sm text-muted-foreground">정확도 · 예시 데이터</p>
          <ul className="mt-4 grid gap-3.5">
            {summary?.model_accuracies.map(({ name, accuracy }) => (
              <li key={name}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span>{name}</span>
                  <span className="font-medium tabular-nums">{accuracy}%</span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-sky-700 dark:bg-sky-400"
                    style={{ width: `${accuracy}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="survival-prediction" className="min-w-0 rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
          <h2 id="survival-prediction" className="text-lg font-semibold">나의 생존 가능성 예측</h2>
          <p className="mt-1 text-sm text-muted-foreground">내가 타이타닉에 탑승했다면?</p>
          <form onSubmit={predict} className="mt-4 grid gap-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                성별
                <select name="sex" defaultValue="female" className={FIELD_CLASS}>
                  <option value="female">여성</option>
                  <option value="male">남성</option>
                </select>
              </label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                나이
                <Input name="age" type="number" min={0} max={120} step="any" defaultValue={25} required className={FIELD_CLASS} />
              </label>
              <label className="grid min-w-0 gap-1.5 text-sm font-medium">
                객실 등급
                <select name="passenger_class" defaultValue="1" className={FIELD_CLASS}>
                  <option value="1">1등석</option>
                  <option value="2">2등석</option>
                  <option value="3">3등석</option>
                </select>
              </label>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={predicting}>
              {predicting ? "예측 중…" : "생존 예측하기"}
            </Button>
          </form>
          {predictionError && <p role="alert" className="mt-3 text-sm text-destructive">{predictionError}</p>}
          {survives !== null && (
            <div role="status" className="mt-3 rounded-lg border bg-muted/50 px-3 py-2.5 text-center">
              <p className="text-sm text-muted-foreground">예측 결과 예시</p>
              <p className={`mt-1 text-xl font-bold ${survives ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                {survives ? "생존" : "미생존"}
              </p>
            </div>
          )}
        </section>
      </div>

      <FeatureEngineering />
    </main>
  );
}
