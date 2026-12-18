import Image from "next/image";
import { ChevronsDown, ChevronsUp } from "lucide-react";
import type { CSSProperties } from "react";
import developerIntro from "@/assets/developer-intro.webp";
import { PortalLink } from "./PortalLink";
import "./home.css";

// 로고 글자와 같은 그라데이션
const GRADIENT_TEXT =
  "bg-linear-to-r from-[#222651] to-[#6b5fd3] bg-clip-text text-transparent dark:from-[#ffe7a3] dark:to-[#b7b3ff]";
const GOLD_TEXT = "text-[#b8902f] dark:text-[#f5c542]";

// 첫 화면에 흩어 둔 별빛 13개: 위치(%), 크기(px), 반짝임 주기·시작 시각(초), 색 묶음
const STARS = [
  { left: 6, top: 14, size: 14, duration: 7, delay: 0, tone: "a" },
  { left: 15, top: 58, size: 10, duration: 9, delay: 2.5, tone: "b" },
  { left: 9, top: 84, size: 12, duration: 8, delay: 5, tone: "a" },
  { left: 24, top: 30, size: 9, duration: 10, delay: 1.2, tone: "b" },
  { left: 29, top: 72, size: 15, duration: 7.5, delay: 3.8, tone: "a" },
  { left: 37, top: 46, size: 8, duration: 9.5, delay: 6.2, tone: "b" },
  { left: 63, top: 40, size: 10, duration: 8.5, delay: 4.4, tone: "a" },
  { left: 70, top: 78, size: 9, duration: 10, delay: 0.8, tone: "b" },
  { left: 76, top: 22, size: 14, duration: 7, delay: 2, tone: "a" },
  { left: 84, top: 56, size: 11, duration: 9, delay: 5.6, tone: "b" },
  { left: 91, top: 12, size: 9, duration: 8, delay: 3.2, tone: "b" },
  { left: 93, top: 70, size: 13, duration: 9.5, delay: 1.6, tone: "a" },
  { left: 50, top: 8, size: 8, duration: 10.5, delay: 7, tone: "b" },
] as const;

const STAR_PATH = "M10 0c.7 5.3 4.7 9.3 10 10-5.3.7-9.3 4.7-10 10-.7-5.3-4.7-9.3-10-10 5.3-.7 9.3-4.7 10-10Z";

export default function HomePage() {
  return (
    <main className="home flex-1 overflow-clip break-keep">
      {/* 첫 화면: 헤더를 뺀 화면 높이를 채워 개발자 소개가 스크롤 아래에 오게 한다. */}
      <section
        aria-labelledby="home-title"
        className="home-hero relative isolate flex min-h-[calc(100svh-5rem)] flex-col items-center justify-center px-6 py-10 text-center"
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          {STARS.map(({ left, top, size, duration, delay, tone }) => (
            <span
              key={`${left}-${top}`}
              data-tone={tone}
              className="home-star"
              style={
                {
                  left: `${left}%`,
                  top: `${top}%`,
                  "--size": `${size}px`,
                  "--duration": `${duration}s`,
                  "--delay": `${delay}s`,
                } as CSSProperties
              }
            >
              <svg viewBox="0 0 20 20">
                <path fill="currentColor" d={STAR_PATH} />
              </svg>
            </span>
          ))}
        </div>

        <p className={`text-xs font-semibold tracking-[0.35em] ${GOLD_TEXT}`}>✦ SINBI WORKS ✦</p>
        <h1 id="home-title" className={`mt-3 text-2xl leading-snug font-extrabold tracking-tight sm:text-4xl ${GRADIENT_TEXT}`}>
          한 사람의 호기심이
          <br className="sm:hidden" /> 당신의 편리함이 되도록.
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          안녕하세요. 개발자를 대신해 여러분을 돕는 AI 에이전트,{" "}
          <strong className="font-bold text-foreground">신비</strong>입니다.
        </p>

        <div className="relative mt-8 w-[min(100%,18rem)] md:w-[min(100%,26rem)]">
          <div aria-hidden="true" className="home-portal-glow" />
          <PortalLink
            href="/projects"
            className="relative block rounded-3xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#f2b84b]"
          >
            <span className="sr-only">신비의 세계로 들어가기</span>
            <Image
              src="/projects/light/sinbi-portal.webp"
              alt=""
              width={1254}
              height={1254}
              sizes="(min-width: 768px) 416px, 288px"
              loading="eager"
              className="h-auto w-full dark:hidden"
            />
            <Image
              src="/projects/dark/sinbi-portal.webp"
              alt=""
              width={1254}
              height={1254}
              sizes="(min-width: 768px) 416px, 288px"
              loading="eager"
              className="hidden h-auto w-full dark:block"
            />
          </PortalLink>
        </div>

        {/* 위 그림을 누르도록 이끄는 안내: 그림 링크가 같은 이름을 가지므로 화면 낭독기에는 숨긴다. */}
        <div aria-hidden="true" className="mt-4 flex flex-col items-center">
          <ChevronsUp className={`size-5 motion-safe:animate-bounce ${GOLD_TEXT}`} />
          <p className={`mt-1 text-base font-bold tracking-tight ${GRADIENT_TEXT}`}>신비의 세계로 들어가기</p>
        </div>

        <a
          href="#developer"
          className="mt-8 flex flex-col items-center rounded-xl px-3 py-1 text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b84b]"
        >
          저를 만든 개발자가 궁금하신가요?
          <span className="mt-1 block font-semibold text-foreground">스크롤해 주세요!</span>
          <ChevronsDown className={`mt-2 size-5 motion-safe:animate-bounce ${GOLD_TEXT}`} aria-hidden="true" />
        </a>
      </section>

      {/* 개발자 소개 */}
      <section
        id="developer"
        aria-labelledby="developer-title"
        className="reveal-on-scroll mx-auto grid max-w-6xl scroll-mt-24 grid-cols-1 px-6 items-center gap-10 py-16 md:grid-cols-[1fr_auto] md:gap-16 md:py-24"
      >
        <div>
          <p aria-hidden="true" className={`flex items-center gap-3 ${GOLD_TEXT}`}>
            <svg viewBox="0 0 20 20" className="size-6">
              <path fill="currentColor" d="M10 0c.7 5.3 4.7 9.3 10 10-5.3.7-9.3 4.7-10 10-.7-5.3-4.7-9.3-10-10 5.3-.7 9.3-4.7 10-10Z" />
            </svg>
            <span className="h-px w-14 bg-current opacity-70" />
          </p>
          <h2 id="developer-title" className="mt-6 text-[1.4rem] leading-snug font-extrabold tracking-tight sm:text-4xl">
            안녕하세요.
            <br />
            저를 만든 <span className={GOLD_TEXT}>개발자</span>를 소개해 드릴게요.
          </h2>
          <div className="mt-8 space-y-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p>
              그는 일상 속 작은 불편함에서
              <br />
              개발의 실마리를 찾는 사람입니다.
            </p>
            <p>
              그리고 지금 여러분을 안내하고 있는 저 역시,
              <br />
              그의 프로젝트 중 하나입니다.
            </p>
            <p>
              궁금하신점은 메일이나 sns를 통해 언제든지 문의해 주세요. 
            </p>
          </div>
        </div>

        <Image
          src={developerIntro}
          alt="한 손으로 소개하듯 안내하는 개발자 캐릭터와 옆에 떠 있는 신비 마스코트"
          sizes="(min-width: 768px) 360px, 280px"
          className="mx-auto h-auto w-[min(100%,17.5rem)] md:w-[22.5rem]"
        />
      </section>
    </main>
  );
}
