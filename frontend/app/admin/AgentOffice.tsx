"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import "@/components/room/room.css";

export type AgentStatus = "idle" | "working" | "syncing" | "resting";
export type AgentScreen = "mail" | "persona" | "game";

export type OfficeAgent = {
  id: string;
  name: string;
  title: string;
  role: string;
  room: string;
  seat: string;
  image: string;
  color: string;
  // 본사 배경(1672 × 941) 기준 캐릭터 아래쪽 가운데 좌표와 크기
  x: number;
  y: number;
  size: number;
  status: AgentStatus;
  screen: AgentScreen;
};

const SCENE_WIDTH = 1672;
const SCENE_HEIGHT = 941;

const STATUSES: { id: AgentStatus; label: string; color: string }[] = [
  { id: "working", label: "작업", color: "#7aebd7" },
  { id: "syncing", label: "동기화", color: "#93ceff" },
  { id: "idle", label: "대기", color: "#ffdf93" },
  { id: "resting", label: "휴식", color: "#b9b2d6" },
];

// 에이전트는 추후 백엔드 API에서 받아온다. 좌석 번호는 캐릭터가 바뀌어도 유지한다.
const INITIAL_AGENTS: OfficeAgent[] = [
  {
    id: "mail", name: "천왕성", title: "메일 관리자", role: "사이트로 들어온 메일 확인",
    room: "안내 데스크", seat: "R1", image: "/admin/hq/uranus.webp", color: "#8ceafd",
    x: 1010, y: 745, size: 120, status: "working", screen: "mail",
  },
  {
    id: "saju", name: "명운", title: "사주 관리자", role: "사주 등 Persona 페이지 관리",
    room: "동쪽 업무실", seat: "E1", image: "/admin/hq/sinbi-saju.webp", color: "#8fd3b6",
    x: 1085, y: 470, size: 120, status: "working", screen: "persona",
  },
  {
    id: "game", name: "픽셀", title: "게임 관리자", role: "개발 보고 등 루틴 지시문 저장",
    room: "서쪽 업무실", seat: "W1", image: "/admin/hq/sinbi-game-developer.webp", color: "#b9a4ff",
    x: 585, y: 470, size: 120, status: "working", screen: "game",
  },
];

// 신비는 일을 맡지 않는 총괄이라 위쪽 사장실 의자에 앉아 있다. 그림 아래쪽을 잘라 책상 뒤에 앉은 것처럼 보이게 한다.
const BOSS = { x: 828, y: 262, size: 125, visibleRatio: 0.62 };

// 에이전트가 돌아다니는 바닥 지점(본사 배경 기준 발끝 좌표). 각 에이전트는 자기 자리와 이 지점들 사이를 오간다.
const WANDER_POINTS = [
  { x: 835, y: 400 }, { x: 640, y: 510 }, { x: 1030, y: 510 }, { x: 835, y: 655 },
  { x: 690, y: 740 }, { x: 990, y: 745 }, { x: 500, y: 450 }, { x: 1170, y: 455 },
  { x: 835, y: 870 }, { x: 585, y: 470 }, { x: 1085, y: 470 },
];
// 그림 픽셀 기준 걷는 속도(초당)와 다음 산책까지 쉬는 시간(밀리초).
const STROLL_SPEED = 110;
const REST_MS = { min: 3500, max: 9000 };

type Spot = { x: number; y: number; duration: number; walking: boolean };

function place(x: number, y: number, size: number): CSSProperties {
  return {
    left: `${(x / SCENE_WIDTH) * 100}%`,
    top: `${(y / SCENE_HEIGHT) * 100}%`,
    width: `${(size / SCENE_WIDTH) * 100}%`,
  };
}

