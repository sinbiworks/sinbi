"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "@/lib/api";
import type { Routine } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";
import { AdminGate } from "../AdminPanel";
import { ReportBoard } from "./ReportBoard";

const TITLE_MAX = 100;
const CONTENT_MAX = 5000;

const EXAMPLE = {
  title: "지난밤 개발 보고",
  content: `매일 아침 7시(한국 시간)에 "지난밤 개발 보고" 루틴을 실행해줘.

1. 대상: GitHub 저장소 [계정/저장소이름]
2. 범위: 전날 저녁 6시부터 오늘 아침 7시까지의 커밋, PR, 이슈
3. 형식: 한국어로 짧게
   - 되는 것
   - 안 되는 것
   - 다음 할 일
   - 근거: 커밋 링크
4. 보내기: [관리자 메일 주소]로 메일 발송, 제목은 "[개발 보고] 날짜"
5. 변경이 없으면 "변경 없음" 한 줄만 보내줘.
6. 확인하지 못한 것은 추측하지 말고 "확인 불가"라고 써줘.
7. 코드 수정, 머지, 배포는 하지 마.`,
};

type Draft = { id: string | null; title: string; content: string };
const EMPTY: Draft = { id: null, title: "", content: "" };

export function RoutineManager() {
  return <AdminGate>{() => <GameDesk />}</AdminGate>;
}

const TABS = [
  { id: "reports", label: "아침 보고" },
  { id: "routines", label: "루틴" },
] as const;

// 게임 관리자 화면: 아침 보고(받은 개발일지)와 루틴 지시문 보관을 탭으로 나눈다.
function GameDesk() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("reports");

  return (
    <section className="flex flex-col gap-5 p-5 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image src="/admin/hq/sinbi-game-developer.webp" alt="" width={512} height={512} className="size-16 shrink-0" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">게임 관리자</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              아침마다 받은 개발일지를 보고, 루틴 지시문을 저장해 두는 곳이에요. 자동으로 실행하거나 메일을 보내지는 않아요.
            </p>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin">에이전트 사무실로</Link>
        </Button>
      </header>

      <div role="tablist" aria-label="게임 관리자 메뉴" className="flex gap-2">
        {TABS.map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            variant={tab === item.id ? "default" : "outline"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <div role="tabpanel">{tab === "reports" ? <ReportBoard /> : <RoutineDesk />}</div>
    </section>
  );
}

// 관리자가 루틴 지시문을 저장·수정·삭제한다. 이 화면은 지시문을 보관만 하고 실행하거나 예약하지 않는다.
function RoutineDesk() {
  const [routines, setRoutines] = useState<Routine[] | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const loadRoutines = useCallback(async () => {
    try {
      const result = await api("/admin/routines");
      setRoutines(result.routines);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "루틴을 불러오지 못했습니다.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    api("/admin/routines")
      .then((result) => {
        if (active) setRoutines(result.routines);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "루틴을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setMessage("");
    if (!draft.title.trim() || !draft.content.trim()) {
      setError("제목과 내용을 모두 입력해 주세요.");
      return;
    }
    setSaving(true);
    try {
      await api("/admin/routines/save", draft);
      setMessage(draft.id ? "루틴을 고쳤어요." : "루틴을 저장했어요.");
      setDraft(EMPTY);
      await loadRoutines();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "루틴을 저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(routine: Routine) {
    if (confirmId !== routine.id) {
      setConfirmId(routine.id);
      return;
    }
    setDeletingId(routine.id);
    setError("");
    setMessage("");
    try {
      await api("/admin/routines/delete", { id: routine.id });
      if (draft.id === routine.id) setDraft(EMPTY);
      setMessage(`'${routine.title}' 루틴을 지웠어요.`);
      await loadRoutines();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "루틴을 지우지 못했습니다.");
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">{draft.id ? "루틴 고치기" : "새 루틴"}</h2>
          {!draft.id && (
            <Button type="button" variant="outline" size="sm" onClick={() => setDraft({ id: null, ...EXAMPLE })}>
              예시 불러오기
            </Button>
          )}
        </div>
        <label className="flex flex-col gap-1 text-sm font-medium">
          제목
          <input
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            maxLength={TITLE_MAX}
            required
            placeholder="예: 지난밤 개발 보고"
            className="rounded-lg border bg-background px-3 py-2 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          내용
          <textarea
            value={draft.content}
            onChange={(event) => setDraft({ ...draft, content: event.target.value })}
            maxLength={CONTENT_MAX}
            required
            rows={14}
            placeholder="루틴이 할 일을 적어 주세요. 대상, 범위, 형식, 보내는 곳, 하지 말아야 할 일을 적어 두면 좋아요."
            className="rounded-lg border bg-background px-3 py-2 font-mono text-sm font-normal leading-relaxed"
          />
          <span className="self-end text-xs font-normal text-muted-foreground">{draft.content.length} / {CONTENT_MAX}</span>
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{message}</p>}
        <div className="flex justify-end gap-2">
          {(draft.id || draft.title || draft.content) && (
            <Button type="button" variant="outline" onClick={() => setDraft(EMPTY)} disabled={saving}>
              {draft.id ? "고치기 취소" : "비우기"}
            </Button>
          )}
          <Button type="submit" disabled={saving}>{saving ? "저장 중…" : draft.id ? "고친 내용 저장" : "저장"}</Button>
        </div>
      </form>

      <section aria-labelledby="routine-list-title" className="flex flex-col gap-3">
        <h2 id="routine-list-title" className="font-bold">저장된 루틴</h2>
        {routines === null && !error && <p role="status" className="text-sm text-muted-foreground">루틴을 불러오고 있습니다.</p>}
        {routines?.length === 0 && <p className="text-sm text-muted-foreground">아직 저장된 루틴이 없어요.</p>}
        {routines?.map((routine) => (
          <article key={routine.id} className="rounded-2xl border p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold">{routine.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">마지막 저장 {routine.updated_at}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDraft({ id: routine.id, title: routine.title, content: routine.content });
                    setMessage("");
                    setError("");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  고치기
                </Button>
                <Button
                  type="button"
                  variant={confirmId === routine.id ? "destructive" : "outline"}
                  size="sm"
                  disabled={deletingId === routine.id}
                  onClick={() => void handleDelete(routine)}
                  onBlur={() => setConfirmId((id) => (id === routine.id ? null : id))}
                >
                  {deletingId === routine.id ? "지우는 중…" : confirmId === routine.id ? "정말 지우기" : "삭제"}
                </Button>
              </div>
            </div>
            <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-muted/50 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap">
              {routine.content}
            </pre>
          </article>
        ))}
      </section>
    </section>
  );
}
