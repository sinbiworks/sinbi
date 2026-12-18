"use client";

import Image from "next/image";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDown, Braces, CalendarDays, FileText, Menu, Network, Sparkles, Workflow, X } from "lucide-react";
import sajuHero from "@/assets/saju-hero.webp";
import sinbisajuIcon from "@/assets/sinbisaju.png";
import { Button } from "@/components/ui/button";

const TOC_GROUPS = [
  {
    title: "입력과 만세력",
    steps: [
      { number: "01", label: "프로젝트 소개와 실행 흐름" },
      { number: "02", label: "양력 생년월일과 생시 입력" },
      { number: "03", label: "만세력과 데이터 전처리" },
    ],
  },
  {
    title: "규칙 분석과 설계",
    steps: [
      { number: "04", label: "음양오행과 규칙 설계" },
      { number: "05", label: "사주팔자와 십성 분석" },
      { number: "06", label: "프로젝트 아키텍처" },
    ],
  },
  {
    title: "설계와 AI 해석·배포",
    steps: [
      { number: "07", label: "추천 디자인 패턴" },
      { number: "08", label: "2027년 세운 분석과 Gemini 신년운세" },
      { number: "09", label: "PWA 설치와 배포" },
    ],
  },
];

const ALL_STEPS = TOC_GROUPS.flatMap((group) => group.steps);

const PROGRAM_FLOW: { icon: LucideIcon; title: string; description: string }[] = [
  { icon: CalendarDays, title: "Frontend · Next.js", description: "양력 생년월일과 생시 입력" },
  { icon: Workflow, title: "Backend · FastAPI", description: "만세력 계산 및 데이터 전처리" },
  { icon: Network, title: "Rule Engine", description: "사주팔자 · 오행 · 십성 · 2027년 세운 분석" },
  { icon: Braces, title: "JSON", description: "계산 결과를 구조화된 사주 분석 데이터로 정리" },
  { icon: Sparkles, title: "Gemini API · Free Tier", description: "규칙으로 계산한 결과를 자연어로 해석" },
  { icon: FileText, title: "2027년 신년운세 리포트", description: "총운 · 직업운 · 재물운 · 인간관계운 · 월별 운세" },
];

const TECH_STACK = [
  ["Frontend", "Next.js, TypeScript"],
  ["Backend", "Python, FastAPI"],
  ["Algorithm", "Rule-based Algorithm"],
  ["Knowledge Base", "JSON"],
  ["LLM", "Gemini API 무료 티어"],
  ["디자인 패턴", "Adapter, Builder, Strategy, Facade"],
  ["배포", "Vercel · PWA"],
];

export function SajuPage() {
  const [tocOpen, setTocOpen] = useState(false);
  const [activeStep, setActiveStep] = useState("01");

  return (
    <main aria-labelledby="saju-title" className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 pt-4 pb-8 sm:px-6">
      <Image
        src={sajuHero}
        alt="오행 문양 패를 바라보며 붓을 든 신비와 손을 흔드는 마스코트"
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
          aria-controls="saju-contents"
          onClick={() => setTocOpen((open) => !open)}
          className="h-[42px] rounded-2xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/85"
        >
          {tocOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          {tocOpen ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>

      <nav id="saju-contents" aria-label="사주팔자 목차" hidden={!tocOpen} className="mt-3 rounded-2xl border bg-card p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          {TOC_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-2 text-sm font-semibold">{group.title}</p>
              <ol>
                {group.steps.map((step) => (
                  <li key={step.number}>
                    <button
                      type="button"
                      aria-current={step.number === activeStep ? "step" : undefined}
                      aria-controls={`saju-step-${step.number}`}
                      onClick={() => setActiveStep(step.number)}
                      className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-2 text-left text-sm text-muted-foreground hover:bg-neutral-100 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground aria-[current=step]:bg-neutral-200 aria-[current=step]:font-semibold aria-[current=step]:text-foreground sm:min-h-10 dark:hover:bg-neutral-700 dark:aria-[current=step]:bg-neutral-600"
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
            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
              <Image src={sinbisajuIcon} alt="" width={40} height={40} className="size-10" />
            </span>
            <div>
              <h1 id="saju-title" className="text-xl font-bold sm:text-2xl">내 생년월일시에는 어떤 사주가 담겨 있을까?</h1>
              <p className="text-sm text-muted-foreground">Saju · Rule-Based AI Project</p>
            </div>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">실습 프로젝트 03</span>
        </header>

        <section
          id="saju-step-01"
          aria-labelledby="saju-step-01-title"
          hidden={activeStep !== "01"}
          className="mt-5 min-w-0"
        >
          <h2 id="saju-step-01-title" className="text-xl font-bold">01 프로젝트 소개와 실행 흐름</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            같은 날 태어나도 생시가 다르면 어떤 글자가 바뀔까요? 02에서 가상 생년월일시를 선택하고 05에서 사주팔자를 비교한 뒤 08에서 리포트를 확인하고 09에서 홈 화면에 설치해 보세요. 이 화면은 가상 생년월일시로 전통 명리 규칙과 AI의 역할을 구분하는 실습입니다.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
            <section aria-labelledby="saju-flow-title" className="rounded-2xl border p-4">
              <h3 id="saju-flow-title" className="font-bold">프로그램 실행 흐름</h3>
              <ol className="mt-3">
                {PROGRAM_FLOW.map(({ icon: Icon, title, description }, index) => (
                  <li key={title}>
                    {index > 0 && <ArrowDown className="mx-auto my-2 size-4 text-muted-foreground" aria-hidden="true" />}
                    <div className="flex items-start gap-3 rounded-xl px-2 py-2">
                      <Icon className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold">{title}</p>
                        <p className="text-sm text-muted-foreground">{description}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="saju-stack-title" className="self-start rounded-2xl border p-4">
              <h3 id="saju-stack-title" className="font-bold">최종 기술 스택</h3>
              <dl className="mt-3 text-sm">
                {TECH_STACK.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-3 border-b py-2.5 last:border-b-0">
                    <dt className="text-muted-foreground">{term}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </section>

        {ALL_STEPS.filter((step) => step.number !== "01").map((step) => (
          <section
            key={step.number}
            id={`saju-step-${step.number}`}
            aria-labelledby={`saju-step-${step.number}-title`}
            hidden={step.number !== activeStep}
            className="mt-5 min-w-0"
          >
            <h2 id={`saju-step-${step.number}-title`} className="text-xl font-bold">
              {step.number} {step.label}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">내용을 준비 중입니다.</p>
          </section>
        ))}
      </section>
    </main>
  );
}
