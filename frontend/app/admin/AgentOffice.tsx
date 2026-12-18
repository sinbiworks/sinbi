"use client";

import { useState } from "react";
import type { KeyboardEvent } from "react";
import { OfficeScene, SCENE_HEIGHT, SCENE_WIDTH } from "./OfficeScene";

export type AgentStatus = "idle" | "working" | "syncing" | "resting";
export type AgentScreen = "mail";

export type OfficeAgent = {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  color: string;
  screen: AgentScreen;
};

const STATUSES: { id: AgentStatus; label: string; room: string }[] = [
  { id: "idle", label: "대기", room: "휴게실" },
  { id: "working", label: "작업", room: "업무실" },
  { id: "syncing", label: "동기화", room: "서버실" },
  { id: "resting", label: "휴식", room: "숙소" },
];

const AGENT_SCALE = 2.6;

// 상태별로 에이전트가 서는 자리 (SVG 좌표, 발 위치)
const SLOTS: Record<AgentStatus, { x: number; y: number }[]> = {
  working: [{ x: 116, y: 268 }, { x: 170, y: 268 }, { x: 196, y: 150 }],
  idle: [{ x: 272, y: 300 }, { x: 404, y: 236 }, { x: 330, y: 300 }],
  syncing: [{ x: 474, y: 172 }, { x: 540, y: 172 }],
  resting: [{ x: 496, y: 340 }, { x: 466, y: 330 }],
};

// 에이전트는 추후 백엔드 API에서 받아온다.
const INITIAL_AGENTS: OfficeAgent[] = [
  { id: "mail", name: "메일 관리자", role: "사이트로 들어온 메일 확인", status: "working", color: "#4f7fd1", screen: "mail" },
];

