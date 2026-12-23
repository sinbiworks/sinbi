"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { RefreshCw, Users } from "lucide-react";
import { api } from "@/lib/api";
import type { WorkshopMember } from "@/lib/api-contract";
import { TEAM_ROLES } from "@/lib/team-roles";
import type { TeamRoleId } from "@/lib/team-roles";
import { useSiteStore } from "@/components/SiteProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// 작업장 그림(원본 1672 × 941px) 기준 좌표. 화면에서는 백분율로 바꿔 배치한다.
const ROOM = { width: 1672, height: 941 };
const SPRITE = { size: 158, visibleRatio: 134 / 158 };

// 역할 구역(바닥 카펫)과 책상 뒤 캐릭터 자리. 퍼블리셔 책상은 FE, 디벨로퍼 책상은 DEV가 쓴다.
// 가운데 회의 공간은 어느 역할 구역에도 속하지 않는다.
const ROLE_ZONES: Record<TeamRoleId, { left: number; top: number; right: number; bottom: number; seatX: number; seatBottom: number; plateY: number }> = {
  fe: { left: 130, top: 140, right: 585, bottom: 410, seatX: 368, seatBottom: 238, plateY: 369 },
  dev: { left: 1085, top: 140, right: 1545, bottom: 410, seatX: 1318, seatBottom: 238, plateY: 369 },
  aa: { left: 130, top: 445, right: 585, bottom: 710, seatX: 371, seatBottom: 541, plateY: 674 },
  dba: { left: 1085, top: 445, right: 1545, bottom: 710, seatX: 1313, seatBottom: 541, plateY: 674 },
};

const SEAT_ROW_WIDTH = 440;

const pctX = (x: number) => `${(x / ROOM.width) * 100}%`;
const pctY = (y: number) => `${(y / ROOM.height) * 100}%`;

function zoneAt(x: number, y: number): TeamRoleId | null {
  const hit = TEAM_ROLES.find(({ id }) => {
    const zone = ROLE_ZONES[id];
    return x >= zone.left && x <= zone.right && y >= zone.top && y <= zone.bottom;
  });
  return hit?.id ?? null;
}

// 가운데 회의 테이블의 의자 네 개(위·오른쪽·아래·왼쪽). 다섯 명 이상이면 테이블 둘레에 고르게 앉힌다.
const MEETING = { x: 835, y: 505, radius: 165 };
const MEETING_CHAIRS = [
  { centerX: 835, seatBottom: 392 },
  { centerX: 965, seatBottom: 508 },
  { centerX: 835, seatBottom: 652 },
  { centerX: 705, seatBottom: 508 },
];
const MEETING_SPRITE_SIZE = 118;

type Placement = { member: WorkshopMember; key: string; centerX: number; size: number; plateY: number; seatBottom: number };

function placeAtMeeting(members: WorkshopMember[]): Placement[] {
  const crowded = members.length > MEETING_CHAIRS.length;
  const size = crowded ? Math.max(70, MEETING_SPRITE_SIZE - (members.length - MEETING_CHAIRS.length) * 8) : MEETING_SPRITE_SIZE;
  return members.map((member, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / members.length;
    const seat = crowded
      ? { centerX: MEETING.x + MEETING.radius * Math.cos(angle), seatBottom: MEETING.y + MEETING.radius * Math.sin(angle) + size * 0.4 }
      : MEETING_CHAIRS[index];
    return { member, key: `meeting-${member.name}-${index}`, centerX: seat.centerX, size, plateY: seat.seatBottom + 4, seatBottom: seat.seatBottom };
  });
}

// 같은 역할을 맡은 에이전트는 그 책상 뒤에 나란히 앉힌다. 많아지면 크기를 줄인다.
function placeMembers(members: WorkshopMember[]): Placement[] {
  return TEAM_ROLES.flatMap(({ id }) => {
    const zone = ROLE_ZONES[id];
    const group = members.filter((member) => member.role === id);
    const size = Math.min(SPRITE.size, SEAT_ROW_WIDTH / (group.length * 0.85));
    const spacing = size * 0.85;
    return group.map((member, index) => ({
      member,
      key: `${id}-${member.name}-${index}`,
      centerX: zone.seatX + (index - (group.length - 1) / 2) * spacing,
      size,
      plateY: zone.plateY,
      seatBottom: zone.seatBottom,
    }));
  });
}

type Drag = { x: number; y: number };

