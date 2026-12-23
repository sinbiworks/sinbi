import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export type MailSection = "inbox" | "write" | "contacts" | "invite";

const MAIL_LINKS: { id: MailSection; href: string; label: string }[] = [
  { id: "inbox", href: "/admin/mail", label: "메일 목록" },
  { id: "write", href: "/admin/mail/write", label: "메일 쓰기" },
  { id: "contacts", href: "/admin/mail/contacts", label: "주소록" },
  { id: "invite", href: "/admin/mail/invite", label: "팀 초대" },
];

// 메일 관리 화면 공통 머리글: 제목 옆에 메일 목록·메일 쓰기·주소록 이동 버튼을 둔다.
export function MailHeader({ active, children }: { active: MailSection; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
      <h1 className="text-2xl font-bold tracking-tight whitespace-nowrap">메일 관리</h1>
      <nav aria-label="메일 관리 메뉴" className="flex flex-wrap gap-2">
        {MAIL_LINKS.map((link) => (
          <Button
            key={link.id}
            asChild
            variant={link.id === active ? "default" : "outline"}
            aria-current={link.id === active ? "page" : undefined}
          >
            <Link href={link.href}>{link.label}</Link>
          </Button>
        ))}
      </nav>
      <div className="ml-auto flex gap-2">
        {children}
        <Button asChild variant="outline">
          <Link href="/admin">사무실로</Link>
        </Button>
      </div>
    </header>
  );
}
