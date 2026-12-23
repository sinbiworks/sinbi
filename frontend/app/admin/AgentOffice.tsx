"use client";

import Image from "next/image";
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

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

// 신비는 좌석을 쓰지 않는 총괄 마스코트로, 위쪽 총괄실 책상 앞에 선다.
const LOBBY = { x: 835, y: 400, size: 150 };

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
          <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={place(LOBBY.x, LOBBY.y, LOBBY.size)}>
            <Image src="/admin/hq/sinbi.webp" alt="총괄실의 신비" width={512} height={512} className="block w-full drop-shadow-[0_4px_2px_rgb(18_16_34/21%)]" />
            <NameTag name="신비" label="총괄" color="#ffe296" />
          </div>

          {agents.map((agent) => {
            const status = STATUSES.find((item) => item.id === agent.status);
            const isSelected = agent.id === selectedId;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onOpenAgent(agent.screen)}
                onFocus={() => setSelectedId(agent.id)}
                onMouseEnter={() => setSelectedId(agent.id)}
                aria-label={`${agent.title} ${agent.name} — ${agent.role}. 눌러서 담당 화면 열기`}
                className="group absolute -translate-x-1/2 -translate-y-full cursor-pointer rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-[#ffdf93]"
                style={place(agent.x, agent.y, agent.size)}
              >
                <span
                  className={`absolute inset-x-[6%] -bottom-[9%] h-[18%] rounded-[50%] bg-[radial-gradient(ellipse,#0c082fad,transparent_70%)] ${
                    isSelected ? "opacity-100" : "opacity-70"
                  }`}
                  aria-hidden="true"
                />
                <Image
                  src={agent.image}
                  alt=""
                  width={512}
                  height={512}
                  className="relative block w-full drop-shadow-[0_4px_2px_rgb(18_16_34/21%)] transition-transform duration-200 motion-safe:group-hover:-translate-y-[4%]"
                />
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
