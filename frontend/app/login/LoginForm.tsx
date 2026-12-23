"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, API_BASE } from "@/lib/api";
import { useSiteStore } from "@/components/SiteProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const userEmail = useSiteStore((state) => state.userEmail);
  const isAdmin = useSiteStore((state) => state.isAdmin);
  const checkingSession = useSiteStore((state) => state.checkingSession);
  const setSession = useSiteStore((state) => state.setSession);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // 관리자는 관리실로, 백엔드가 1팀 팀원으로 확인해 준 사람은 라운지로, 나머지는 메인으로 보낸다.
  useEffect(() => {
    if (!userEmail) return;
    if (isAdmin) {
      router.replace("/admin");
      return;
    }
    let active = true;
    api("/team-access")
      .then(() => {
        if (active) router.replace("/lounge");
      })
      .catch(() => {
        if (active) router.replace("/");
      });
    return () => {
      active = false;
    };
  }, [router, userEmail, isAdmin]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || checkingSession || userEmail) return;
    const fields = new FormData(event.currentTarget);
    const email = fields.get("email");
    const password = fields.get("password");
    if (typeof email !== "string" || typeof password !== "string") {
      setError("이메일과 비밀번호를 입력해 주세요.");
      return;
    }
    setError("");
    setPending(true);

    try {
      await api("/login", { email, password });
      const user = await api("/me");
      setSession(user);
    } catch (error) {
      setError(error instanceof Error ? error.message : "로그인에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <h1>신비 로그인</h1>
        <p>등록된 이메일로 로그인하세요.</p>
        <label htmlFor="email">이메일</label>
        <Input id="email" name="email" type="email" autoComplete="username" className="h-9 px-3 text-sm dark:bg-transparent"
          placeholder="example@email.com" required />
        <label htmlFor="password">비밀번호</label>
        <Input id="password" name="password" type="password" className="h-9 px-3 text-sm dark:bg-transparent"
          autoComplete="current-password" required />
        {error && <p role="alert">{error}</p>}
        <Button type="submit" size="lg" className="mt-2 px-4" disabled={checkingSession || pending || Boolean(userEmail)}>
          {pending ? "로그인 중…" : "로그인"}
        </Button>
        <Button asChild variant="outline" size="lg" className="px-4">
          <a href={`${API_BASE}/auth/google/login`}>구글로 로그인</a>
        </Button>
      </form>
    </main>
  );
}