export function AgentOffice({ onOpenAgent }: { onOpenAgent: (screen: AgentScreen) => void }) {
  const [agents, setAgents] = useState<OfficeAgent[]>(INITIAL_AGENTS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_AGENTS[0]?.id ?? "");
  const [logs, setLogs] = useState<string[]>(["메일 관리자가 업무실에 출근했습니다."]);
  const selected = agents.find((agent) => agent.id === selectedId) ?? null;

  function changeStatus(status: AgentStatus) {
    if (!selected || selected.status === status) return;
    const target = STATUSES.find((item) => item.id === status);
    setAgents(agents.map((agent) => (agent.id === selected.id ? { ...agent, status } : agent)));
    setLogs([`${selected.name}: ${target?.label} (${target?.room})`, ...logs].slice(0, 8));
  }

  function openOnKey(event: KeyboardEvent, screen: AgentScreen) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpenAgent(screen);
    }
  }

  return (
    <section className="mt-6 flex flex-col gap-4">
      <p className="text-sm text-foreground/80">
        에이전트를 누르면 담당 화면으로 이동합니다. 상태에 따라 휴게실(대기), 업무실(작업), 서버실(동기화), 숙소(휴식)로 자리를 옮깁니다.
      </p>

      <div className="overflow-hidden rounded-md border-4 border-[#6b2d3a] bg-[#3b2414] shadow-lg">
        <svg
          viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
          className="block h-auto w-full"
          shapeRendering="crispEdges"
          role="img"
          aria-label="에이전트 사무실"
        >
          <OfficeScene />

          {/* 에이전트 */}
          {STATUSES.map((status) =>
            agents
              .filter((agent) => agent.status === status.id)
              .map((agent, index) => {
                const slot = SLOTS[status.id][index % SLOTS[status.id].length];
                return (
                  <g
                    key={agent.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${agent.name} — ${agent.role}. 눌러서 담당 화면 열기`}
                    className="cursor-pointer outline-none [&:focus-visible_.agent-ring]:opacity-100 [&:hover_.agent-ring]:opacity-100"
                    onClick={() => onOpenAgent(agent.screen)}
                    onKeyDown={(event) => openOnKey(event, agent.screen)}
                    transform={`translate(${slot.x - 6 * AGENT_SCALE} ${slot.y - 20 * AGENT_SCALE}) scale(${AGENT_SCALE})`}
                  >
                    <Agent agent={agent} selected={agent.id === selectedId} />
                  </g>
                );
              }),
          )}
        </svg>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <section
          aria-label="업무 일지"
          className="relative rounded-md border-4 border-[#6b2d3a] bg-[#fff4cf] py-4 pr-4 pl-9 text-[#3b2414] shadow"
        >
          <div className="absolute inset-y-0 left-0 w-5 bg-[#c0504d]" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((ring) => (
              <span key={ring} className="mx-auto mt-3 block size-2 rounded-full bg-[#fff4cf]" />
            ))}
          </div>
          <h2 className="text-center text-sm font-bold tracking-widest">— 업무 일지 —</h2>
          <ul className="mt-3 grid gap-1.5 text-sm">
            {logs.map((log, index) => (
              <li key={`${index}-${log}`} className="border-b border-dashed border-[#d9c48f] pb-1">
                · {log}
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="상태 제어" className="rounded-md border-4 border-[#6b2d3a] bg-[#2a2433] p-4 text-[#ece6ff] shadow">
          <h2 className="text-sm font-bold">상태 제어</h2>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="에이전트 선택">
            {agents.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                aria-pressed={agent.id === selectedId}
                className={`rounded-sm border-2 px-2 py-0.5 text-xs font-semibold ${
                  agent.id === selectedId ? "border-[#e0a526] text-[#ffd977]" : "border-[#4a4566] text-[#b9b2d6]"
                }`}
              >
                {agent.name}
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
                className={`rounded-sm border-2 px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  selected?.status === status.id
                    ? "border-[#e0a526] bg-[#5a4e2a] text-[#ffd977]"
                    : "border-[#4a4566] bg-[#3a3349] hover:bg-[#463e58]"
                }`}
              >
                {status.label}
              </button>
            ))}
          </div>
          <p className="mt-3 rounded-sm bg-[#1d1925] px-2 py-1.5 text-center text-xs text-[#b9b2d6]" role="status">
            {selected
              ? `[${STATUSES.find((status) => status.id === selected.status)?.label}] ${selected.name}`
              : "에이전트를 선택하세요."}
          </p>
        </section>
      </div>
    </section>
  );
}

function Agent({ agent, selected }: { agent: OfficeAgent; selected: boolean }) {
  const nameWidth = agent.name.length * 4.4 + 4;
  return (
    <g>
      <ellipse cx="6" cy="20" rx="7" ry="2" fill="#000" opacity="0.18" />
      <rect className="agent-ring opacity-0 transition-opacity" x="-3" y="-3" width="18" height="25" fill="none" stroke="#e0a526" strokeWidth="1" />
      {selected && <rect x="-3" y="-3" width="18" height="25" fill="none" stroke="#ffd977" strokeWidth="1" strokeDasharray="2 1" />}
      {/* 머리 */}
      <rect x="2" y="0" width="8" height="3" fill="#3b2a20" />
      <rect x="2" y="2" width="8" height="7" fill="#f1c27d" />
      <rect x="2" y="2" width="2" height="3" fill="#3b2a20" />
      <rect x="4" y="5" width="1" height="1" fill="#2b1b12" />
      <rect x="7" y="5" width="1" height="1" fill="#2b1b12" />
      {/* 몸 */}
      <rect x="1" y="9" width="10" height="7" fill={agent.color} />
      <rect x="5" y="9" width="2" height="7" fill="#ffffff" opacity="0.35" />
      <rect x="0" y="10" width="1" height="5" fill="#f1c27d" />
      {/* 편지 봉투 */}
      <rect x="8" y="11" width="7" height="5" fill="#ffffff" stroke="#7a5a3a" strokeWidth="0.6" />
      <path d="M8 11 L11.5 14 L15 11" fill="none" stroke="#c0504d" strokeWidth="0.8" />
      {/* 다리 */}
      <rect x="3" y="16" width="2" height="4" fill="#3b2a4a" />
      <rect x="7" y="16" width="2" height="4" fill="#3b2a4a" />
      {/* 이름표 */}
      <rect x={6 - nameWidth / 2} y="-9" width={nameWidth} height="6" fill="#3b2414" opacity="0.85" />
      <text x="6" y="-4.6" textAnchor="middle" fontSize="4" fontWeight="700" fill="#ffffff">
        {agent.name}
      </text>
    </g>
  );
}