export function AgentOffice({ onOpenAgent }: { onOpenAgent: (screen: AgentScreen) => void }) {
  const [agents, setAgents] = useState<OfficeAgent[]>(INITIAL_AGENTS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_AGENTS[0]?.id ?? "");
  const [logs, setLogs] = useState<string[]>([
    "게임 관리자(픽셀)가 서쪽 업무실 W1에 출근했습니다.",
    "사주 관리자(명운)가 동쪽 업무실 E1에 출근했습니다.",
    "메일 관리자(천왕성)가 안내 데스크 R1에 출근했습니다.",
  ]);
  const selected = agents.find((agent) => agent.id === selectedId) ?? null;
  const [spots, setSpots] = useState<Record<string, Spot>>(() =>
    Object.fromEntries(INITIAL_AGENTS.map((agent) => [agent.id, { x: agent.x, y: agent.y, duration: 0, walking: false }])),
  );
  // 마우스를 올린 에이전트는 누르기 쉽게 멈춰 있는다.
  const hoveredRef = useRef<string | null>(null);

  // 에이전트마다 따로 쉬었다가 아무 지점으로 걸어간다. 움직임 줄이기 설정을 켠 사용자에게도 걸어가되, 통통 튀는 걸음 동작만 뺀다.
  useEffect(() => {
    const current = new Map(INITIAL_AGENTS.map((agent) => [agent.id, { x: agent.x, y: agent.y }]));
    const timers = new Map<string, number>();
    const schedule = (id: string) => {
      const wait = REST_MS.min + Math.random() * (REST_MS.max - REST_MS.min);
      timers.set(id, window.setTimeout(() => stroll(id), wait));
    };
    const stroll = (id: string) => {
      const from = current.get(id);
      if (from && hoveredRef.current !== id && !document.hidden) {
        const choices = WANDER_POINTS.filter((point) => Math.hypot(point.x - from.x, point.y - from.y) > 40);
        const to = choices[Math.floor(Math.random() * choices.length)];
        const duration = Math.hypot(to.x - from.x, to.y - from.y) / STROLL_SPEED;
        current.set(id, to);
        setSpots((previous) => ({ ...previous, [id]: { ...to, duration, walking: true } }));
        timers.set(id, window.setTimeout(() => schedule(id), duration * 1000));
        return;
      }
      schedule(id);
    };
    INITIAL_AGENTS.forEach((agent) => schedule(agent.id));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function changeStatus(status: AgentStatus) {
    if (!selected || selected.status === status) return;
    const target = STATUSES.find((item) => item.id === status);
    setAgents(agents.map((agent) => (agent.id === selected.id ? { ...agent, status } : agent)));
    setLogs([`${selected.title}(${selected.name}): ${target?.label}`, ...logs].slice(0, 8));
  }

  return (
    <section className="mt-6 flex flex-col gap-4">
      <p className="text-sm text-[#bfc2dd]">
        에이전트를 누르면 담당 화면으로 이동합니다. 좌석은 고정이고, 이름표 아래에 현재 상태가 표시됩니다.
      </p>

      <div className="overflow-x-auto rounded-2xl border border-[#383957] shadow-[0_12px_40px_rgb(5_6_20/60%)]">
        <div
          className="@container relative aspect-[1672/941] min-w-[930px] bg-[url('/admin/hq/office-isometric.webp')] bg-[length:100%_100%]"
          role="group"
          aria-label="신비 은하 본사"
        >
          <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={place(BOSS.x, BOSS.y, BOSS.size)}>
            <div className="overflow-hidden" style={{ aspectRatio: `1 / ${BOSS.visibleRatio}` }}>
              <Image src="/admin/hq/sinbi.webp" alt="사장실 의자에 앉은 신비" width={512} height={512} className="block w-full" />
            </div>
            <NameTag name="신비" label="총괄" color="#ffe296" />
          </div>

          {agents.map((agent) => {
            const status = STATUSES.find((item) => item.id === agent.status);
            const isSelected = agent.id === selectedId;
            const spot = spots[agent.id];
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onOpenAgent(agent.screen)}
                onFocus={() => {
                  hoveredRef.current = agent.id;
                  setSelectedId(agent.id);
                }}
                onBlur={() => {
                  if (hoveredRef.current === agent.id) hoveredRef.current = null;
                }}
                onMouseEnter={() => {
                  hoveredRef.current = agent.id;
                  setSelectedId(agent.id);
                }}
                onMouseLeave={() => {
                  if (hoveredRef.current === agent.id) hoveredRef.current = null;
                }}
                onTransitionEnd={(event) => {
                  if (event.target !== event.currentTarget || event.propertyName !== "top") return;
                  setSpots((previous) => ({ ...previous, [agent.id]: { ...previous[agent.id], walking: false } }));
                }}
                aria-label={`${agent.title} ${agent.name} — ${agent.role}. 눌러서 담당 화면 열기`}
                className={`group absolute -translate-x-1/2 -translate-y-full cursor-pointer rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-[#ffdf93] ${
                  spot.walking ? "room-agent-walking" : ""
                }`}
                style={{
                  ...place(spot.x, spot.y, agent.size),
                  zIndex: Math.round(spot.y),
                  transitionProperty: "left, top",
                  transitionDuration: `${spot.duration}s`,
                  transitionTimingFunction: "linear",
                }}
              >
                <span
                  className={`absolute inset-x-[6%] -bottom-[9%] h-[18%] rounded-[50%] bg-[radial-gradient(ellipse,#0c082fad,transparent_70%)] ${
                    isSelected ? "opacity-100" : "opacity-70"
                  }`}
                  aria-hidden="true"
                />
                <span className="room-agent-sprite relative block">
                  <Image
                    src={agent.image}
                    alt=""
                    width={512}
                    height={512}
                    className="relative block w-full drop-shadow-[0_4px_2px_rgb(18_16_34/21%)] transition-transform duration-200 motion-safe:group-hover:-translate-y-[4%]"
                  />
                </span>
                <NameTag name={agent.title} label={agent.name} color={agent.color} selected={isSelected}>
                  <span className="mt-[0.3cqw] flex items-center justify-center gap-[0.3cqw] text-[0.8cqw] text-[#bfc2dd]">
                    <span className="inline-block size-[0.5cqw] rounded-full" style={{ backgroundColor: status?.color }} />
                    {status?.label}
                  </span>
                </NameTag>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <section aria-label="업무 일지" className="rounded-2xl border border-[#383957] bg-[#181a33] p-5 text-[#dedff7]">
          <h2 className="text-sm font-bold">
            <span className="text-[#ffdf93]">✦</span> 업무 일지
          </h2>
          <ul className="mt-3 grid gap-1.5 text-sm">
            {logs.map((log, index) => (
              <li key={`${index}-${log}`} className="border-b border-[#2a2c4a] pb-1.5 text-[#bfc2dd] last:border-b-0">
                {log}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="상태 제어" className="rounded-2xl border border-[#383957] bg-[#181a33] p-5 text-[#dedff7]">
          <h2 className="text-sm font-bold">
            <span className="text-[#ffdf93]">✦</span> 상태 제어
          </h2>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="에이전트 선택">
            {agents.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                aria-pressed={agent.id === selectedId}
                className={`flex items-center gap-1.5 rounded-xl border py-1 pr-3 pl-1 text-sm transition-colors ${
                  agent.id === selectedId ? "border-[var(--agent)] bg-[#343455] text-white" : "border-[#383957] hover:bg-[#292d4e]"
                }`}
                style={{ "--agent": agent.color } as CSSProperties}
              >
                <Image src={agent.image} alt="" width={28} height={28} className="size-7" />
                {agent.title}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {STATUSES.map((status) => (
              <button
                key={status.id}
                type="button"
                disabled={!selected}
                onClick={() => changeStatus(status.id)}
                aria-pressed={selected?.status === status.id}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  selected?.status === status.id
                    ? "border-[#ffdf93] bg-[#343455] text-[#ffdf93]"
                    : "border-[#383957] hover:bg-[#292d4e]"
                }`}
              >
                <span className="size-2 rounded-full" style={{ backgroundColor: status.color }} aria-hidden="true" />
                {status.label}
              </button>
            ))}
          </div>
          <p className="mt-3 rounded-xl bg-[#0f102b] px-3 py-2 text-center text-xs text-[#bfc2dd]" role="status">
            {selected
              ? `${selected.title}(${selected.name}) · ${selected.room} ${selected.seat} · ${STATUSES.find((status) => status.id === selected.status)?.label}`
              : "에이전트를 선택하세요."}
          </p>
        </section>
      </div>
    </section>
  );
}

function NameTag({
  name,
  label,
  color,
  selected = false,
  children,
}: {
  name: string;
  label: string;
  color: string;
  selected?: boolean;
  children?: ReactNode;
}) {
  return (
    <span
      className={`absolute top-[104%] left-1/2 -translate-x-1/2 rounded-[0.5cqw] border bg-[#0f102b] px-[0.6cqw] py-[0.45cqw] text-[1cqw] leading-[1.1] whitespace-nowrap ${
        selected ? "ring-2 ring-[#ffdf93]/70" : ""
      }`}
      style={{ borderColor: color, color }}
    >
      <b className="mr-[0.5cqw] border-r border-[#686988] pr-[0.5cqw] text-white">✦ {name}</b>
      {label}
      {children}
    </span>
  );
}
