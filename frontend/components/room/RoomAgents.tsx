"use client";

import Image from "next/image";
import { useState } from "react";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import type { RoomPosition } from "@/lib/api-contract";
import type { AgentCharacterId } from "@/lib/team-roles";
import { ROOM, pctX, pctY } from "@/lib/room-map";
import type { Hotspot, Point, RoomMap } from "@/lib/room-map";
import { cn } from "@/lib/utils";
import "./room.css";

// 그림 픽셀 기준 걷는 속도(초당). 방 끝에서 끝까지 6초 정도 걸린다.
const WALK_SPEED = 280;

export function toRoomPoint(event: ReactMouseEvent<HTMLElement>): Point | null {
  const box = event.currentTarget.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return null;
  return {
    x: ((event.clientX - box.left) / box.width) * ROOM.width,
    y: ((event.clientY - box.top) / box.height) * ROOM.height,
  };
}

// 같은 에이전트가 다시 불러온 뒤에도 같은 key를 갖게 해서, 순서가 바뀌어도 순간이동하지 않고 걸어가게 한다.
export function agentKeys(members: { agent_name: string; character: string; is_me: boolean }[]): string[] {
  const seen = new Map<string, number>();
  return members.map((member) => {
    if (member.is_me) return "me";
    const base = `${member.agent_name}-${member.character}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  });
}

type WalkingAgentProps = {
  x: number;
  y: number;
  size: number;
  // 그림 아래쪽 빈 여백을 잘라 발끝이 (x, y)에 닿게 하는 비율. 1이면 자르지 않는다.
  footRatio?: number;
  character: AgentCharacterId;
  label: string;
  dimmed?: boolean;
  selected?: boolean;
  bubble?: string;
  plate: ReactNode;
  plateClassName?: string;
  onSelect?: () => void;
};

// 위치가 바뀌면 순간이동하지 않고 거리만큼 시간을 들여 걸어간다. 다른 팀원 화면에서도 같은 방식으로 걸어간다.
export function WalkingAgent({ x, y, size, footRatio = 1, character, label, dimmed, selected, bubble, plate, plateClassName, onSelect }: WalkingAgentProps) {
  const [from, setFrom] = useState<Point>({ x, y });
  const [duration, setDuration] = useState(0);
  const [walking, setWalking] = useState(false);
  if (from.x !== x || from.y !== y) {
    const distance = Math.hypot(x - from.x, y - from.y);
    setFrom({ x, y });
    setDuration(distance / WALK_SPEED);
    setWalking(distance > 1);
  }

  const height = size * footRatio;
  const sprite = (
    <span className="room-agent-sprite block size-full overflow-hidden">
      <Image
        src={`/agents/${character}.webp`}
        alt=""
        width={512}
        height={512}
        sizes="160px"
        draggable={false}
        className={cn("w-full", dimmed && "opacity-55 grayscale", selected && "drop-shadow-[0_0_10px_#fbbf24]")}
      />
    </span>
  );

  return (
    <div
      className={cn("pointer-events-none absolute", walking && "room-agent-walking")}
      style={{
        left: pctX(x - size / 2),
        top: pctY(y - height),
        width: pctX(size),
        height: pctY(height),
        zIndex: 10 + Math.round(y),
        transitionProperty: "left, top",
        transitionDuration: `${duration}s`,
        transitionTimingFunction: "linear",
      }}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget) setWalking(false);
      }}
    >
      {bubble && !walking && (
        <span className="absolute bottom-[92%] left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[8px] font-semibold whitespace-nowrap text-[#1c2048] shadow sm:text-[11px]">
          {bubble}
        </span>
      )}
      {onSelect ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          aria-pressed={selected}
          aria-label={`${label}${selected ? " 선택됨. 가고 싶은 곳을 누르세요" : " 선택해서 움직이기"}`}
          title={selected ? "가고 싶은 곳을 누르세요" : "눌러서 선택한 뒤 가고 싶은 곳을 누르세요"}
          className="pointer-events-auto block size-full cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          {sprite}
        </button>
      ) : (
        <span role="img" aria-label={label} className="block size-full">{sprite}</span>
      )}
      <span
        className={cn(
          "absolute top-full left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-center text-[8px] leading-tight font-semibold whitespace-nowrap shadow sm:text-[11px]",
          plateClassName,
        )}
      >
        {plate}
      </span>
    </div>
  );
}

type RoomHotspotsProps = {
  map: RoomMap;
  // 지금 누군가 상호작용 중인 물건 id. 조명은 불이 켜진다.
  activeSpots: ReadonlySet<string>;
  highlight: boolean;
  disabled: boolean;
  onChoose: (hotspot: Hotspot) => void;
};

// 그림 속 의자·커피 머신·망원경 같은 물건 위에 투명한 버튼을 올린다.
export function RoomHotspots({ map, activeSpots, highlight, disabled, onChoose }: RoomHotspotsProps) {
  return (
    <>
      {map.hotspots.map((hotspot) => {
        const { rect } = hotspot;
        const lit = hotspot.glow && activeSpots.has(hotspot.id);
        return (
          <div key={hotspot.id}>
            {lit && (
              <span
                aria-hidden="true"
                className="room-glow pointer-events-none absolute rounded-full"
                style={{
                  left: pctX((rect.left + rect.right) / 2 - 160),
                  top: pctY(rect.top - 90),
                  width: pctX(320),
                  height: pctY(320),
                  zIndex: 5,
                }}
              />
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={(event) => {
                event.stopPropagation();
                onChoose(hotspot);
              }}
              aria-label={`${hotspot.label}: ${hotspot.pose === "sit" ? "가서 앉기" : "가서 상호작용하기"}`}
              title={`${hotspot.label} — ${hotspot.action}`}
              className={cn(
                "group absolute rounded-xl outline-offset-2 transition-colors enabled:cursor-pointer enabled:hover:bg-amber-200/20 enabled:hover:outline-2 enabled:hover:outline-amber-300 focus-visible:outline-2 focus-visible:outline-amber-400 disabled:cursor-default",
                highlight && "outline-2 outline-dashed outline-white/70",
              )}
              style={{
                left: pctX(rect.left),
                top: pctY(rect.top),
                width: pctX(rect.right - rect.left),
                height: pctY(rect.bottom - rect.top),
                zIndex: 6,
              }}
            >
              <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 rounded-md bg-[#1c2048]/90 px-1.5 py-0.5 text-[10px] whitespace-nowrap text-white group-enabled:group-hover:block">
                {hotspot.label}
              </span>
            </button>
          </div>
        );
      })}
    </>
  );
}

type MoverOptions = {
  map: RoomMap;
  // 움직일 수 없는 이유. 움직일 수 있으면 null.
  blockedReason: string | null;
  // 다른 에이전트가 앉아 있는 자리 id.
  occupied: ReadonlySet<string>;
  onMove: (target: RoomPosition) => void;
};

// 내 에이전트를 눌러 고른 뒤 바닥을 누르면 그곳으로, 물건을 누르면 그 물건 앞으로 걸어간다.
// 물건은 에이전트를 고르지 않고 바로 눌러도 된다.
export function useAgentMover({ map, blockedReason, occupied, onMove }: MoverOptions) {
  const [picked, setPicked] = useState(false);
  const [notice, setNotice] = useState("");
  const selected = picked && blockedReason === null;

  function go(target: RoomPosition) {
    setPicked(false);
    setNotice("");
    onMove(target);
  }

  function chooseHotspot(hotspot: Hotspot) {
    if (blockedReason) {
      setNotice(blockedReason);
      return;
    }
    if (hotspot.pose === "sit" && !hotspot.shared && occupied.has(hotspot.id)) {
      setNotice(`${hotspot.label}에는 이미 다른 에이전트가 앉아 있어요.`);
      return;
    }
    go({ x: hotspot.stand.x, y: hotspot.stand.y, spot: hotspot.id });
  }

  function clickFloor(point: Point | null) {
    if (!selected || !point) return;
    if (!map.isFloor(point)) {
      setNotice("그곳으로는 걸어갈 수 없어요. 바닥이나 물건을 눌러 주세요.");
      return;
    }
    go({ x: Math.round(point.x), y: Math.round(point.y), spot: null });
  }

  function toggleSelected() {
    setNotice("");
    setPicked((value) => !value);
  }

  return { selected, notice, chooseHotspot, clickFloor, toggleSelected };
}