// 백엔드에 저장된 팀원들의 에이전트를 역할 구역에 보여주고, 내 에이전트를 끌어 다른 구역에 놓으면 역할을 바꾼다.
export function WorkshopDesk() {
  const isAdmin = useSiteStore((state) => state.isAdmin);
  const roomRef = useRef<HTMLDivElement>(null);
  const [members, setMembers] = useState<WorkshopMember[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [saving, setSaving] = useState(false);
  const [gathered, setGathered] = useState(false);
  const [meetingPending, setMeetingPending] = useState(false);
  // 끄는 중에는 자동 갱신으로 자리가 바뀌지 않게 한다. 이벤트 처리기에서만 바꾼다.
  const busyRef = useRef(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api("/workshop/roles");
      setMembers(result.members);
      setGathered(result.gathered);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "팀 에이전트를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api("/workshop/roles")
      .then((result) => {
        if (!active) return;
        setMembers(result.members);
        setGathered(result.gathered);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "팀 에이전트를 불러오지 못했습니다.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 다른 팀원의 역할 변경과 관리자의 모이기 호출이 화면에 보이도록 10초마다 다시 불러온다.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (busyRef.current || document.hidden) return;
      api("/workshop/roles")
        .then((result) => {
          if (busyRef.current) return;
          setMembers(result.members);
          setGathered(result.gathered);
        })
        .catch(() => undefined);
    }, 10000);
    return () => window.clearInterval(timer);
  }, []);

  async function toggleMeeting() {
    if (meetingPending) return;
    const next = !gathered;
    setMeetingPending(true);
    setError("");
    try {
      await api("/workshop/meeting", { gathered: next });
      setGathered(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "모임 상태를 바꾸지 못했습니다.");
    } finally {
      setMeetingPending(false);
    }
  }

  // 로그아웃했거나 오래 활동이 없는 팀원의 에이전트는 작업장에 보이지 않는다.
  const present = members?.filter((member) => member.is_online) ?? null;
  const me = present?.find((member) => member.is_me);
  const myRole = TEAM_ROLES.find((role) => role.id === me?.role);
  const setupHref = isAdmin ? "/admin" : "/lounge";
  const hoverZone = drag ? zoneAt(drag.x, drag.y) : null;

  function toRoomPoint(event: ReactPointerEvent<HTMLElement>): Drag | null {
    const rect = roomRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * ROOM.width,
      y: ((event.clientY - rect.top) / rect.height) * ROOM.height,
    };
  }

  function startDrag(event: ReactPointerEvent<HTMLElement>) {
    if (saving || gathered || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    busyRef.current = true;
    setDrag(toRoomPoint(event));
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    if (drag) setDrag(toRoomPoint(event));
  }

  async function endDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!drag) return;
    const point = toRoomPoint(event);
    setDrag(null);
    busyRef.current = false;
    const target = point ? zoneAt(point.x, point.y) : null;
    // 역할 구역 밖(가운데 회의 공간 포함)이나 지금 역할 구역에 놓으면 제자리로 돌아간다.
    if (!target || !me || target === me.role || !members) return;

    const previous = members;
    setMembers(members.map((member) => (member.is_me ? { ...member, role: target } : member)));
    setSaving(true);
    try {
      await api("/workshop/role", { role: target });
      await loadMembers();
    } catch (reason) {
      setMembers(previous);
      setError(reason instanceof Error ? reason.message : "역할 변경에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  }

  function cancelDrag() {
    busyRef.current = false;
    setDrag(null);
  }

  return (
    <main className="flex flex-1 flex-col gap-5 p-4 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">작업장</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {members === null
              ? "팀원들의 에이전트를 불러오고 있습니다."
              : gathered
                ? "관리자가 모든 에이전트를 가운데로 불렀어요. 모여 있는 동안에는 역할을 바꿀 수 없습니다."
                : me && myRole
                ? <>내 에이전트 <strong className="text-foreground">{me.agent_name}</strong>는 지금 <strong className="text-foreground">{myRole.code} {myRole.label}</strong> 역할입니다. 다른 역할 구역으로 끌어다 놓으면 역할이 바뀝니다.</>
                : "아직 에이전트를 설정하지 않았어요."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Button variant={gathered ? "outline" : "default"} onClick={toggleMeeting} disabled={meetingPending || members === null}>
              <Users className="size-4" aria-hidden="true" />
              {meetingPending ? "전달 중…" : gathered ? "자리로 돌아가기" : "모여주세요"}
            </Button>
          )}
          <Button variant="outline" onClick={loadMembers} disabled={loading || saving}>
            <RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden="true" />
            새로고침
          </Button>
          <Button asChild variant={me ? "outline" : "default"}>
            <Link href={setupHref}>{me ? "에이전트 다시 설정" : "에이전트 설정하러 가기"}</Link>
          </Button>
        </div>
      </header>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div ref={roomRef} className="relative select-none overflow-hidden rounded-2xl shadow-lg">
        <Image
          src="/workshop/team-workspace.webp"
          alt="아키텍트·DBA·디벨로퍼·퍼블리셔 책상이 있는 작업장"
          width={ROOM.width}
          height={ROOM.height}
          sizes="(min-width: 1200px) 1100px, 100vw"
          priority
          draggable={false}
          className="h-auto w-full"
        />

        {drag && TEAM_ROLES.map(({ id, code, label }) => {
          const zone = ROLE_ZONES[id];
          const active = hoverZone === id;
          return (
            <div
              key={id}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute flex items-start justify-center rounded-xl border-4 border-dashed pt-1 text-xs font-bold transition-colors",
                active ? "border-amber-400 bg-amber-300/25 text-[#1c2048]" : "border-white/60 text-transparent",
              )}
              style={{ left: pctX(zone.left), top: pctY(zone.top), width: pctX(zone.right - zone.left), height: pctY(zone.bottom - zone.top) }}
            >
              {active && `${code} ${label}${me?.role === id ? " (지금 역할)" : ""}`}
            </div>
          );
        })}

        {present && (gathered ? placeAtMeeting(present) : placeMembers(present)).map(({ member, key, centerX, size, plateY, seatBottom }) => {
          const visibleHeight = size * SPRITE.visibleRatio;
          const draggable = member.is_me && !gathered;
          const dragging = member.is_me && drag !== null;
          return (
            <div key={key}>
              <div
                className={cn("absolute overflow-hidden transition-[left,top,width,height] duration-700", draggable && "cursor-grab touch-none", dragging && "opacity-30 transition-none")}
                style={{ left: pctX(centerX - size / 2), top: pctY(seatBottom - visibleHeight), width: pctX(size), height: pctY(visibleHeight) }}
                onPointerDown={draggable ? startDrag : undefined}
                onPointerMove={draggable ? moveDrag : undefined}
                onPointerUp={draggable ? endDrag : undefined}
                onPointerCancel={draggable ? cancelDrag : undefined}
                title={draggable ? "끌어서 다른 역할 구역에 놓으면 역할이 바뀝니다" : undefined}
              >
                <Image src={`/agents/${member.character}.webp`} alt={`${member.name}의 에이전트 ${member.agent_name}`}
                  width={512} height={512} sizes="160px" draggable={false} className="w-full" />
              </div>
              <p
                className={cn(
                  "pointer-events-none absolute -translate-x-1/2 truncate rounded-full transition-[left,top] duration-700 px-2 py-0.5 text-center text-[9px] leading-tight font-semibold shadow sm:text-[11px]",
                  member.is_me ? "bg-amber-400 text-[#1c2048]" : "bg-[#1c2048]/90 text-white",
                )}
                style={{ left: pctX(centerX), top: pctY(plateY), maxWidth: pctX(Math.max(size, 110)) }}
              >
                {member.agent_name}
                <span className="block font-normal opacity-80">{member.name}{member.is_me && " (나)"}</span>
              </p>
            </div>
          );
        })}

        {drag && me && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-2/3 drop-shadow-xl"
            style={{ left: pctX(drag.x), top: pctY(drag.y), width: pctX(SPRITE.size) }}
          >
            <Image src={`/agents/${me.character}.webp`} alt="" width={512} height={512} sizes="160px" draggable={false} className="w-full" />
          </div>
        )}
      </div>

      {present && (
        <section aria-labelledby="team-roles-title">
          <h2 id="team-roles-title" className="text-lg font-bold">작업 중인 에이전트</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_ROLES.map((role) => {
              const group = present.filter((member) => member.role === role.id);
              return (
                <li key={role.id} className="rounded-2xl border p-4">
                  <p className="font-bold">{role.code} <span className="text-sm font-medium">{role.label}</span></p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {group.length > 0
                      ? group.map((member) => `${member.agent_name}(${member.name}${member.is_me ? ", 나" : ""})`).join(", ")
                      : "아직 맡은 에이전트가 없어요."}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
