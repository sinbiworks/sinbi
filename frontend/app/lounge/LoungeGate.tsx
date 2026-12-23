"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { TeamAccess, WorkshopMember } from "@/lib/api-contract";
import { TEAM_ROLES } from "@/lib/team-roles";
import { AgentSetup } from "@/components/AgentSetup";
import { TeamGate } from "@/components/TeamGate";
import { cn } from "@/lib/utils";

// 라운지 그림(원본 1672 × 941px)에서 에이전트가 앉는 자리. 캐릭터 가운데 x와 발끝 y다.
// 소파 → 안락의자 → 책장 옆 의자 → 바닥 → 작은 테이블 → 바 의자 순서로 채운다.
const ROOM = { width: 1672, height: 941 };
const LOUNGE_SPOTS = [
  { x: 835, y: 425 }, { x: 700, y: 440 }, { x: 975, y: 440 },
  { x: 575, y: 610 }, { x: 1100, y: 610 }, { x: 1300, y: 470 },
  { x: 835, y: 790 }, { x: 660, y: 780 }, { x: 1010, y: 780 },
  { x: 1345, y: 700 }, { x: 365, y: 525 }, { x: 440, y: 515 },
];
const SPRITE_SIZE = 120;
const POLL_MS = 10000;

const pctX = (x: number) => `${(x / ROOM.width) * 100}%`;
const pctY = (y: number) => `${(y / ROOM.height) * 100}%`;
const roleCode = (member: WorkshopMember) => TEAM_ROLES.find((role) => role.id === member.role)?.code ?? "";

// 입장 확인을 통과한 사람에게만 라운지를 보여준다.
export function LoungeGate() {
  return <TeamGate>{(access) => <LoungeRoom access={access} />}</TeamGate>;
}

function LoungeRoom({ access }: { access: TeamAccess }) {
  const [members, setMembers] = useState<WorkshopMember[] | null>(null);
  const [error, setError] = useState("");

  const loadMembers = useCallback(() => {
    api("/workshop/roles")
      .then((result) => {
        setMembers(result.members);
        setError("");
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "팀 에이전트를 불러오지 못했습니다.");
      });
  }, []);

  // 팀원들의 접속 상태가 바뀌면 보이도록 10초마다 다시 불러온다.
  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.hidden) return;
      api("/workshop/roles")
        .then((result) => {
          if (!active) return;
          setMembers(result.members);
          setError("");
        })
        .catch((reason: unknown) => {
          if (active) setError(reason instanceof Error ? reason.message : "팀 에이전트를 불러오지 못했습니다.");
        });
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const seated = (members ?? []).slice(0, LOUNGE_SPOTS.length);

  return (
    <>
      <header className="lounge-heading">
        <p className="lounge-eyebrow">SINBI LOUNGE</p>
        <h1>라운지</h1>
        <p className="lounge-description">{access.name}님, 라운지에 오신 걸 환영해요. 에이전트를 설정하고 작업장으로 이동하세요.</p>
      </header>
      <div className="lounge-room">
        <div className="relative">
          <Image
            src="/lounge/team-lounge.webp"
            alt="소파와 커피 바, 책장과 망원경이 있는 라운지"
            width={ROOM.width}
            height={ROOM.height}
            sizes="(min-width: 1200px) 1100px, 100vw"
            priority
            className="lounge-room-image"
          />
          {seated.map((member, index) => {
            const spot = LOUNGE_SPOTS[index];
            return (
              <div key={`${member.name}-${index}`}>
                <Image
                  src={`/agents/${member.character}.webp`}
                  alt={`${member.name}의 에이전트 ${member.agent_name} (${member.is_online ? "온라인" : "오프라인"})`}
                  width={512}
                  height={512}
                  sizes="80px"
                  className={cn("absolute transition", !member.is_online && "opacity-55 grayscale")}
                  style={{ left: pctX(spot.x - SPRITE_SIZE / 2), top: pctY(spot.y - SPRITE_SIZE), width: pctX(SPRITE_SIZE) }}
                />
                <p
                  aria-hidden="true"
                  className={cn(
                    "absolute -translate-x-1/2 rounded-md px-1.5 py-0.5 text-center text-[8px] leading-tight whitespace-nowrap shadow sm:text-[10px]",
                    member.is_me ? "bg-amber-400 text-[#1c2048]" : "bg-[#1c2048]/90 text-white",
                  )}
                  style={{ left: pctX(spot.x), top: pctY(spot.y + 2) }}
                >
                  <span className="font-bold">{member.agent_name}</span> · {roleCode(member)}
                  <span className="flex items-center justify-center gap-1">
                    <span className={cn("size-1.5 rounded-full", member.is_online ? "bg-emerald-400" : "bg-slate-400")} />
                    {member.is_online ? "온라인" : "오프라인"}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <section aria-labelledby="lounge-members-title" className="lounge-panel">
        <h2 id="lounge-members-title" className="text-lg font-bold">라운지의 에이전트</h2>
        {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        {members === null && !error && <p role="status" className="mt-2 text-sm text-muted-foreground">에이전트를 불러오고 있습니다.</p>}
        {members?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">아직 설정된 에이전트가 없어요. 아래에서 첫 에이전트를 만들어 보세요.</p>}
        {members && members.length > 0 && (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {members.map((member, index) => (
              <li key={`${member.name}-${index}`} className="flex items-center gap-3 rounded-2xl border p-3">
                <Image src={`/agents/${member.character}.webp`} alt="" width={512} height={512} sizes="48px"
                  className={cn("size-12", !member.is_online && "opacity-55 grayscale")} />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-bold">{member.agent_name} <span className="font-medium text-muted-foreground">· {roleCode(member)}</span></p>
                  <p className="truncate text-xs text-muted-foreground">{member.name}{member.is_me && " (나)"}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs">
                    <span className={cn("size-2 rounded-full", member.is_online ? "bg-emerald-500" : "bg-slate-400")} aria-hidden="true" />
                    {member.is_online ? "온라인" : "오프라인"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="role-picker-title" className="lounge-panel">
        <h2 id="role-picker-title" className="text-lg font-bold">에이전트 설정</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">이름·역할·캐릭터를 정하고 저장하면 라운지에 내 에이전트가 앉습니다.</p>
        <AgentSetup onSaved={loadMembers} />
      </section>
    </>
  );
}
