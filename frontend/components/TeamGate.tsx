"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import type { TeamAccess } from "@/lib/api-contract";
import { useSiteStore } from "@/components/SiteProvider";
import { Button } from "@/components/ui/button";

type TeamGateChildren = ReactNode | ((access: TeamAccess) => ReactNode);

// 백엔드 /team-access가 1팀 팀원(또는 관리자)임을 확인해 준 뒤에만 children을 보여준다.
export function TeamGate({ children }: { children: TeamGateChildren }) {
  const userEmail = useSiteStore((state) => state.userEmail);
  const checkingSession = useSiteStore((state) => state.checkingSession);

  if (checkingSession) return <TeamNotice role="status">로그인 세션을 확인하고 있습니다.</TeamNotice>;
  if (!userEmail) {
    return (
      <TeamNotice role="alert" action={<Link href="/login">로그인하러 가기</Link>}>
        로그인한 1팀 팀원만 들어올 수 있습니다.
      </TeamNotice>
    );
  }
  return <TeamAccessCheck key={userEmail}>{children}</TeamAccessCheck>;
}

function TeamAccessCheck({ children }: { children: TeamGateChildren }) {
  const setSession = useSiteStore((state) => state.setSession);
  const [access, setAccess] = useState<TeamAccess | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api("/team-access")
      .then((result) => {
        if (active) setAccess(result);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        const detail = reason instanceof Error ? reason.message : "1팀 입장 확인에 실패했습니다.";
        if (reason instanceof ApiError && reason.status === 401) {
          setSession(null, detail);
          return;
        }
        setError(detail);
      });
    return () => {
      active = false;
    };
  }, [setSession]);

  if (error) return <TeamNotice role="alert" action={<Link href="/">메인으로</Link>}>{error}</TeamNotice>;
  if (!access) return <TeamNotice role="status">1팀 팀원인지 확인하고 있습니다.</TeamNotice>;
  return typeof children === "function" ? children(access) : children;
}

function TeamNotice({ role, action, children }: { role: "status" | "alert"; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto my-16 w-full max-w-md rounded-3xl bg-background/92 p-8 text-center text-foreground shadow-xl backdrop-blur">
      <p role={role}>{children}</p>
      {action && (
        <Button asChild variant="outline" className="mt-4">
          {action}
        </Button>
      )}
    </div>
  );
}
