"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import type { Inquiry, InquiryOverview } from "@/lib/api-contract";
import { useSiteStore } from "@/components/SiteProvider";
import { AgentSetup } from "@/components/AgentSetup";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LoginForm } from "../login/LoginForm";
import { AgentOffice } from "./AgentOffice";

type AdminTab = "home" | "members" | "inquiries" | "agents";

// 메일 관리는 탭 대신 /admin/mail 페이지로 이동한다.
const NAV_ITEMS: { id: AdminTab | "mail"; label: string }[] = [
  { id: "agents", label: "에이전트 사무실" },
  { id: "home", label: "관리 홈" },
  { id: "members", label: "회원 관리" },
  { id: "inquiries", label: "문의 관리" },
  { id: "mail", label: "메일 관리" },
];

export function AdminPanel() {
  return <AdminGate>{(userEmail) => <AdminContent key={userEmail} userEmail={userEmail} />}</AdminGate>;
}

// 로그인·관리자 권한을 확인한 뒤에만 관리자 화면을 보여준다.
export function AdminGate({ children }: { children: (userEmail: string) => ReactNode }) {
  const userEmail = useSiteStore((state) => state.userEmail);
  const isAdmin = useSiteStore((state) => state.isAdmin);
  const checkingSession = useSiteStore((state) => state.checkingSession);

  if (checkingSession) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <p role="status" className="text-sm text-muted-foreground">로그인 세션을 확인하고 있습니다.</p>
      </main>
    );
  }

  if (!userEmail) return <LoginForm />;
  if (!isAdmin) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <p role="alert" className="text-sm text-destructive">관리자 권한이 없습니다. ({userEmail})</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/">메인으로</Link>
        </Button>
      </main>
    );
  }
  return children(userEmail);
}

function AdminContent({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const setSession = useSiteStore((state) => state.setSession);
  const [tab, setTab] = useState<AdminTab>("agents");
  const [overview, setOverview] = useState<InquiryOverview | null>(null);
  const [inquiryError, setInquiryError] = useState("");

  useEffect(() => {
    let active = true;
    api("/admin/inquiries/overview")
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setSession(null, error.message);
          return;
        }
        setInquiryError(error instanceof Error ? error.message : "문의를 불러올 수 없습니다.");
      });
    return () => {
      active = false;
    };
  }, [setSession]);

  const currentTitle =
    NAV_ITEMS.find((item) => item.id === tab)?.label ?? "에이전트 사무실";

  return (
    <div className="dark flex w-full flex-1 flex-col bg-[#0c0d21] text-foreground md:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-[#383957] bg-[#11132b] p-4 md:w-56 md:border-r md:border-b-0 md:p-5">
        <div className="rounded-xl border border-[#383957] bg-[#181a33] px-3 py-2.5 text-center text-sm font-semibold">
          <span className="text-[#ffdf93]">✦ Sinbi</span> 관리실
        </div>
        <nav aria-label="관리자 메뉴" className="mt-3 flex gap-1 md:mt-6 md:flex-col">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.id === "mail" ? router.push("/admin/mail") : setTab(item.id))}
                className={`flex-1 rounded-xl border px-3 py-2 text-center text-sm whitespace-nowrap transition-colors md:w-full md:flex-none md:text-left ${
                  active
                    ? "border-[#ffdf93] bg-[#343455] font-semibold text-[#ffdf93]"
                    : "border-transparent text-[#bfc2dd] hover:bg-[#292d4e]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col p-5 md:p-10">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight whitespace-nowrap">{currentTitle}</h1>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">작업장 이동</Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90dvh] overflow-y-auto p-6 sm:max-w-4xl">
                <div>
                  <DialogTitle className="text-lg font-bold">에이전트 설정</DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-muted-foreground">
                    작업장에 데려갈 에이전트의 이름·역할·캐릭터를 정해 주세요.
                  </DialogDescription>
                </div>
                <AgentSetup />
              </DialogContent>
            </Dialog>
            <Button asChild variant="outline">
              <Link href="/lounge">라운지 이동</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">메인으로</Link>
            </Button>
          </div>
        </header>

        {(tab === "home" || tab === "inquiries") && !overview && (
          inquiryError
            ? <p role="alert" className="mt-4 text-sm text-destructive">{inquiryError}</p>
            : <p role="status" className="mt-4 text-sm">문의를 불러오는 중입니다.</p>
        )}

        {tab === "home" && overview && (
          <section className="mt-4 flex flex-col">
            <p className="text-sm text-foreground/80">
              답변을 기다리는 문의가 {overview.waiting_count}건 있어요.
            </p>

            <div className="mt-8 mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">최근 문의</h2>
              <button
                type="button"
                onClick={() => setTab("inquiries")}
                className="text-sm text-blue-600 underline-offset-4 hover:underline"
              >
                전체 보기
              </button>
            </div>

            <InquiryTable inquiries={overview.inquiries} />
          </section>
        )}

        {tab === "members" && (
          <section className="mt-6">
            <p className="text-sm text-muted-foreground">
              현재 로그인한 관리자 계정: {userEmail}
            </p>
          </section>
        )}

        {tab === "agents" && <AgentOffice
            onOpenAgent={(screen) => router.push(screen === "persona" ? "/admin/persona" : "/admin/mail")}
          />}

        {tab === "inquiries" && overview && (
          <section className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-foreground/80">
              전체 문의 {overview.total_count}건 (답변 대기 {overview.waiting_count}건)
            </p>
            <InquiryTable inquiries={overview.inquiries} />
          </section>
        )}
      </main>
    </div>
  );
}

function InquiryTable({ inquiries }: { inquiries: Inquiry[] }) {
  return (
    <table className="w-full border-collapse border border-foreground/40 text-sm">
      <thead>
        <tr className="border-b border-foreground/40 text-left">
          <th className="px-3 py-2.5 font-semibold">문의 제목</th>
          <th className="px-3 py-2.5 font-semibold whitespace-nowrap md:w-28">접수일</th>
          <th className="px-3 py-2.5 font-semibold whitespace-nowrap md:w-32">처리 상태</th>
        </tr>
      </thead>
      <tbody>
        {inquiries.map((inquiry) => (
          <tr key={inquiry.id} className="border-b border-foreground/30 last:border-b-0">
            <td className="px-3 py-2.5 break-keep">{inquiry.title}</td>
            <td className="px-3 py-2.5 whitespace-nowrap">{inquiry.date}</td>
            <td
              className={`px-3 py-2.5 whitespace-nowrap ${
                inquiry.status === "답변 대기"
                  ? "font-semibold text-red-700"
                  : "text-foreground/80"
              }`}
            >
              {inquiry.status}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
