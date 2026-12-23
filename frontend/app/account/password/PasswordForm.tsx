"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "@/lib/api";
import { useSiteStore } from "@/components/SiteProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const MIN_LENGTH = 8;

// 로그인한 사람이 현재 비밀번호를 확인받고 새 비밀번호로 바꾼다. 검증과 변경은 백엔드가 한다.
export function PasswordForm() {
  const userEmail = useSiteStore((state) => state.userEmail);
  const checkingSession = useSiteStore((state) => state.checkingSession);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (checkingSession) return <p role="status" className="p-6 text-sm sm:p-10">로그인 세션을 확인하고 있습니다.</p>;
  if (!userEmail) {
    return (
      <div className="flex flex-col items-start gap-4 p-6 sm:p-10">
        <p role="alert" className="text-sm">로그인한 뒤 비밀번호를 바꿀 수 있습니다.</p>
        <Button asChild variant="outline"><Link href="/login">로그인하러 가기</Link></Button>
      </div>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const current = fields.get("current_password");
    const next = fields.get("new_password");
    const confirm = fields.get("confirm_password");
    if (typeof current !== "string" || typeof next !== "string" || typeof confirm !== "string") return;
    if (next.length < MIN_LENGTH) {
      setError(`새 비밀번호는 ${MIN_LENGTH}자 이상이어야 합니다.`);
      return;
    }
    if (next !== confirm) {
      setError("새 비밀번호와 확인이 서로 다릅니다.");
      return;
    }
    setPending(true);
    setError("");
    setDone(false);
    try {
      await api("/account/password", { current_password: current, new_password: next });
      form.reset();
      setDone(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "비밀번호를 바꾸지 못했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-3 p-6 sm:p-10">
      <h1 className="text-2xl font-bold tracking-tight">비밀번호 변경</h1>
      <p className="text-sm text-muted-foreground">{userEmail} 계정의 비밀번호를 바꿉니다. 초대 메일로 받은 임시 비밀번호는 꼭 바꿔 주세요.</p>
      <label htmlFor="current_password" className="mt-2 text-sm font-semibold">현재 비밀번호</label>
      <Input id="current_password" name="current_password" type="password" autoComplete="current-password" required className="h-10 px-3" />
      <label htmlFor="new_password" className="text-sm font-semibold">새 비밀번호 ({MIN_LENGTH}자 이상)</label>
      <Input id="new_password" name="new_password" type="password" autoComplete="new-password" minLength={MIN_LENGTH} maxLength={72} required className="h-10 px-3" />
      <label htmlFor="confirm_password" className="text-sm font-semibold">새 비밀번호 확인</label>
      <Input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" minLength={MIN_LENGTH} maxLength={72} required className="h-10 px-3" />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {done && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 쓰세요.</p>}
      <Button type="submit" size="lg" className="mt-2" disabled={pending}>{pending ? "바꾸는 중…" : "비밀번호 바꾸기"}</Button>
    </form>
  );
}
