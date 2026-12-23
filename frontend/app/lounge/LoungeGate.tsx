"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { RoomPosition, TeamAccess, WorkshopMember } from "@/lib/api-contract";
import { TEAM_ROLES } from "@/lib/team-roles";
import { LOUNGE_MAP, ROOM, hotspotById } from "@/lib/room-map";
import { AgentSetup } from "@/components/AgentSetup";
import { RoomHotspots, WalkingAgent, agentKeys, toRoomPoint, useAgentMover } from "@/components/room/RoomAgents";
import { TeamGate } from "@/components/TeamGate";
import { cn } from "@/lib/utils";

// 라운지 그림(원본 1672 × 941px)에서 자리를 옮기지 않은 에이전트가 앉는 기본 자리. 캐릭터 가운데 x와 발끝 y다.
// 소파 → 안락의자 → 책장 옆 의자 → 바닥 → 작은 테이블 → 바 의자 순서로 채운다.
const LOUNGE_DEFAULTS: RoomPosition[] = [
  { x: 835, y: 425, spot: "sofa-center" }, { x: 700, y: 440, spot: "sofa-left" }, { x: 975, y: 440, spot: "sofa-right" },
  { x: 575, y: 610, spot: "armchair-left" }, { x: 1100, y: 610, spot: "armchair-right" }, { x: 1300, y: 470, spot: "reading-chair" },
  { x: 835, y: 790, spot: null }, { x: 660, y: 780, spot: null }, { x: 1010, y: 780, spot: null },
  { x: 1345, y: 700, spot: "laptop-table" }, { x: 365, y: 525, spot: "stool-left" }, { x: 430, y: 515, spot: "stool-right" },
];
const SPRITE_SIZE = 120;
const POLL_MS = 10000;

const roleCode = (member: WorkshopMember) => TEAM_ROLES.find((role) => role.id === member.role)?.code ?? "";

type Placement = { member: WorkshopMember; position: RoomPosition };

// 직접 걸어간 에이전트는 그 자리에, 나머지는 비어 있는 기본 자리에 앉힌다. 같은 물건 앞에 여럿이면 옆으로 비켜 선다.
function placeMembers(members: WorkshopMember[]): Placement[] {
  const walkers = members.filter((member) => member.lounge_position);
  const placed: Placement[] = walkers.map((member) => {
    const position = member.lounge_position as RoomPosition;
    const sharing = position.spot ? walkers.filter((other) => other.lounge_position?.spot === position.spot) : [member];
    const index = sharing.indexOf(member);
    return { member, position: { ...position, x: position.x + (index - (sharing.length - 1) / 2) * 55 } };
  });
  const free = LOUNGE_DEFAULTS.filter((seat) =>
    placed.every(({ position }) => (seat.spot ? position.spot !== seat.spot : Math.hypot(position.x - seat.x, position.y - seat.y) > 60)),
  );
  const seated = members
    .filter((member) => !member.lounge_position)
    .slice(0, free.length)
    .map((member, index) => ({ member, position: free[index] }));
  return [...seated, ...placed];
}

// 입장 확인을 통과한 사람에게만 라운지를 보여준다.
export function LoungeGate() {
  return <TeamGate>{(access) => <LoungeRoom access={access} />}</TeamGate>;
}

