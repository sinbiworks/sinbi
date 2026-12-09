"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useSiteStore } from "@/components/SiteProvider";
import { Button } from "@/components/ui/button";
import { LoginForm } from "../login/LoginForm";

type AdminTab = "home" | "members" | "inquiries";

type Inquiry = {
  id: number;
  title: string;
  date: string;
  status: "답변 대기" | "답변 완료";
};

const NAV_ITEMS: { id: AdminTab; label: string }[] = [
  { id: "home", label: "관리 홈" },
  { id: "members", label: "회원 관리" },
  { id: "inquiries", label: "문의 관리" },
];

export function AdminPanel() {
  const userEmail = useSiteStore((state) => state.userEmail);
  const checkingSession = useSiteStore((state) => state.checkingSession);

  if (checkingSession) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <p role="status" className="text-sm text-muted-foreground">로그인 세션을 확인하고 있습니다.</p>
      </main>
    );
  }

  return userEmail ? <AdminContent key={userEmail} userEmail={userEmail} /> : <LoginForm />;
}

function AdminContent({ userEmail }: { userEmail: string }) {
  const setSession = useSiteStore((state) => state.setSession);
  const [tab, setTab] = useState<AdminTab>("home");
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null);
  const [inquiryError, setInquiryError] = useState("");
  const waitingCount = inquiries?.filter(
    (inquiry) => inquiry.status === "답변 대기"
  ).length;

  useEffect(() => {
    let active = true;
    api<Inquiry[]>("/admin/inquiries")
      .then((data) => {
        if (active) setInquiries(data);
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
    NAV_ITEMS.find((item) => item.id === tab)?.label ?? "관리 홈";

  return (
    <div className="flex w-full flex-1 bg-background text-foreground">
      <aside className="flex w-56 shrink-0 flex-col border-r border-foreground/40 p-5">
        <div className="border border-foreground/40 bg-muted/60 px-3 py-2.5 text-center text-sm font-semibold">
          신비 관리실
        </div>
        <nav aria-label="관리자 메뉴" className="mt-6 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? "bg-accent font-semibold text-accent-foreground"
                    : "text-foreground/80 hover:bg-muted/60"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex flex-1 flex-col p-8 md:p-10">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight">{currentTitle}</h1>
          <Button asChild variant="outline">
            <Link href="/">메인으로</Link>
          </Button>
        </header>

        {tab !== "members" && !inquiries && (
          inquiryError
            ? <p role="alert" className="mt-4 text-sm text-destructive">{inquiryError}</p>
            : <p role="status" className="mt-4 text-sm">문의를 불러오는 중입니다.</p>
        )}

        {tab === "home" && inquiries && (
          <section className="mt-4 flex flex-col">
            <p className="text-sm text-foreground/80">
              답변을 기다리는 문의가 {waitingCount}건 있어요.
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

            <InquiryTable inquiries={inquiries} />
          </section>
        )}

        {tab === "members" && (
          <section className="mt-6">
            <p className="text-sm text-muted-foreground">
              현재 로그인한 관리자 계정: {userEmail}
            </p>
          </section>
        )}

        {tab === "inquiries" && inquiries && (
          <section className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-foreground/80">
              전체 문의 {inquiries.length}건 (답변 대기 {waitingCount}건)
            </p>
            <InquiryTable inquiries={inquiries} />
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
          <th className="w-28 px-3 py-2.5 font-semibold">접수일</th>
          <th className="w-32 px-3 py-2.5 font-semibold">처리 상태</th>
        </tr>
      </thead>
      <tbody>
        {inquiries.map((inquiry) => (
          <tr key={inquiry.id} className="border-b border-foreground/30 last:border-b-0">
            <td className="px-3 py-2.5">{inquiry.title}</td>
            <td className="px-3 py-2.5">{inquiry.date}</td>
            <td
              className={`px-3 py-2.5 ${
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
