"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Database, Monitor, Network, Save, Server } from "lucide-react";
import { api } from "@/lib/api";
import { AGENT_CHARACTERS, AGENT_NAME_MAX_LENGTH, TEAM_ROLES } from "@/lib/team-roles";
import type { AgentCharacterId, TeamRoleId } from "@/lib/team-roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ROLE_ICONS: Record<TeamRoleId, typeof Network> = { aa: Network, dba: Database, dev: Server, fe: Monitor };

const CHOICE_CLASS =
  "block cursor-pointer rounded-2xl border-2 transition-colors hover:border-amber-300 " +
  "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-amber-400";

// 에이전트 이름·역할·캐릭터를 정해 백엔드에 저장한다. 저장만 하거나 저장 후 작업장으로 이동한다. 라운지와 관리실이 함께 쓴다.
export function AgentSetup({ onSaved }: { onSaved?: () => void }) {
  const router = useRouter();
  const [agentName, setAgentName] = useState("");
  const [role, setRole] = useState<TeamRoleId | null>(null);
  const [character, setCharacter] = useState<AgentCharacterId | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  // 이미 설정한 에이전트가 있으면 그 값으로 채워 둔다. 불러오지 못하면 빈 칸으로 새로 설정한다.
  useEffect(() => {
    let active = true;
    api("/workshop/roles")
      .then(({ members }) => {
        const mine = members.find((member) => member.is_me);
        if (!active || !mine) return;
        setAgentName(mine.agent_name);
        setRole(mine.role);
        setCharacter(mine.character);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const trimmedName = agentName.trim();
  const ready = trimmedName.length > 0 && role !== null && character !== null;

  async function save(moveToWorkshop: boolean) {
    if (!ready || pending) return;
    setPending(true);
    setError("");
    setSavedMessage("");
    try {
      await api("/workshop/agent", { agent_name: trimmedName, role, character });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "에이전트 저장에 실패했습니다.");
      setPending(false);
      return;
    }
    onSaved?.();
    if (moveToWorkshop) {
      router.push("/workshop");
      return;
    }
    setSavedMessage("에이전트를 저장했습니다.");
    setPending(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(true);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset disabled={pending} className="flex flex-col gap-5">
        <div>
          <label htmlFor="agent-name" className="text-sm font-semibold">에이전트 이름</label>
          <Input
            id="agent-name"
            value={agentName}
            onChange={(event) => setAgentName(event.target.value)}
            maxLength={AGENT_NAME_MAX_LENGTH}
            placeholder="예: 별빛 설계자"
            className="mt-2 h-10 max-w-sm px-3"
            required
          />
        </div>

        <div role="radiogroup" aria-labelledby="agent-role-title">
          <p id="agent-role-title" className="text-sm font-semibold">역할</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_ROLES.map((item) => {
              const Icon = ROLE_ICONS[item.id];
              return (
                <label
                  key={item.id}
                  className={cn(CHOICE_CLASS, "p-4", role === item.id ? "border-amber-400 bg-amber-400/15" : "border-border")}
                >
                  <input type="radio" name="agent-role" value={item.id} checked={role === item.id}
                    onChange={() => setRole(item.id)} className="sr-only" />
                  <span className="flex items-center gap-2">
                    <Icon className="size-5" aria-hidden="true" />
                    <span className="font-bold tracking-wide">{item.code}</span>
                    <span className="text-sm">{item.label}</span>
                  </span>
                  <span className="mt-2 block text-xs text-muted-foreground">{item.description}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div role="radiogroup" aria-labelledby="agent-character-title">
          <p id="agent-character-title" className="text-sm font-semibold">캐릭터</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {AGENT_CHARACTERS.map((item) => (
              <label
                key={item.id}
                className={cn(CHOICE_CLASS, "p-2 text-center", character === item.id ? "border-amber-400 bg-amber-400/15" : "border-border")}
              >
                <input type="radio" name="agent-character" value={item.id} checked={character === item.id}
                  onChange={() => setCharacter(item.id)} className="sr-only" />
                <Image src={`/agents/${item.id}.webp`} alt="" width={512} height={512} sizes="96px" className="mx-auto size-20" />
                <span className="sr-only">{item.name}</span>
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {savedMessage && <p role="status" className="mr-auto text-sm text-muted-foreground">{savedMessage}</p>}
        {!ready && <p className="mr-auto text-sm text-muted-foreground">이름·역할·캐릭터를 모두 골라 주세요.</p>}
        <Button type="button" variant="outline" size="lg" onClick={() => void save(false)} disabled={!ready || pending}>
          <Save className="size-4" aria-hidden="true" />
          저장
        </Button>
        <Button type="submit" size="lg" disabled={!ready || pending}>
          {pending ? "저장 중…" : "작업장 이동"}
          {!pending && <ArrowRight className="size-4" aria-hidden="true" />}
        </Button>
      </div>
    </form>
  );
}
