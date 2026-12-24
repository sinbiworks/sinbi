"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Armchair, KeyRound, LogOut, MessageCircle, RefreshCw, Users } from "lucide-react";
import { api } from "@/lib/api";
import type { LoungeCall, RoomPosition, WorkshopMember, WorkshopRoleList } from "@/lib/api-contract";
import { TEAM_ROLES } from "@/lib/team-roles";
import type { TeamRoleId } from "@/lib/team-roles";
import { ROOM, WORKSHOP_MAP, hotspotById, pctX, pctY } from "@/lib/room-map";
import { RoomHotspots, WalkingAgent, agentKeys, toRoomPoint, useAgentMover } from "@/components/room/RoomAgents";
import { useSiteStore } from "@/components/SiteProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WorkshopChat } from "./WorkshopChat";

// 작업장 그림(원본 1672 × 941px)에서 캐릭터 그림 아래쪽 빈 여백을 잘라 발끝을 맞추는 비율.
const SPRITE = { size: 158, footRatio: 134 / 158 };
const WALKING_SIZE = 130;

// 역할 구역(바닥 카펫)과 책상 뒤 캐릭터 자리. 퍼블리셔 책상은 FE, 디벨로퍼 책상은 DEV가 쓴다.
// 가운데 회의 공간은 어느 역할 구역에도 속하지 않는다.
const ROLE_ZONES: Record<TeamRoleId, { left: number; top: number; right: number; bottom: number; seatX: number; seatBottom: number }> = {
  fe: { left: 130, top: 140, right: 585, bottom: 410, seatX: 368, seatBottom: 238 },
  dev: { left: 1085, top: 140, right: 1545, bottom: 410, seatX: 1318, seatBottom: 238 },
  aa: { left: 130, top: 445, right: 585, bottom: 710, seatX: 371, seatBottom: 541 },
  dba: { left: 1085, top: 445, right: 1545, bottom: 710, seatX: 1313, seatBottom: 541 },
};

const SEAT_ROW_WIDTH = 440;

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
  { x: 835, y: 392 },
  { x: 965, y: 508 },
  { x: 835, y: 652 },
  { x: 705, y: 508 },
];
const MEETING_SPRITE_SIZE = 118;

type Placement = { member: WorkshopMember; x: number; y: number; size: number; spot: string | null };

function placeAtMeeting(members: WorkshopMember[]): Placement[] {
  const crowded = members.length > MEETING_CHAIRS.length;
  const size = crowded ? Math.max(70, MEETING_SPRITE_SIZE - (members.length - MEETING_CHAIRS.length) * 8) : MEETING_SPRITE_SIZE;
  return members.map((member, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / members.length;
    const seat = crowded
      ? { x: MEETING.x + MEETING.radius * Math.cos(angle), y: MEETING.y + MEETING.radius * Math.sin(angle) + size * 0.4 }
      : MEETING_CHAIRS[index];
    return { member, x: seat.x, y: seat.y, size, spot: null };
  });
}

// 자리를 옮기지 않았거나 자기 역할 책상에 앉은 에이전트는 그 책상 뒤에 나란히 앉힌다. 많아지면 크기를 줄인다.
// 다른 곳으로 걸어간 에이전트는 그 자리에 있고, 같은 물건 앞에 여럿이면 옆으로 비켜 선다.
function placeMembers(members: WorkshopMember[]): Placement[] {
  const atDesk = (member: WorkshopMember) => !member.workshop_position || member.workshop_position.spot === `desk-${member.role}`;
  const desks = TEAM_ROLES.flatMap(({ id }) => {
    const zone = ROLE_ZONES[id];
    const group = members.filter((member) => member.role === id && atDesk(member));
    const size = Math.min(SPRITE.size, SEAT_ROW_WIDTH / (group.length * 0.85));
    const spacing = size * 0.85;
    return group.map((member, index) => ({
      member,
      x: zone.seatX + (index - (group.length - 1) / 2) * spacing,
      y: zone.seatBottom,
      size,
      spot: null,
    }));
  });
  const walkers = members.filter((member) => !atDesk(member));
  const away = walkers.map((member) => {
    const position = member.workshop_position as RoomPosition;
    const sharing = position.spot ? walkers.filter((other) => other.workshop_position?.spot === position.spot) : [member];
    const index = sharing.indexOf(member);
    return {
      member,
      x: position.x + (index - (sharing.length - 1) / 2) * 60,
      y: position.y,
      size: WALKING_SIZE,
      spot: position.spot,
    };
  });
  return [...desks, ...away];
}

