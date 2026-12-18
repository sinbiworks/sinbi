"use client";

import Image from "next/image";
import { useState } from "react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDown,
  ArrowRight,
  Bell,
  Camera,
  Cctv,
  ChartBar,
  Code,
  ChartLine,
  Folder,
  GitFork,
  HandHeart,
  HardHat,
  Layers,
  ListChecks,
  Menu,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import cctvHero from "@/assets/cctv-hero.webp";
import { Button } from "@/components/ui/button";
import type { AllocationOptimizationResponse } from "@/lib/api-contract";
import { AllocationSettings } from "./AllocationSettings";
import { CrimeMap } from "./CrimeMap";

type TocStep = { number: string; label: string };

const TOC_GROUPS: { title: string; steps: TocStep[] }[] = [
  {
    title: "데이터 준비",
    steps: [
      { number: "01", label: "데이터 수집" },
      { number: "02", label: "데이터 탐색" },
      { number: "03", label: "Geocoding API 실습 (선택)" },
    ],
  },
  {
    title: "데이터 분석 및 설계",
    steps: [
      { number: "04", label: "데이터 진단 및 전처리" },
      { number: "05", label: "자치구별 지표 비교" },
      { number: "06", label: "프로젝트 아키텍처" },
    ],
  },
  {
    title: "최적화 및 시각화",
    steps: [
      { number: "07", label: "추천 디자인 패턴" },
      { number: "08", label: "Strategy 패턴에 추가할 최적화 알고리즘" },
      { number: "09", label: "Folium 지도 시각화" },
    ],
  },
];

const ALL_STEPS = TOC_GROUPS.flatMap((group) => group.steps);

type DataSource = {
  icon: LucideIcon;
  category: string;
  title: string;
  description: string;
  tags: string[];
  href: string;
};

const DATA_SOURCES: DataSource[] = [
  {
    icon: HardHat,
    category: "안전",
    title: "서울시 5대 범죄 발생현황 통계",
    description: "서울시 자치구별로 살인·강도·강간·절도·폭력의 발생 건수와 검거 건수를 연도별로 비교할 수 있습니다.",
    tags: ["5대 범죄", "발생·검거", "연도별"],
    href: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/613.do",
  },
  {
    icon: ChartLine,
    category: "일반행정",
    title: "서울시 자치구별 CCTV 설치현황",
    description: "서울시 각 자치구에 범죄 예방과 수사를 위해 설치한 방범용 CCTV 대수를 확인할 수 있습니다.",
    tags: ["방범용 CCTV", "자치구별", "설치 대수"],
    href: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/20077.do",
  },
  {
    icon: HandHeart,
    category: "인구/가구",
    title: "서울시 주민등록 세대 및 인구 통계",
    description: "자치구별 세대 수와 성별 인구를 연도별로 확인하고, 인구 대비 CCTV 설치 대수를 계산해 보세요.",
    tags: ["세대 수", "성별 인구", "자치구별"],
    href: "https://data.seoul.go.kr/bsp/wgs/dataView/data300View/109.do",
  },
];

const DATA_FILES = [
  { data: "범죄", basis: "2021년", file: "crime.csv" },
  { data: "CCTV", basis: "2021년 누적", file: "cctv.xlsx" },
  { data: "인구", basis: "2021년", file: "population.csv" },
];

const SOURCE_NODES = [
  { icon: ShieldAlert, name: "Crime", label: "범죄 현황" },
  { icon: Camera, name: "CCTV", label: "설치 현황" },
  { icon: Users, name: "Population", label: "등록인구" },
];

const ANALYSIS_METRICS = ["범죄 발생률", "범죄 검거율", "인구 대비 CCTV 비율", "CCTV와 범죄의 상관관계"];

type DataProfile = {
  icon: LucideIcon;
  name: string;
  label: string;
  rows: [string, string][];
  note: string;
  total: string;
};

const DATA_PROFILES: DataProfile[] = [
  {
    icon: ShieldAlert,
    name: "Crime",
    label: "범죄 현황",
    rows: [
      ["기간", "2014~2021년"],
      ["크기", "1,000행 × 5열"],
      ["행 구분 기준", "기준년 · 시군구 · 범죄별"],
      ["주요 수치", "발생(건), 검거(건)"],
      ["결측값", "발생 1개 · 검거 2개"],
      ["중복 행", "0행"],
    ],
    note: "2021년 125행을 자치구별로 묶어 5개 범죄 유형의 발생 건수와 검거 건수를 각각 더합니다.",
    total: "발생 80,445건 · 검거 58,012건",
  },
  {
    icon: Camera,
    name: "CCTV",
    label: "설치 현황",
    rows: [
      ["기간", "2015~2025년"],
      ["크기", "25행 × 13열"],
      ["행 구분 기준", "구분(자치구)"],
      ["주요 수치", "연도별 누적 설치 대수"],
      ["결측값", "없음"],
      ["중복 행", "0행"],
    ],
    note: "서울시 합계인 '계' 행을 제외한 25개 구의 자료입니다. 매년 누적한 값이므로 2021년 열만 사용합니다.",
    total: "누적 74,408대",
  },
  {
    icon: Users,
    name: "Population",
    label: "등록인구",
    rows: [
      ["기간", "1991~2025년"],
      ["크기", "898행 × 7열"],
      ["행 구분 기준", "통계연도 · 구명"],
      ["주요 수치", "세대수, 인구수, 남녀 인구수"],
      ["결측값", "없음"],
      ["중복 행", "0행"],
    ],
    note: "2021년 26행에서 서울시 합계인 '계'를 빼고 25개 구의 인구수를 사용합니다. 남녀 인구수의 합과 대조해 보세요.",
    total: "등록인구 9,736,027명",
  },
];

