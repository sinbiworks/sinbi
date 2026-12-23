"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Student, TeamInviteResult } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AdminGate } from "../AdminPanel";
import { MailHeader } from "./MailHeader";

const INVITE_TEAM = "1팀";

export function TeamInvite() {
  return <AdminGate>{() => <TeamInviteContent />}</AdminGate>;
}

// 1팀 팀원을 골라 임시 비밀번호가 담긴 초대 메일을 보낸다. 계정 준비와 발송은 백엔드가 한다.
function TeamInviteContent() {
  const [members, setMembers] = useState<Student[] | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [loadError, setLoadError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [results, setResults] = useState<TeamInviteResult[] | null>(null);

  useEffect(() => {
    let active = true;
    api("/admin/students")
      .then((data) => {
        if (!active) return;
        const team = data.students.filter((student) => student.team === INVITE_TEAM);
        setMembers(team);
        setSelected(team.map((student) => student.id));
      })
      .catch((failure: unknown) => {
        if (active) setLoadError(failure instanceof Error ? failure.message : "팀원 목록을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  function toggle(id: number) {
    setConfirming(false);
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function send() {
    if (sending || selected.length === 0) return;
    setSending(true);
    setSendError("");
    setResults(null);
    try {
      const response = await api("/admin/team-invites", { student_ids: selected, request_id: crypto.randomUUID() });
      setResults(response.results);
      setConfirming(false);
    } catch (failure) {
      setSendError(failure instanceof Error ? failure.message : "초대 메일을 보내지 못했습니다.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex flex-col gap-5 p-5 md:p-8">
      <MailHeader active="invite" />
      <div className="text-sm text-muted-foreground">
        <p>{INVITE_TEAM} 팀원에게 작업장 로그인 안내 메일을 보냅니다. 받는 사람마다 새 임시 비밀번호를 만들어 로그인 계정에 적용합니다.</p>
        <p className="mt-1 font-medium text-amber-600 dark:text-amber-400">
          이미 비밀번호를 바꾼 팀원에게 다시 보내면 그 비밀번호는 새 임시 비밀번호로 바뀝니다.
        </p>
      </div>

      {loadError && <p role="alert" className="text-sm text-destructive">{loadError}</p>}
      {!loadError && !members && <p role="status" className="text-sm">팀원 목록을 불러오는 중입니다.</p>}
      {members && members.length === 0 && <p className="text-sm text-muted-foreground">{INVITE_TEAM} 팀원이 없습니다.</p>}

      {members && members.length > 0 && (
        <fieldset disabled={sending} className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">받는 사람 ({selected.length}/{members.length}명)</legend>
          {members.map((member) => {
            const result = results?.find((item) => item.student_id === member.id);
            return (
              <label key={member.id} className="flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
                <input type="checkbox" checked={selected.includes(member.id)} onChange={() => toggle(member.id)} className="size-4" />
                <span className="font-semibold">{member.name}</span>
                <span className="text-muted-foreground">{member.email}</span>
                {result && (
                  <span role="status" className={cn("ml-auto text-xs font-medium", result.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
                    {result.message}
                  </span>
                )}
              </label>
            );
          })}
        </fieldset>
      )}

      <details className="rounded-xl border px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold">메일 내용 미리보기</summary>
        <div className="mt-3 space-y-3 whitespace-pre-line text-muted-foreground">
          <p className="font-semibold text-foreground">보내는 사람: hello@sinbiworks.com · 제목: [Sinbi] 1팀 작업장 로그인 안내</p>
          <p>{"(이름)님, 안녕하세요.\n\n1팀 프로젝트 작업장에 초대합니다.\n\n로그인 주소: https://sinbiworks.com/login\n아이디: (팀원 이메일)\n임시 비밀번호: (사람마다 새로 만든 16자리)\n\n로그인하면 라운지로 바로 들어갑니다. 에이전트 이름과 역할, 캐릭터를 정하고 작업장 이동을 눌러 주세요.\n처음 로그인한 뒤에는 왼쪽 위 메뉴의 '비밀번호 변경'에서 비밀번호를 꼭 바꿔 주세요.\n\n이 비밀번호는 다른 사람에게 알려 주지 마세요.\n궁금한 점은 이 메일에 답장하거나 김경식에게 물어봐 주세요."}</p>
        </div>
      </details>

      {sendError && <p role="alert" className="text-sm text-destructive">{sendError}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {confirming ? (
          <>
            <p className="mr-auto text-sm font-medium">{selected.length}명에게 임시 비밀번호를 새로 정하고 메일을 보낼까요?</p>
            <Button variant="outline" onClick={() => setConfirming(false)} disabled={sending}>취소</Button>
            <Button onClick={() => void send()} disabled={sending}>{sending ? "보내는 중…" : "보내기"}</Button>
          </>
        ) : (
          <Button onClick={() => setConfirming(true)} disabled={!members || selected.length === 0}>
            초대 메일 보내기
          </Button>
        )}
      </div>
    </section>
  );
}