// 백엔드에 저장된 팀원들의 에이전트를 작업장에 보여준다. 내 에이전트를 고르고 원하는 곳을 누르면 걸어가고,
// 다른 역할 구역으로 가면 역할이 바뀐다. 의자·커피 머신 같은 물건을 누르면 그 앞으로 가서 상호작용한다.
export function WorkshopDesk() {
  const router = useRouter();
  const isAdmin = useSiteStore((state) => state.isAdmin);
  const logout = useSiteStore((state) => state.logout);
  const loggingOut = useSiteStore((state) => state.loggingOut);
  const [members, setMembers] = useState<WorkshopMember[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gathered, setGathered] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [meetingPending, setMeetingPending] = useState(false);
  const [loungeCall, setLoungeCall] = useState<LoungeCall | null>(null);
  const [dismissedCallId, setDismissedCallId] = useState<string | null>(null);
  const [callPending, setCallPending] = useState(false);
  // 위치를 저장하는 중에는 자동 갱신으로 자리가 되돌아가지 않게 한다. 이벤트 처리기에서만 바꾼다.
  const busyRef = useRef(false);

  const applyResult = useCallback((result: WorkshopRoleList) => {
    setMembers(result.members);
    setGathered(result.gathered);
    setLoungeCall(result.lounge_call);
    setChatOpen(result.chat_open);
  }, []);

  // 자리를 옮기거나 모임 상태를 바꾼 뒤 원탁 채팅이 열렸는지 바로 확인한다. 실패하면 다음 자동 갱신을 기다린다.
  const refreshQuietly = useCallback(() => {
    api("/workshop/roles")
      .then((result) => {
        if (!busyRef.current) applyResult(result);
      })
      .catch(() => undefined);
  }, [applyResult]);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      applyResult(await api("/workshop/roles"));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "팀 에이전트를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [applyResult]);

  useEffect(() => {
    let active = true;
    api("/workshop/roles")
      .then((result) => {
        if (active) applyResult(result);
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
  }, [applyResult]);

  // 다른 팀원의 역할 변경과 관리자의 모이기 호출이 화면에 보이도록 10초마다 다시 불러온다.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (busyRef.current || document.hidden) return;
      api("/workshop/roles")
        .then((result) => {
          if (!busyRef.current) applyResult(result);
        })
        .catch(() => undefined);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [applyResult]);

  async function toggleMeeting() {
    if (meetingPending) return;
    const next = !gathered;
    setMeetingPending(true);
    setError("");
    try {
      await api("/workshop/meeting", { gathered: next });
      setGathered(next);
      refreshQuietly();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "모임 상태를 바꾸지 못했습니다.");
    } finally {
      setMeetingPending(false);
    }
  }

  // 팀원이 다른 팀원들에게 라운지로 모이자고 요청한다. 각 팀원은 갈지 말지를 고른다.
  async function requestLoungeCall() {
    if (callPending) return;
    setCallPending(true);
    setError("");
    try {
      await api("/workshop/lounge-call", {});
      await loadMembers();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "라운지 모임을 요청하지 못했습니다.");
    } finally {
      setCallPending(false);
    }
  }

  async function handleLogout() {
    if (await logout()) router.replace("/");
  }

  // 로그아웃했거나 오래 활동이 없는 팀원의 에이전트는 작업장에 보이지 않는다.
  const present = members?.filter((member) => member.is_online) ?? null;
  const me = present?.find((member) => member.is_me);
  const myRole = TEAM_ROLES.find((role) => role.id === me?.role);
  const setupHref = isAdmin ? "/admin" : "/lounge";
  const placements = present ? (gathered ? placeAtMeeting(present) : placeMembers(present)) : [];
  const keys = agentKeys(placements.map(({ member }) => member));
  const activeSpots = new Set(placements.flatMap(({ spot }) => (spot ? [spot] : [])));
  const occupied = new Set(placements.flatMap(({ member, spot }) => (spot && !member.is_me ? [spot] : [])));

  async function moveMine(target: RoomPosition) {
    if (!members || !me) return;
    const previous = members;
    // 다른 역할 구역 안으로 가면 그 역할을 맡는다. 가운데 회의 공간이나 복도는 역할이 그대로다.
    const zone = zoneAt(target.x, target.y);
    const nextRole = zone ?? me.role;
    setMembers(members.map((member) => (member.is_me ? { ...member, role: nextRole, workshop_position: target } : member)));
    busyRef.current = true;
    setSaving(true);
    setError("");
    try {
      await api("/workshop/position", { room: "workshop", ...target });
      if (nextRole !== me.role) await api("/workshop/role", { role: nextRole });
      busyRef.current = false;
      refreshQuietly();
    } catch (reason) {
      setMembers(previous);
      setError(reason instanceof Error ? reason.message : "에이전트를 옮기지 못했습니다.");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  const mover = useAgentMover({
    map: WORKSHOP_MAP,
    blockedReason: !me ? "에이전트를 먼저 설정해 주세요." : gathered ? "모여 있는 동안에는 움직일 수 없어요." : saving ? "잠시만요, 옮기는 중이에요." : null,
    occupied,
    onMove: (target) => void moveMine(target),
  });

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
                ? <>내 에이전트 <strong className="text-foreground">{me.agent_name}</strong>는 지금 <strong className="text-foreground">{myRole.code} {myRole.label}</strong> 역할입니다. 내 에이전트를 누르고 가고 싶은 곳을 누르면 걸어가요. 다른 역할 구역으로 가면 역할이 바뀌고, 의자·커피 머신 같은 물건을 누르면 그곳에서 상호작용해요.</>
                : "아직 에이전트를 설정하지 않았어요."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/account/password">
              <KeyRound className="size-4" aria-hidden="true" />
              비밀번호 변경
            </Link>
          </Button>
          <Button variant="outline" onClick={() => void handleLogout()} disabled={loggingOut}>
            <LogOut className="size-4" aria-hidden="true" />
            로그아웃
          </Button>
          {isAdmin ? (
            <Button variant={gathered ? "outline" : "default"} onClick={toggleMeeting} disabled={meetingPending || members === null}>
              <Users className="size-4" aria-hidden="true" />
              {meetingPending ? "전달 중…" : gathered ? "자리로 돌아가기" : "모여주세요"}
            </Button>
          ) : (
            <Button onClick={() => void requestLoungeCall()} disabled={callPending || !me}>
              <Armchair className="size-4" aria-hidden="true" />
              {callPending ? "요청 중…" : "라운지로 모여요"}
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
      {(mover.selected || mover.notice) && (
        <p role="status" className="text-sm font-medium text-amber-600 dark:text-amber-300">
          {mover.notice || "가고 싶은 바닥이나 물건을 누르세요. 내 에이전트를 다시 누르면 선택을 취소해요."}
        </p>
      )}

      {loungeCall && !loungeCall.is_mine && loungeCall.id !== dismissedCallId && (
        <div role="alertdialog" aria-labelledby="lounge-call-title" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-amber-400 bg-amber-400/15 px-4 py-3">
          <Armchair className="size-5 shrink-0" aria-hidden="true" />
          <p id="lounge-call-title" className="mr-auto text-sm">
            <strong>{loungeCall.agent_name}</strong>님이 라운지로 모이자고 요청했어요. 라운지로 갈까요?
          </p>
          <Button variant="outline" onClick={() => setDismissedCallId(loungeCall.id)}>여기 있을게요</Button>
          <Button asChild>
            <Link href="/lounge">라운지로 가기</Link>
          </Button>
        </div>
      )}
      {loungeCall?.is_mine && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm">
          <p className="mr-auto">라운지 모임을 요청했어요. 팀원들은 10분 동안 갈지 말지 고를 수 있어요.</p>
          <Button asChild variant="outline">
            <Link href="/lounge">나도 라운지로 가기</Link>
          </Button>
        </div>
      )}

      <div
        className={cn("relative select-none overflow-hidden rounded-2xl shadow-lg", mover.selected && "cursor-crosshair")}
        onClick={(event) => mover.clickFloor(toRoomPoint(event))}
      >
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

        {mover.selected && TEAM_ROLES.map(({ id, code, label }) => {
          const zone = ROLE_ZONES[id];
          return (
            <div
              key={id}
              aria-hidden="true"
              className="pointer-events-none absolute flex items-end justify-center rounded-xl border-2 border-dashed border-white/60 pb-1 text-[10px] font-bold text-white [text-shadow:0_1px_3px_#1c2048] sm:text-xs"
              style={{ left: pctX(zone.left), top: pctY(zone.top), width: pctX(zone.right - zone.left), height: pctY(zone.bottom - zone.top) }}
            >
              {code} {label}{me?.role === id ? " (지금 역할)" : ""}
            </div>
          );
        })}

        <RoomHotspots
          map={WORKSHOP_MAP}
          activeSpots={activeSpots}
          highlight={mover.selected}
          disabled={!me || gathered}
          onChoose={mover.chooseHotspot}
        />

        {placements.map(({ member, x, y, size, spot }, index) => (
          <WalkingAgent
            key={keys[index]}
            x={x}
            y={y}
            size={size}
            footRatio={SPRITE.footRatio}
            character={member.character}
            label={`에이전트 ${member.agent_name}`}
            selected={member.is_me && mover.selected}
            bubble={hotspotById(WORKSHOP_MAP, spot)?.action}
            plate={<>{member.agent_name}{member.is_me && " (나)"}</>}
            plateClassName={member.is_me ? "bg-amber-400 text-[#1c2048]" : "bg-[#1c2048]/90 text-white"}
            onSelect={member.is_me && !gathered ? mover.toggleSelected : undefined}
          />
        ))}
      </div>

      {chatOpen ? (
        <WorkshopChat onClosed={refreshQuietly} />
      ) : (
        me && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
            접속한 팀원이 모두 가운데 원탁 의자에 앉거나 관리자가 모으면 원탁 채팅이 열려요.
          </p>
        )
      )}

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
                      ? group.map((member) => `${member.agent_name}${member.is_me ? " (나)" : ""}`).join(", ")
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