function LoungeRoom({ access }: { access: TeamAccess }) {
  const [members, setMembers] = useState<WorkshopMember[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // 위치를 저장하는 중에는 자동 갱신으로 자리가 되돌아가지 않게 한다.
  const busyRef = useRef(false);

  const loadMembers = useCallback(() => {
    api("/workshop/roles")
      .then((result) => {
        if (busyRef.current) return;
        setMembers(result.members);
        setError("");
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "팀 에이전트를 불러오지 못했습니다.");
      });
  }, []);

  // 팀원들의 접속 상태와 움직임이 보이도록 10초마다 다시 불러온다.
  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.hidden || busyRef.current) return;
      api("/workshop/roles")
        .then((result) => {
          if (!active || busyRef.current) return;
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

  // 로그아웃했거나 오래 활동이 없는 팀원의 에이전트는 방에서 사라진다. 아래 목록에는 오프라인으로 남는다.
  const placements = placeMembers((members ?? []).filter((member) => member.is_online));
  const keys = agentKeys(placements.map(({ member }) => member));
  const me = members?.find((member) => member.is_me);
  const activeSpots = new Set(placements.flatMap(({ position }) => (position.spot ? [position.spot] : [])));
  const occupied = new Set(placements.flatMap(({ member, position }) => (position.spot && !member.is_me ? [position.spot] : [])));

  async function moveMine(target: RoomPosition) {
    if (!members) return;
    const previous = members;
    setMembers(members.map((member) => (member.is_me ? { ...member, lounge_position: target } : member)));
    busyRef.current = true;
    setSaving(true);
    setError("");
    try {
      await api("/workshop/position", { room: "lounge", ...target });
    } catch (reason) {
      setMembers(previous);
      setError(reason instanceof Error ? reason.message : "에이전트를 옮기지 못했습니다.");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  const mover = useAgentMover({
    map: LOUNGE_MAP,
    blockedReason: !me ? "에이전트를 먼저 저장하면 라운지에서 움직일 수 있어요." : saving ? "잠시만요, 옮기는 중이에요." : null,
    occupied,
    onMove: (target) => void moveMine(target),
  });

  return (
    <>
      <header className="lounge-heading">
        <p className="lounge-eyebrow">SINBI LOUNGE</p>
        <h1>라운지</h1>
        <p className="lounge-description">{access.name}님, 라운지에 오신 걸 환영해요. 에이전트를 설정하고 작업장으로 이동하세요.</p>
        {me && (
          <p className="lounge-description text-sm">
            {mover.notice || (mover.selected
              ? "가고 싶은 바닥이나 물건을 누르세요. 내 에이전트를 다시 누르면 선택을 취소해요."
              : "내 에이전트를 누른 뒤 가고 싶은 곳을 누르면 걸어가요. 소파·커피 바·망원경 같은 물건을 누르면 그곳에서 쉬어요.")}
          </p>
        )}
      </header>
      <div className="lounge-room">
        <div
          className={cn("relative select-none", mover.selected && "cursor-crosshair")}
          onClick={(event) => mover.clickFloor(toRoomPoint(event))}
        >
          <Image
            src="/lounge/team-lounge.webp"
            alt="소파와 커피 바, 책장과 망원경이 있는 라운지"
            width={ROOM.width}
            height={ROOM.height}
            sizes="(min-width: 1200px) 1100px, 100vw"
            priority
            draggable={false}
            className="lounge-room-image"
          />
          <RoomHotspots
            map={LOUNGE_MAP}
            activeSpots={activeSpots}
            highlight={mover.selected}
            disabled={!me}
            onChoose={mover.chooseHotspot}
          />
          {placements.map(({ member, position }, index) => (
            <WalkingAgent
              key={keys[index]}
              x={position.x}
              y={position.y}
              size={SPRITE_SIZE}
              character={member.character}
              label={`에이전트 ${member.agent_name} (${member.is_online ? "온라인" : "오프라인"})`}
              dimmed={!member.is_online}
              selected={member.is_me && mover.selected}
              bubble={member.is_online ? hotspotById(LOUNGE_MAP, member.lounge_position?.spot ?? null)?.action : undefined}
              plateClassName={cn("rounded-md", member.is_me ? "bg-amber-400 text-[#1c2048]" : "bg-[#1c2048]/90 text-white")}
              plate={
                <>
                  <span className="font-bold">{member.agent_name}</span> · {roleCode(member)}
                  <span className="flex items-center justify-center gap-1 font-normal">
                    <span className={cn("size-1.5 rounded-full", member.is_online ? "bg-emerald-400" : "bg-slate-400")} />
                    {member.is_online ? "온라인" : "오프라인"}
                  </span>
                </>
              }
              onSelect={member.is_me ? mover.toggleSelected : undefined}
            />
          ))}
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
              <li key={`${member.agent_name}-${index}`} className="flex items-center gap-3 rounded-2xl border p-3">
                <Image src={`/agents/${member.character}.webp`} alt="" width={512} height={512} sizes="48px"
                  className={cn("size-12", !member.is_online && "opacity-55 grayscale")} />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-bold">{member.agent_name}{member.is_me && " (나)"} <span className="font-medium text-muted-foreground">· {roleCode(member)}</span></p>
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
