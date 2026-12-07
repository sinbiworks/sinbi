import { useState } from "react";
import { Button } from "@/components/ui/button";

type AdminTab = "home" | "members" | "inquiries";

type Inquiry = {
  id: number;
  title: string;
  date: string;
  status: "답변 대기" | "답변 완료";
};

const INITIAL_INQUIRIES: Inquiry[] = [
  { id: 1, title: "대화 기록은 어디에서 확인하나요?", date: "12.07", status: "답변 대기" },
  { id: 2, title: "일정 알림 시간을 바꾸고 싶어요", date: "12.07", status: "답변 대기" },
  { id: 3, title: "비밀번호 변경은 어떻게 하나요?", date: "12.06", status: "답변 완료" },
];

const NAV_ITEMS: { id: AdminTab; label: string }[] = [
  { id: "home", label: "관리 홈" },
  { id: "members", label: "회원 관리" },
  { id: "inquiries", label: "문의 관리" },
];

type AdminPageProps = {
  userEmail: string;
  onLogout: () => void;
};

export function AdminPage({ userEmail, onLogout }: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>("home");
  const waitingCount = INITIAL_INQUIRIES.filter(
    (inquiry) => inquiry.status === "답변 대기"
  ).length;

  const currentTitle =
    NAV_ITEMS.find((item) => item.id === tab)?.label ?? "관리 홈";

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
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
                    ? "bg-slate-200 font-semibold text-foreground"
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
          <Button variant="outline" type="button" onClick={onLogout}>
            로그아웃
          </Button>
        </header>

        {tab === "home" && (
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

            <InquiryTable inquiries={INITIAL_INQUIRIES} />
          </section>
        )}

        {tab === "members" && (
          <section className="mt-6">
            <p className="text-sm text-muted-foreground">
              현재 로그인한 관리자 계정: {userEmail}
            </p>
          </section>
        )}

        {tab === "inquiries" && (
          <section className="mt-6 flex flex-col gap-3">
            <p className="text-sm text-foreground/80">
              전체 문의 {INITIAL_INQUIRIES.length}건 (답변 대기 {waitingCount}건)
            </p>
            <InquiryTable inquiries={INITIAL_INQUIRIES} />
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
            <td className="px-3 py-2.5">
              <a
                href={`#inquiry-${inquiry.id}`}
                onClick={(event) => event.preventDefault()}
                className="text-blue-600 underline underline-offset-2 hover:text-blue-800"
              >
                {inquiry.title}
              </a>
            </td>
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
