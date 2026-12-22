"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Menu, Ship, X } from "lucide-react";
import titanicHero from "@/assets/titanic-hero.webp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { TitanicPassenger, TitanicPreprocessResult, TitanicSummary } from "@/lib/api-contract";
import { FeatureEngineering } from "./FeatureEngineering";
import { ModelScoreChart } from "./ModelScoreChart";
import { PreprocessResult } from "./PreprocessResult";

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

type StepId = "exploration" | "diagnosis" | "result" | "model" | "prediction";

type TocStep = { id: StepId; number: string; label: string };

const TOC_GROUPS: { title: string; steps: TocStep[] }[] = [
  {
    title: "데이터 준비",
    steps: [
      { id: "exploration", number: "01", label: "데이터 탐색" },
      { id: "diagnosis", number: "02", label: "데이터 진단 및 전처리" },
      { id: "result", number: "03", label: "전처리 결과 (적용 후)" },
    ],
  },
  {
    title: "모델 학습과 예측",
    steps: [
      { id: "model", number: "04", label: "모델 학습" },
      { id: "prediction", number: "05", label: "생존 예측" },
    ],
  },
];

const STEP_TITLES: Record<StepId, string> = {
  exploration: "01 데이터 탐색",
  diagnosis: "02 데이터 진단 및 전처리",
  result: "03 전처리 결과 (적용 후)",
  model: "04 모델 학습",
  prediction: "05 생존 예측",
};

const FIELD_CLASS =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function TitanicPage() {
  const [tocOpen, setTocOpen] = useState(true);
  const [activeStep, setActiveStep] = useState<StepId>("exploration");
  const [survives, setSurvives] = useState<boolean | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState("");
  const [summary, setSummary] = useState<TitanicSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  // 03단계는 전처리 적용이 성공했을 때만 열린다.
  const [preprocessResult, setPreprocessResult] = useState<TitanicPreprocessResult | null>(null);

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

  function showPreprocessResult(result: TitanicPreprocessResult | null) {
    setPreprocessResult(result);
    if (result) setActiveStep("result");
  }

  const summaryStatus = summaryError ? (
    <p role="alert" className="text-sm text-destructive">{summaryError}</p>
  ) : (
    <p role="status" className="text-sm text-muted-foreground">타이타닉 데이터 요약을 불러오는 중입니다.</p>
  );

  return (
    <main aria-labelledby="titanic-title" className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 pt-4 pb-8 sm:px-6">
      <Image
        src={titanicHero}
        alt="쌍안경으로 바다 위 타이타닉호를 바라보는 신비와 구명튜브를 든 마스코트"
        sizes="(min-width: 1152px) 1104px, 100vw"
        placeholder="blur"
        fetchPriority="high"
        loading="eager"
        className="block aspect-video w-full rounded-2xl object-cover object-[center_30%] sm:aspect-[5/2]"
      />

      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          aria-expanded={tocOpen}
          aria-controls="titanic-contents"
          onClick={() => setTocOpen((open) => !open)}
          className="h-[42px] rounded-2xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/85"
        >
          {tocOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          {tocOpen ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>

      <nav
        id="titanic-contents"
        aria-label="타이타닉 목차"
        hidden={!tocOpen}
        className="mt-3 rounded-2xl border bg-card p-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {TOC_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-2 text-sm font-semibold">{group.title}</p>
              <ol>
                {group.steps.map((step) => (
                  <li key={step.number}>
                    <button
                      type="button"
                      disabled={step.id === "result" && !preprocessResult}
                      aria-current={step.id === activeStep ? "step" : undefined}
                      aria-controls={`titanic-step-${step.id}`}
                      onClick={() => setActiveStep(step.id)}
                      className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-2 text-sm text-muted-foreground hover:bg-neutral-100 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-muted-foreground aria-[current=step]:bg-neutral-200 aria-[current=step]:font-semibold aria-[current=step]:text-foreground sm:min-h-10 dark:hover:bg-neutral-700 dark:aria-[current=step]:bg-neutral-600"
                    >
                      <span className="tabular-nums">{step.number}</span>
                      {step.label}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </nav>

      <section className="mt-6 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-foreground">
              <Ship className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h1 id="titanic-title" className="text-xl font-bold sm:text-2xl">타이타닉 생존자 예측</h1>
              <p className="text-sm text-muted-foreground">Titanic · Machine Learning Project</p>
            </div>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">실습 프로젝트 01</span>
        </header>

        <div className="mt-5">
          <StepPanel id="exploration" activeStep={activeStep}>
            {summary ? (
              <dl aria-label="타이타닉 데이터 요약" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {DATA_SUMMARY.map(({ label, key, unit, href }) => {
                  const value = summary[key].toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + unit;

                  return (
                    <div key={key} className="rounded-2xl border bg-muted p-3">
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">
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
            ) : summaryStatus}
          </StepPanel>

          <StepPanel id="diagnosis" activeStep={activeStep}>
            <FeatureEngineering onApplied={showPreprocessResult} />
          </StepPanel>

          <StepPanel id="result" activeStep={activeStep}>
            {preprocessResult && <PreprocessResult result={preprocessResult} />}
          </StepPanel>

          <StepPanel id="model" activeStep={activeStep}>
            <ModelScoreChart />
          </StepPanel>

          <StepPanel id="prediction" activeStep={activeStep}>
            <h3 className="text-lg font-semibold">나의 생존 가능성 예측</h3>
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
          </StepPanel>
        </div>
      </section>
    </main>
  );
}

// 선택한 단계만 보이고, 나머지 단계는 숨긴 채 입력 상태를 유지한다.
function StepPanel({ id, activeStep, children }: { id: StepId; activeStep: StepId; children: ReactNode }) {
  const headingId = `titanic-step-${id}-title`;
  return (
    <section
      id={`titanic-step-${id}`}
      aria-labelledby={headingId}
      hidden={id !== activeStep}
      className="min-w-0 rounded-2xl border p-4"
    >
      <h2 id={headingId} className="mb-4 text-xl font-bold">{STEP_TITLES[id]}</h2>
      {children}
    </section>
  );
}