function DataExploration() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <h3 className="text-lg font-bold">최종 프로젝트 데이터 분석 구조</h3>
        <figure aria-label="데이터 분석 흐름도" className="mt-3 rounded-2xl border p-4 text-center">
          <ul className="grid gap-3 sm:grid-cols-3">
            {SOURCE_NODES.map(({ icon: Icon, name, label }) => (
              <li key={name} className="rounded-xl bg-blue-50 px-3 py-4 dark:bg-blue-950/40">
                <Icon className="mx-auto size-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <p className="mt-2 font-semibold">{name}</p>
                <p className="text-sm text-muted-foreground">{label}</p>
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="mx-[16.7%] hidden h-4 border-x border-b border-muted-foreground/50 sm:block" />
          <ArrowDown className="mx-auto mt-1 size-4 text-muted-foreground" aria-hidden="true" />

          <p className="mt-2 font-semibold">Data Preprocessing</p>
          <p className="text-sm text-muted-foreground">컬럼 정리 · 자치구 이름 통일 · 결측치 처리</p>
          <ArrowDown className="mx-auto my-3 size-4 text-muted-foreground" aria-hidden="true" />

          <div className="rounded-xl bg-muted px-3 py-4">
            <p className="font-semibold">Data Merge</p>
            <p className="text-sm text-muted-foreground">자치구를 공통 키로 병합</p>
            <code className="mt-2 inline-block max-w-full overflow-x-auto rounded bg-background px-2 py-1 font-mono text-xs whitespace-nowrap">
              pd.merge(crime, cctv, on=&quot;district&quot;).merge(population, on=&quot;district&quot;)
            </code>
          </div>
          <ArrowDown className="mx-auto my-3 size-4 text-muted-foreground" aria-hidden="true" />

          <div className="rounded-xl bg-emerald-50 px-3 py-4 dark:bg-emerald-950/40">
            <p className="font-semibold">서울시 범죄 데이터 분석</p>
            <p className="text-sm text-muted-foreground">25개 자치구 통합 데이터</p>
          </div>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {ANALYSIS_METRICS.map((metric) => (
              <li key={metric} className="rounded-xl border px-3 py-2 text-sm">{metric}</li>
            ))}
          </ul>
        </figure>
        <p className="mt-3 text-sm text-muted-foreground">
          같은 연도의 자료를 고른 뒤 자치구 이름을 맞추고 각 자료를 자치구당 한 행으로 정리합니다. 자치구명(district)으로 병합한 뒤 25개 구가 한 번씩 나오는지 확인하세요.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          <strong className="text-foreground">해석할 때 주의하세요.</strong> 공식 범죄 통계는 경찰관서 주소지를 기준으로 자치구를 분류하므로 실제 사건 발생지와 다를 수 있습니다. CCTV 설치 대수와 범죄 발생률 사이에 상관관계가 있어도 인과관계를 단정할 수 없습니다.
        </p>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-bold">데이터별 프로파일링</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          범죄 자료는 2021년까지 있어 세 파일의 공통 기간 중 가장 최근인 2021년을 사용합니다. 지역 열에 자치구가 있으면 04로, 경찰서 이름만 있다면 03으로 이동하세요.
        </p>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {DATA_PROFILES.map(({ icon: Icon, name, label, rows, note, total }) => (
            <li key={name} className="flex flex-col rounded-2xl border p-4">
              <h4 className="flex items-center gap-2 font-semibold">
                <Icon className="size-4" aria-hidden="true" />
                {name} · {label}
              </h4>
              <dl className="mt-3 text-sm">
                {rows.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-3 border-b py-2">
                    <dt className="text-muted-foreground">{term}</dt>
                    <dd className="text-right">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 flex-1 text-sm text-muted-foreground">{note}</p>
              <div className="mt-4 rounded-xl bg-muted px-3 py-2">
                <p className="text-xs text-muted-foreground">2021년 서울시 합계</p>
                <p className="text-sm font-semibold tabular-nums">{total}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const GEOCODING_FIELDS = [
  ["경찰서 명칭", "서울강남경찰서"],
  ["주소", "강남구 테헤란로114길 11"],
  ["위도", "37.5094352"],
  ["경도", "127.0669578"],
  ["자치구", "강남구"],
];

const GEOCODING_TOOLS = [
  ["Google Geocoding API", "경찰서 이름으로 주소와 위도·경도 조회"],
  ["Reverse Geocoding", "위도·경도로 자치구 확인"],
  ["Pandas", "경찰서별 자료를 자치구별로 집계"],
  ["Folium", "분석 결과를 지도에 시각화"],
];

const ANALYSIS_FLOW = [
  { stage: "Extract", description: "범죄·CCTV·인구 자료 수집" },
  { stage: "Preprocessing", description: "원본 데이터 전처리" },
  { stage: "Geocoding", description: "Google Maps API로 경찰서 위치 조회", highlight: true },
  { stage: "Aggregation", description: "경찰서별 데이터를 자치구별로 집계", highlight: true },
  { stage: "Integration", description: "자치구명으로 세 자료 병합" },
  { stage: "Analysis", description: "통계 및 상관관계 분석" },
  { stage: "Optimization", description: "2027년 CCTV 최적 배분" },
  { stage: "Visualization", description: "Folium 지도와 분석 결과 출력" },
];

function KeyValueTable({ headers, rows }: { headers: [string, string]; rows: string[][] }) {
  return (
    <div className="overflow-hidden rounded-2xl border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted">
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col" className="px-3 py-2 font-medium">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, value]) => (
            <tr key={key} className="border-t">
              <td className="px-3 py-2">{key}</td>
              <td className="px-3 py-2 tabular-nums">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GeocodingPractice() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <p className="text-sm text-muted-foreground">
          경찰서별 범죄 자료에 경찰서 이름만 있다면 먼저 주소를 찾고 자치구를 확인합니다. 주소를 위도와 경도로 바꾸는 과정을{" "}
          <strong className="text-foreground">지오코딩(Geocoding)</strong>이라고 합니다. 이번 자료에는 이미 자치구가 있으므로 위치 조회를 건너뛰고 04에서 전처리를 진행해도 됩니다.
        </p>
        <h3 className="mt-6 text-lg font-bold">1. 경찰서 위치 조회 결과와 사용 기술</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <KeyValueTable headers={["데이터", "예시"]} rows={GEOCODING_FIELDS} />
          <KeyValueTable headers={["기술", "역할"]} rows={GEOCODING_TOOLS} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">예시는 police_station.csv에 저장한 실제 조회 결과입니다.</p>
      </div>

      <div>
        <h3 className="text-lg font-bold">2. 경찰서별 자료의 분석 흐름</h3>
        <ol className="mt-3 rounded-2xl border p-4">
          {ANALYSIS_FLOW.map(({ stage, description, highlight }, index) => (
            <li key={stage}>
              {index > 0 && <ArrowDown className="mx-auto my-1 size-4 text-muted-foreground" aria-hidden="true" />}
              <div
                className={`grid grid-cols-[8rem_1fr] items-center gap-3 rounded-xl px-3 py-2 text-sm sm:grid-cols-[1fr_2fr] ${highlight ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : ""}`}
              >
                <span className="font-semibold">{stage}</span>
                <span>{description}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <aside aria-labelledby="cctv-geocoding-check" className="rounded-2xl border p-4 text-sm sm:p-5">
        <h3 id="cctv-geocoding-check" className="text-lg font-bold">3. 실습 전 확인할 사항</h3>
        <p className="mt-3 text-muted-foreground">
          <strong className="text-foreground">집계 기준</strong> ·{" "}
          <a
            href="https://data.seoul.go.kr/bsp/wgs/dataView/data300View/613.do"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            서울시 5대 범죄 통계
          </a>
          는 경찰관서 주소지 기준으로 자치구를 분류합니다. 경찰서 좌표를 실제 사건 발생 위치로 해석하지 마세요. 외부 API를 연결하는 방법은 06의 Adapter 설계에서 살펴봅니다.
        </p>
        <p className="mt-2 text-muted-foreground">
          <strong className="text-foreground">API 호출 없음</strong> · 이 화면은 Google Maps API를 호출하지 않습니다. 경찰서 위치는 백엔드에서 미리 조회해 police_station.csv에 저장한 결과를 사용합니다.
        </p>
        <p className="mt-2 text-muted-foreground">
          실제 호출에는 결제 설정이 필요합니다. Google Geocoding API는 월 10,000건까지 무료이고, 초과하면 비용이 발생합니다. 실행 전에{" "}
          <a
            href="https://developers.google.com/maps/billing-and-pricing/pricing"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            공식 요금표
          </a>
          와 남은 사용량을 확인하세요.
        </p>
      </aside>
    </div>
  );
}

const DIAGNOSIS_SUMMARY = [
  ["공통 기준연도", "2021년"],
  ["병합 결과", "25개 구"],
  ["누락된 구", "0개"],
  ["중복된 구", "0개"],
];

const ROW_SCOPE = [
  { data: "범죄", rows: "125행", column: "시군구", method: "자치구별 5개 범죄 유형을 열로 펼치고 발생·검거 건수를 구분합니다." },
  { data: "CCTV", rows: "25행", column: "구분", method: "'계'와 하단 주석을 제외하고 2021년 누적 설치 대수만 남깁니다." },
  { data: "인구", rows: "26행", column: "구명", method: "서울시 합계 '계'를 빼고 자치구별 인구수 25개를 남깁니다." },
];

const MERGE_EXAMPLE = [
  ["발생", "4,714건"],
  ["검거", "3,266건"],
  ["CCTV", "2,520대"],
  ["인구", "663,965명"],
];

const COMPARISON_METRICS = [
  { name: "CCTV 밀도", formula: "설치 대수 ÷ 인구 × 1,000", example: "송파구 · 인구 1천 명당 3.80대" },
  { name: "범죄 발생률", formula: "발생 건수 ÷ 인구 × 10,000", example: "송파구 · 인구 1만 명당 71.00건" },
  { name: "전체 검거율", formula: "검거 건수 합 ÷ 발생 건수 합 × 100", example: "송파구 · 3,266 ÷ 4,714 × 100 ≈ 69.28%" },
  { name: "유형별 발생 지수", formula: "발생 건수 ÷ 해당 유형의 25개 구 최댓값", example: "송파구 · 강도 7건 ÷ 25건 = 0.28" },
];

function DataDiagnosis() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {DIAGNOSIS_SUMMARY.map(([term, value]) => (
          <div key={term} className="rounded-2xl border p-3">
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="text-lg font-bold">1. 자료마다 한 행이 뜻하는 범위 맞추기</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          02의 세 파일에서 공통으로 제공하는 가장 최근 연도인 2021년을 선택합니다. 범죄 자료를 그대로 병합하면 같은 구의 인구와 CCTV 대수가 다섯 번씩 반복됩니다. 먼저 자치구당 한 행으로 정리하세요.
        </p>
        <div className="mt-3 overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-muted">
              <tr>
                {["자료", "대상", "지역 열", "처리 방법"].map((header) => (
                  <th key={header} scope="col" className="px-3 py-2 font-medium">{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROW_SCOPE.map(({ data, rows, column, method }) => (
                <tr key={data} className="border-t">
                  <td className="px-3 py-2">{data}</td>
                  <td className="px-3 py-2 tabular-nums">{rows}</td>
                  <td className="px-3 py-2">{column}</td>
                  <td className="px-3 py-2">{method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold">2. 병합 전에 결측과 중복 확인하기</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          세 자료의 지역 열을 district로 통일하고 양끝 공백을 지웁니다. 숫자에 쉼표가 있으면 제거한 뒤 숫자형으로 변환합니다. 빈칸은 0건과 구분하고, 같은 구와 범죄 유형이 두 번 나오면 원본을 확인합니다.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          전체 범죄 자료에서 발견한 빈칸 3개는 2017년과 2020년에 있습니다. 2021년에는 25개 구 모두 5개 유형의 발생·검거 건수가 있어 값을 대체하지 않았습니다.
        </p>
        <div className="mt-3 rounded-2xl border p-4">
          <p className="font-semibold">병합 예시 · 송파구</p>
          <p className="mt-2 text-sm text-muted-foreground">
            강간·강제추행 247건 + 강도 7건 + 살인 3건 + 절도 2,024건 + 폭력 2,433건
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MERGE_EXAMPLE.map(([term, value]) => (
              <div key={term}>
                <dt className="text-sm text-muted-foreground">{term}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold">3. 05에서 비교할 지표 만들기</h3>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {COMPARISON_METRICS.map(({ name, formula, example }) => (
            <li key={name} className="rounded-2xl border p-4 text-sm">
              <p className="font-semibold">{name}</p>
              <p className="mt-1">{formula}</p>
              <p className="mt-1 text-muted-foreground tabular-nums">{example}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          발생 지수는 범죄 유형별 규모 차이를 줄이기 위한 값입니다. 인구를 반영한 발생률과 구분하세요. 검거율은 발생 건수가 0이면 계산하지 않고, 100%를 넘더라도 원래 값을 보존합니다.
        </p>
      </div>
    </div>
  );
}

type ChartTab = { id: string; label: string; caption: string; src: string; width: number; height: number; alt: string };

const CORRELATION_TABS: ChartTab[] = [
  {
    id: "crime-types",
    label: "범죄 유형 간 관계",
    caption: "강도·살인·폭력의 발생 지수를 비교합니다. 대각선은 구별 지수의 분포이고 나머지는 두 유형의 관계입니다. 강도와 폭력의 상관계수는 +0.78입니다.",
    src: "/cctv/crime_type_pairplot.png",
    width: 844,
    height: 838,
    alt: "강도·살인·폭력 발생 지수의 산점도 행렬. 강도-살인 r=+0.63, 강도-폭력 r=+0.78, 살인-폭력 r=+0.68",
  },
  {
    id: "occurrence",
    label: "인구·CCTV와 발생",
    caption: "인구와 CCTV 대수가 많은 구일수록 5대 범죄 발생 건수도 많습니다. 인구와 발생의 상관계수는 +0.68, CCTV와 발생은 +0.61입니다.",
    src: "/cctv/population_cctv_occurrence.png",
    width: 1074,
    height: 448,
    alt: "인구와 발생 건수(r=+0.68), CCTV 대수와 발생 건수(r=+0.61)의 산점도",
  },
  {
    id: "arrest-rate",
    label: "인구·CCTV와 검거율",
    caption: "검거율은 인구(-0.36), CCTV 대수(-0.21)와 약한 음의 관계입니다. CCTV가 많다고 검거율이 높아지는 모습은 보이지 않습니다.",
    src: "/cctv/population_cctv_arrest_rate.png",
    width: 1073,
    height: 448,
    alt: "인구와 검거율(r=-0.36), CCTV 대수와 검거율(r=-0.21)의 산점도",
  },
  {
    id: "adjustment",
    label: "인구 보정 전후",
    caption: "왼쪽은 CCTV 대수와 발생 건수, 오른쪽은 인구로 나눈 CCTV 밀도와 발생률입니다. 보정 뒤에도 상관계수는 +0.61에서 +0.66으로 비슷합니다.",
    src: "/cctv/population_adjustment.png",
    width: 1074,
    height: 442,
    alt: "보정 전 CCTV-발생(r=+0.61)과 보정 후 CCTV 밀도-발생률(r=+0.66)의 산점도",
  },
];

const HEATMAP_TABS: ChartTab[] = [
  {
    id: "arrest-heatmap",
    label: "유형별 검거율",
    caption: "전체 검거율 순으로 정렬했습니다. 단위는 %이며 색상은 100%에서 가장 밝아집니다. 100%를 넘는 8개 셀도 수치는 그대로 표시합니다.",
    src: "/cctv/arrest_rate_heatmap.png",
    width: 848,
    height: 972,
    alt: "25개 구 × 5개 범죄 유형의 검거율 히트맵",
  },
  {
    id: "index-heatmap",
    label: "유형별 발생 지수",
    caption: "다섯 유형 발생 지수의 평균 순으로 정렬했습니다. 1은 해당 유형에서 발생 건수가 가장 많은 구입니다.",
    src: "/cctv/occurrence_index_heatmap.png",
    width: 841,
    height: 972,
    alt: "25개 구 × 5개 범죄 유형의 발생 지수 히트맵",
  },
];

function ChartTabs({ tabs, label }: { tabs: ChartTab[]; label: string }) {
  const [activeId, setActiveId] = useState(tabs[0].id);
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  return (
    <div className="mt-3">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === active.id}
            onClick={() => setActiveId(tab.id)}
            className="cursor-pointer rounded-lg border px-3 py-1.5 text-sm hover:bg-accent aria-selected:border-emerald-700 aria-selected:bg-emerald-700 aria-selected:text-white"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={active.label} className="mt-3 rounded-2xl border p-4">
        <p className="text-sm text-muted-foreground">{active.caption}</p>
        <a href={active.src} target="_blank" rel="noopener noreferrer" className="mx-auto mt-3 block max-w-2xl rounded-xl bg-white p-3">
          <Image src={active.src} alt={active.alt} width={active.width} height={active.height} className="h-auto w-full" />
        </a>
        <p className="mt-2 text-center text-xs text-muted-foreground">그래프를 선택하면 새 탭에서 확대할 수 있습니다.</p>
      </div>
    </div>
  );
}

function DistrictComparison() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <h3 className="text-lg font-bold">1. 산점도로 상관관계 읽기</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          04에서 정리한 2021년 서울 25개 구를 비교합니다. 점 하나는 자치구 한 곳, 선은 선형 회귀선, 음영은 회귀선의 95% 신뢰구간입니다.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          피어슨 상관계수 r이 +1에 가까우면 두 값이 함께 커지고, -1에 가까우면 한 값이 커질 때 다른 값은 작아지는 경향이 있습니다. 0에 가까울수록 선형 관계가 약합니다.
        </p>
        <ChartTabs tabs={CORRELATION_TABS} label="상관관계 그래프" />
        <p className="mt-3 text-sm text-muted-foreground">
          <strong className="text-foreground">상관관계와 인과관계</strong> · 사건이 많은 곳에 CCTV를 더 설치했을 수도 있습니다. 한 해의 상관계수만으로 설치 효과를 판단할 수 없습니다. 설치 전후의 변화와 유동인구 등 다른 요인을 함께 살펴보세요.
        </p>
      </div>

      <div>
        <h3 className="text-lg font-bold">2. 히트맵으로 25개 구 비교하기</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          행은 자치구, 열은 범죄 유형입니다. 같은 열을 위아래로 읽고 두 화면에서 구별 순서가 어떻게 달라지는지 확인하세요.
        </p>
        <ChartTabs tabs={HEATMAP_TABS} label="히트맵" />
        <p className="mt-3 text-sm text-muted-foreground">
          <strong className="text-foreground">종로구의 485.3%는 왜 나올까요?</strong> 강간·강제추행 발생 156건에 검거 757건을 나눈 값입니다.{" "}
          <a
            href="https://data.seoul.go.kr/bsp/wgs/dataView/data300View/613.do"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            서울시 통계
          </a>
          는 경찰관서 주소지 기준이며 서울지방경찰청의 검거 건수도 종로구에 포함됩니다. 이 비율을 개별 사건의 해결 확률로 해석하지 마세요.
        </p>
      </div>

      <aside aria-labelledby="cctv-priority-title" className="rounded-2xl border p-4 text-sm sm:p-5">
        <h3 id="cctv-priority-title" className="font-semibold">어떤 구에 먼저 배분할까요?</h3>
        <p className="mt-2 text-muted-foreground">
          인구 대비 발생률 40%, CCTV 부족도 30%, 인구수 20%, 검거율 보완 필요도 10%로 가중치를 정해 봅시다. 각 지표의 최솟값을 0, 최댓값을 1로 맞추고, CCTV 밀도와 검거율은 낮을수록 점수가 높도록 1에서 뺍니다.
        </p>
        <p className="mt-1 text-muted-foreground">
          각 점수에 가중치를 곱해 더한 값이 구별 수요 점수입니다. 가중치는 실습용 가정입니다. 비중을 바꾸면 어느 구의 우선순위가 달라질까요?
        </p>
      </aside>

      <p className="text-xs text-muted-foreground">자료는 01의 서울시 공개 파일을 사용해 2021년 기준으로 그렸습니다.</p>
    </div>
  );
}

const BACKEND_TREE: { folder: string; files: string[] }[] = [
  { folder: "builder", files: ["allocation_builder.py"] },
  {
    folder: "strategy",
    files: [
      "allocation_strategy.py",
      "equal_strategy.py",
      "proportional_strategy.py",
      "weighted_strategy.py",
      "greedy_strategy.py",
      "integer_programming_strategy.py",
    ],
  },
  { folder: "handler", files: ["allocation_handler.py", "budget_handler.py", "constraint_handler.py", "fairness_handler.py"] },
  { folder: "model", files: ["seoul_model.py", "allocation_request.py", "allocation_result.py"] },
  { folder: "service", files: ["analysis_service.py", "allocation_service.py", "seoul_service.py"] },
  { folder: "controller", files: ["seoul_controller.py"] },
];

const FACADE_PARTS = [
  { icon: SlidersHorizontal, name: "Builder", role: "배분 조건 구성", description: "05의 치안 수요 점수와 총 1,000대, 구별 10~150대 조건을 묶습니다." },
  { icon: GitFork, name: "Strategy", role: "배분 알고리즘 실행", description: "균등 배분이나 인구 비례 배분 등 선택한 방식으로 구별 대수를 계산합니다." },
  { icon: ListChecks, name: "Handler", role: "제약조건 검증", description: "배분안이 예산과 자치구별 제한, 형평성 기준을 충족하는지 확인합니다." },
];

const ADAPTER_TREE = `backend/seoul/
├── adapter/
│   ├── geocoding_adapter.py
│   └── google_maps_adapter.py
└── service/
    ├── extract_service.py
    ├── preprocessing_service.py
    ├── geocoding_service.py
    ├── aggregation_service.py
    └── visualization_service.py`;

function ProjectArchitecture() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <section aria-labelledby="cctv-tree-title" className="rounded-2xl border p-4">
          <h3 id="cctv-tree-title" className="flex items-center gap-2 font-semibold">
            <Folder className="size-4" aria-hidden="true" />
            백엔드 폴더 설계안
          </h3>
          <div className="mt-3 font-mono text-sm">
            <p className="font-semibold">backend/seoul/</p>
            <ul className="mt-1 grid gap-1">
              {BACKEND_TREE.map(({ folder, files }) => (
                <li key={folder} className="pl-3">
                  <p className="font-semibold">▾ {folder}/</p>
                  <ul className="ml-2 border-l pl-4 text-xs text-muted-foreground">
                    {files.map((file) => (
                      <li key={file} className="py-0.5">{file}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="cctv-flow-title" className="rounded-2xl border p-4">
          <h3 id="cctv-flow-title" className="flex items-center gap-2 font-semibold">
            <Layers className="size-4" aria-hidden="true" />
            호출 흐름
          </h3>
          <div className="mt-3 text-center">
            <p className="rounded-xl bg-muted px-3 py-2.5 font-medium">Next.js</p>
            <ArrowDown className="mx-auto my-2 size-4 text-muted-foreground" aria-hidden="true" />
            <div className="rounded-xl border px-3 py-2.5">
              <p className="font-medium">SeoulController</p>
              <p className="text-sm text-muted-foreground">API 요청 및 응답</p>
            </div>
            <ArrowDown className="mx-auto my-2 size-4 text-muted-foreground" aria-hidden="true" />
            <div className="rounded-xl bg-emerald-50 px-3 py-2.5 dark:bg-emerald-950/40">
              <p className="font-medium text-emerald-800 dark:text-emerald-300">SeoulService · Facade</p>
              <p className="text-sm">하나의 요청을 받아 조건 구성부터 결과 검증까지 조율합니다.</p>
            </div>
          </div>
          <ol className="mt-3 ml-4 grid gap-3 border-l pl-4">
            {FACADE_PARTS.map(({ icon: Icon, name, role, description }) => (
              <li key={name} className="rounded-xl border px-3 py-2.5 text-sm">
                <p className="flex items-center gap-2">
                  <Icon className="size-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span className="font-semibold">{name}</span>
                  <span className="text-muted-foreground">{role}</span>
                </p>
                <p className="mt-1 text-muted-foreground">{description}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="cctv-adapter-title" className="rounded-2xl border p-4">
        <h3 id="cctv-adapter-title" className="font-semibold">03 선택 실습을 연결할 때 · Adapter</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <pre className="overflow-x-auto rounded-xl bg-neutral-900 p-4 font-mono text-xs leading-relaxed text-neutral-100">{ADAPTER_TREE}</pre>
          <div className="grid content-start gap-2 text-sm text-muted-foreground">
            <p>
              경찰서 이름으로 위치를 조회할 때만 이 파일들을 추가합니다. GeocodingService는 GeocodingAdapter에 조회를 요청하고, GoogleMapsAdapter는 결과를 주소·위도·경도로 정리합니다. 카카오맵이나 네이버 지도로 바꿀 때도 어댑터만 교체하면 집계와 배분 로직을 유지할 수 있습니다.
            </p>
            <p>
              지금은 <code className="rounded bg-muted px-1 font-mono text-xs">gmap_service.py</code>와{" "}
              <code className="rounded bg-muted px-1 font-mono text-xs">google_map_singleton.py</code>가 이 역할을 함께 맡고 있습니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

const STEP_CONTENT: Record<string, ReactNode> = {
  "01": <DataCollection />,
  "02": <DataExploration />,
  "03": <GeocodingPractice />,
  "04": <DataDiagnosis />,
  "05": <DistrictComparison />,
  "06": <ProjectArchitecture />,
  "07": <DesignPatterns />,
  "08": <OptimizationAlgorithms />,
  "09": <AllocationSimulation />,
};

const RECOMMENDED_PATTERNS = [
  ["Strategy", "CCTV 배분 알고리즘 교체", "필수"],
  ["Builder", "예산, 설치 대수, 가중치, 제약조건 구성", "필수"],
  ["Chain of Responsibility", "배분 조건의 단계별 검증", "추천"],
  ["Facade", "전체 분석 및 최적화 과정 제어", "추천"],
  ["Template Method", "배분 알고리즘의 공통 실행 절차", "추천"],
  ["Command", "배분 시뮬레이션 실행 및 이력 관리", "확장"],
];

const PATTERN_FLOW: { title: string; description: string; tone: "plain" | "blue" | "green"; options?: string[] }[] = [
  { title: "사용자 질문", description: "“치안 수요에 맞춰 CCTV 1,000대를 어떻게 나눌까?”", tone: "plain" },
  { title: "Builder", description: "설치 대수 · 목표 · 최소 및 최대 배분량", tone: "blue" },
  { title: "Facade — SeoulService", description: "전체 의사결정 과정 제어", tone: "plain" },
  {
    title: "Strategy",
    description: "배분 및 최적화 알고리즘 선택",
    tone: "blue",
    options: ["균등 배분", "가중치 배분", "탐욕 알고리즘", "정수계획법"],
  },
  { title: "Chain of Responsibility", description: "총량 검증 → 지역별 제약 검증 → 형평성 검증", tone: "plain" },
  { title: "최적화 결과", description: "25개 자치구별 신규 CCTV 배분안", tone: "green" },
];

const FLOW_TONES = {
  plain: "border bg-card",
  blue: "bg-blue-50 text-neutral-900 dark:bg-blue-950/40 dark:text-foreground",
  green: "bg-emerald-50 text-neutral-900 dark:bg-emerald-950/40 dark:text-foreground",
};

const BUILDER_EXAMPLE = `request = (
    AllocationBuilder()
    .set_year(2027)
    .set_total_cctv(1000)
    .set_minimum_per_district(10)
    .set_maximum_per_district(150)
    .set_objective("maximize_demand_coverage")
    .build()
)`;

const BUILDER_REQUESTS = [
  "CCTV 1,000대를 배분해 줘.",
  "모든 자치구에 최소 10대씩 배분해 줘.",
  "특정 자치구에 전체 물량의 15%를 초과해 배분하지 마.",
  "치안 수요와 지역 간 형평성을 동시에 고려해 줘.",
];

function DesignPatterns() {
  return (
    <div className="grid grid-cols-1 gap-8">
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">디자인 패턴</th>
              <th scope="col" className="px-3 py-2 font-medium">적용 대상</th>
              <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">우선순위</th>
            </tr>
          </thead>
          <tbody>
            {RECOMMENDED_PATTERNS.map(([pattern, target, priority]) => (
              <tr key={pattern} className="border-t">
                <td className="px-3 py-2.5">{pattern}</td>
                <td className="px-3 py-2.5 text-muted-foreground">{target}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="cctv-pattern-flow-title">
        <h3 id="cctv-pattern-flow-title" className="text-lg font-bold">디자인 패턴 결합 구조</h3>
        <ol className="mt-3 grid gap-1 rounded-2xl border p-3 text-center">
          {PATTERN_FLOW.map(({ title, description, tone, options }, index) => (
            <li key={title}>
              {index > 0 && <ArrowDown className="mx-auto mb-1 size-4 text-muted-foreground" aria-hidden="true" />}
              <div className={`rounded-xl px-3 py-3 ${FLOW_TONES[tone]}`}>
                <p className={tone === "plain" && index > 0 ? "text-sm" : "text-sm font-semibold"}>{title}</p>
                <p className="mt-0.5 text-xs opacity-75">{description}</p>
                {options && (
                  <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {options.map((option) => (
                      <li key={option} className="rounded-full bg-white px-3 py-1 text-xs text-neutral-900 dark:bg-background dark:text-foreground">
                        {option}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="cctv-builder-title" className="grid grid-cols-1 gap-3 text-sm">
        <h3 id="cctv-builder-title" className="text-lg font-bold">Builder 패턴 적용 예시</h3>
        <p className="text-muted-foreground">이번 실습의 핵심은 Builder입니다. 사용자의 질문을 프로그램이 계산할 수 있는 조건으로 변환합니다.</p>
        <figure className="rounded-xl bg-muted p-4">
          <figcaption className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Code className="size-3.5" aria-hidden="true" />
            Python
          </figcaption>
          <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed">{BUILDER_EXAMPLE}</pre>
        </figure>
        <p className="text-muted-foreground">사용자는 다음과 같이 배분 조건을 요청할 수 있습니다.</p>
        <ul className="ml-5 list-disc space-y-1 text-muted-foreground">
          {BUILDER_REQUESTS.map((request) => (
            <li key={request}>{request}</li>
          ))}
        </ul>
        <p className="text-muted-foreground">
          Builder는 여러 조건을 하나의 요청 객체로 묶습니다. 예시에서는 전체 1,000대의 15%인 150대를 자치구별 상한으로 설정합니다.
        </p>
      </section>
    </div>
  );
}

const OPTIMIZATION_ALGORITHMS = [
  ["Equal Allocation", "균등 배분", "초급"],
  ["Proportional Allocation", "인구 및 지표 비례 배분", "초급"],
  ["Weighted Allocation", "복합 가중치 배분", "초급"],
  ["Greedy Algorithm", "추정되는 추가 효과가 가장 큰 곳부터 배분", "중급"],
  ["Integer Programming", "정수 단위의 제약조건 기반 최적화", "중급"],
  ["Genetic Algorithm", "복수의 목적을 고려한 탐색", "고급"],
];

/** 위·아래 첨자가 붙은 합 기호 (∑ from i=1 to 25) */
function SumSymbol() {
  return (
    <span className="mx-1 inline-flex flex-col items-center align-middle leading-none" aria-hidden="true">
      <span className="text-[10px]">25</span>
      <span className="text-2xl">∑</span>
      <span className="text-[10px]">i = 1</span>
    </span>
  );
}

function OptimizationAlgorithms() {
  return (
    <div className="grid gap-6 text-sm">
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-left">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">알고리즘</th>
              <th scope="col" className="px-3 py-2 font-medium">설명</th>
              <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">난이도</th>
            </tr>
          </thead>
          <tbody>
            {OPTIMIZATION_ALGORITHMS.map(([algorithm, description, level]) => (
              <tr key={algorithm} className="border-t">
                <td className="px-3 py-2.5">{algorithm}</td>
                <td className="px-3 py-2.5 text-muted-foreground">{description}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{level}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-b pb-6">
        <p>
          <strong>이번 수업의 핵심 알고리즘으로 정수계획법</strong>(Integer Programming)<strong>을 추천합니다.</strong>
        </p>
        <p className="mt-1 text-muted-foreground">
          CCTV는 한 대씩 설치해야 하고, 전체 1,000대와 자치구별 배분 한도를 동시에 지켜야 하기 때문입니다.
        </p>
      </div>

      <section aria-labelledby="cctv-optimization-model-title" className="grid gap-3">
        <h3 id="cctv-optimization-model-title" className="text-lg font-bold">수학적 최적화 모델</h3>
        <p className="text-muted-foreground">
          서울시 25개 자치구에 추가로 설치할 CCTV 대수를 각각{" "}
          <span className="font-serif italic">x<sub>1</sub>, x<sub>2</sub>, …, x<sub>25</sub></span>로 정의합니다.
        </p>

        <section aria-label="제약조건" className="rounded-2xl border p-4">
          <h4 className="text-xs font-semibold">제약조건</h4>
          <div className="mt-2 grid justify-items-center gap-4 py-2 font-serif text-base">
            <p aria-label="i가 1부터 25까지 x i의 합은 1000">
              <SumSymbol />
              <span className="italic">x<sub>i</sub></span> = 1000
            </p>
            <p aria-label="x i는 10 이상 150 이하의 정수">
              10 ≤ <span className="italic">x<sub>i</sub></span> ≤ 150,{" "}
              <span className="ml-3 italic">x<sub>i</sub></span> ∈ ℤ
            </p>
          </div>
        </section>

        <section aria-label="목적함수" className="rounded-2xl border p-4">
          <h4 className="text-xs font-semibold">목적함수</h4>
          <p className="py-3 text-center font-serif text-base" aria-label="i가 1부터 25까지 f i of x i의 합을 최대화">
            Maximize
            <SumSymbol />
            <span className="italic">f<sub>i</sub>(x<sub>i</sub>)</span>
          </p>
          <p className="text-xs text-muted-foreground">
            실습에서는 <span className="font-serif italic">f<sub>i</sub>(x<sub>i</sub>)</span>를 05의 구별 치안 수요 점수에 추가 설치 대수를 곱한 값으로 둡니다.
          </p>
        </section>

        <p className="text-xs text-muted-foreground">
          이 기준에서는 25개 구에 10대씩 먼저 배분하고 남은 750대를 수요 점수가 높은 구부터 150대 한도까지 채우면 됩니다. 이 점수는 배분 우선순위를 나타냅니다. 실제 범죄 감소 효과는 별도의 검증이 필요합니다.
        </p>
      </section>
    </div>
  );
}

const SIMULATION_STATS = [
  { label: "분석 대상", value: "25개 구" },
  { label: "신규 설치 목표", value: "1,000대" },
  { label: "배분 전략", value: "6종" },
];

const SIMULATION_RESULTS: { icon: LucideIcon; title: string; description: string }[] = [
  { icon: ChartBar, title: "자치구별 배분 결과", description: "기존 설치 대수와 신규 설치 대수 비교" },
  { icon: GitFork, title: "정책별 비교", description: "6가지 배분 전략 및 형평성 분석" },
];

const SIMULATION_TABS = [
  { id: "map", label: "자치구 지도" },
  { id: "correlation", label: "범죄 상관관계" },
  { id: "heatmap", label: "유형별 히트맵" },
];

function AllocationSimulation() {
  const [activeTab, setActiveTab] = useState(SIMULATION_TABS[0].id);
  const [allocation, setAllocation] = useState<AllocationOptimizationResponse | null>(null);

  return (
    <section aria-labelledby="allocation-simulation-title" className="mx-auto grid max-w-4xl gap-3 rounded-2xl border p-4">
      <h3 id="allocation-simulation-title" className="text-lg font-semibold">2027 서울시 CCTV 배분 시뮬레이션</h3>
      <dl className="grid gap-2 sm:grid-cols-3">
        {SIMULATION_STATS.map((stat) => (
          <div key={stat.label} className="rounded-lg bg-muted px-3 py-2">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="text-lg font-bold">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <AllocationSettings result={allocation} onResult={setAllocation} />
      <div role="tablist" aria-label="시뮬레이션 자료" className="flex gap-1 border-b">
        {SIMULATION_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`simulation-tab-${tab.id}`}
            aria-selected={tab.id === activeTab}
            aria-controls={`simulation-panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className="-mb-px cursor-pointer border-b-2 border-transparent px-3 py-2 text-xs text-muted-foreground hover:text-foreground aria-selected:border-foreground aria-selected:font-semibold aria-selected:text-foreground"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="simulation-panel-map" aria-labelledby="simulation-tab-map" hidden={activeTab !== "map"}>
        <CrimeMap allocation={allocation} />
      </div>
      <div role="tabpanel" id="simulation-panel-correlation" aria-labelledby="simulation-tab-correlation" hidden={activeTab !== "correlation"}>
        <ChartTabs tabs={CORRELATION_TABS} label="범죄 상관관계 그래프" />
      </div>
      <div role="tabpanel" id="simulation-panel-heatmap" aria-labelledby="simulation-tab-heatmap" hidden={activeTab !== "heatmap"}>
        <ChartTabs tabs={HEATMAP_TABS} label="유형별 히트맵" />
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {SIMULATION_RESULTS.map(({ icon: Icon, title, description }) => (
          <li key={title} className="rounded-xl border p-3">
            <Icon className="size-5 text-sky-500" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Folium 지도와 같은 자치구별 지표입니다. 범죄·검거는 2021년, CCTV·인구는 2025년 기준입니다. 전송하면 신규 배분 결과가 지도에 함께 표시됩니다.
      </p>
    </section>
  );
}

function DataCollection() {
  return (
    <div className="grid grid-cols-1 gap-4">
      <ul className="grid gap-4 md:grid-cols-3">
        {DATA_SOURCES.map(({ icon: Icon, category, title, description, tags, href }) => (
          <li key={title} className="flex flex-col overflow-hidden rounded-2xl border bg-card">
            <div className="grid h-40 place-items-center bg-muted">
              <span className="grid size-24 place-items-center rounded-full border bg-background">
                <Icon className="size-10 text-primary" aria-hidden="true" />
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="text-center text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{category}</span> · 서울 데이터 허브
              </p>
              <h3 className="mt-2 text-center text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
              <ul aria-label="태그" className="mt-3 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <li key={tag} className="rounded-md border px-2 py-0.5 text-xs">{tag}</li>
                ))}
              </ul>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-1 self-start pt-4 text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"
              >
                데이터 원문 보기
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </li>
        ))}
      </ul>

      <aside aria-labelledby="cctv-notice-title" className="rounded-2xl border p-4 sm:p-5">
        <h3 id="cctv-notice-title" className="flex items-center gap-2 text-lg font-bold">
          <Bell className="size-5" aria-hidden="true" />
          알림
        </h3>
        <p className="mt-3 font-semibold">2021년 자료로 2027년의 가상 배분안을 설계합니다.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          세 자료의 공통 기준은 2021년입니다. 당시의 수요가 유지된다고 가정하고 서울 25개 구에 신규 CCTV 1,000대를 배분해 보세요.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th scope="col" className="px-2 py-2 font-medium">데이터</th>
                <th scope="col" className="px-2 py-2 font-medium">적용 기준</th>
                <th scope="col" className="px-2 py-2 font-medium">추천 파일명</th>
              </tr>
            </thead>
            <tbody>
              {DATA_FILES.map(({ data, basis, file }) => (
                <tr key={file} className="border-b last:border-b-0">
                  <td className="px-2 py-2">{data}</td>
                  <td className="px-2 py-2">{basis}</td>
                  <td className="px-2 py-2">
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{file}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </aside>
    </div>
  );
}

export function CctvPage() {
  const [tocOpen, setTocOpen] = useState(true);
  const [activeStep, setActiveStep] = useState("01");

  return (
    <main aria-labelledby="cctv-title" className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 pt-4 pb-8 sm:px-6">
      <Image
        src={cctvHero}
        alt="서울 지도에 만년필로 자치구를 가리키는 신비와 마스코트, 위쪽의 CCTV 카메라"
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
          aria-controls="cctv-contents"
          onClick={() => setTocOpen((open) => !open)}
          className="h-[42px] rounded-2xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/85"
        >
          {tocOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          {tocOpen ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>

      <nav id="cctv-contents" aria-label="CCTV 목차" hidden={!tocOpen} className="mt-3 rounded-2xl border bg-card p-4">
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
                      aria-controls={`cctv-step-${step.number}`}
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
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-foreground">
              <Cctv className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h1 id="cctv-title" className="text-xl font-bold sm:text-2xl">내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?</h1>
              <p className="text-sm text-muted-foreground">Seoul CCTV · Data Analysis Project</p>
            </div>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">실습 프로젝트 02</span>
        </header>

        <div className="mt-5">
          {ALL_STEPS.map((step) => (
            <section
              key={step.number}
              id={`cctv-step-${step.number}`}
              aria-labelledby={`cctv-step-${step.number}-title`}
              hidden={step.number !== activeStep}
              className="min-w-0 rounded-2xl border p-4"
            >
              <h2 id={`cctv-step-${step.number}-title`} className="text-xl font-bold">
                {step.number} {step.label}
              </h2>
              <div className="mt-4">
                {STEP_CONTENT[step.number] ?? <p className="text-sm text-muted-foreground">내용을 준비 중입니다.</p>}
              </div>
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}
