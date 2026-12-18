import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { preloadProjectWorld } from "@/components/ProjectWorldShell";
import "@/components/project-world.css";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export const metadata: Metadata = { title: "Persona" };

type PersonaCard = {
  image: string;
  title: string;
  description: string;
  href?: "/persona/saju";
};

// href가 없는 카드는 아직 페이지가 없어 '준비 중'으로 표시한다.
const PERSONA_CARDS: PersonaCard[] = [
  { image: "01-saju", title: "사주팔자", description: "생년월일시 기반 운세 해석", href: "/persona/saju" },
  { image: "02-personality", title: "성격 유형 검사", description: "설문 기반 성격 분류" },
  { image: "03-tarot", title: "AI 타로", description: "카드 추첨 및 상징 해석" },
  { image: "04-compatibility", title: "AI 궁합", description: "두 사람의 유형과 관계 탐색" },
  { image: "05-dreams", title: "꿈 해몽", description: "꿈의 내용을 자연어로 해석" },
  { image: "06-numerology", title: "수비학", description: "생년월일 기반 숫자 계산" },
  { image: "07-zodiac", title: "별자리 운세", description: "생일 기반 서양 별자리 해석" },
  { image: "08-career", title: "직업 유형 검사", description: "흥미와 관심사 기반 유형 탐색" },
  { image: "09-self-discovery", title: "AI 성격 탐색", description: "질문과 답변을 통한 자기 탐색" },
];

function CardBody({ card }: { card: PersonaCard }) {
  return (
    <>
      <Image
        src={`/persona/${card.image}.webp`}
        alt=""
        width={918}
        height={612}
        sizes="(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw"
        className="aspect-[3/2] w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-1.5 px-5 pt-4 pb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{card.title}</h2>
          {card.href ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1c2048] px-3 py-1 text-xs font-medium text-white">
              시작하기
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </span>
          ) : (
            <span className="shrink-0 rounded-full border border-[#dcd9e8] px-2.5 py-0.5 text-xs text-[#6b6880]">준비 중</span>
          )}
        </div>
        <p className="text-sm text-[#55526a]">{card.description}</p>
      </div>
    </>
  );
}

export default function PersonaRoute() {
  preloadProjectWorld();

  return (
    <main className="projects-world flex flex-col">
      <div className="projects-world-bg" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-5 pb-12 sm:px-6">
        <Breadcrumb className="inline-flex rounded-full bg-background/85 px-4 py-2 shadow-sm backdrop-blur">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">홈</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold">Persona</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <h1 className="mt-8 text-3xl font-bold tracking-tight text-white [text-shadow:0_2px_12px_rgb(10_14_50/55%)]">Persona</h1>
        <p className="mt-2 font-medium text-white/90 [text-shadow:0_1px_8px_rgb(10_14_50/60%)]">사주팔자로 시작하는 AI 자기 탐색</p>

        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PERSONA_CARDS.map((card) => {
            const cardClass =
              "flex h-full flex-col overflow-hidden rounded-2xl border border-black/5 bg-[#fffdf8] text-[#1c2048] shadow-sm";
            return (
              <li key={card.image}>
                {card.href ? (
                  <Link
                    href={card.href}
                    className={`${cardClass} transition-[transform,box-shadow] duration-200 hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#f2b84b] motion-safe:hover:-translate-y-1`}
                  >
                    <CardBody card={card} />
                  </Link>
                ) : (
                  <div className={cardClass} aria-disabled="true">
                    <CardBody card={card} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <details className="mt-10 rounded-2xl border bg-background/90 px-5 py-4 text-foreground shadow-sm backdrop-blur">
          <summary className="cursor-pointer text-sm font-semibold">Persona 홈 화면에 설치하기</summary>
          <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
            <li>iPhone·iPad (Safari): 공유 버튼을 누르고 &lsquo;홈 화면에 추가&rsquo;를 선택하세요.</li>
            <li>Android (Chrome): 오른쪽 위 메뉴를 누르고 &lsquo;홈 화면에 추가&rsquo;를 선택하세요.</li>
          </ul>
        </details>
      </div>
    </main>
  );
}
