import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { MailCompose } from "../MailCompose";

export const metadata: Metadata = { title: "메일 쓰기" };

export default function AdminMailWritePage() {
  return (
    <ProjectWorldShell title="메일 쓰기" parent={{ href: "/admin/mail", label: "메일 관리" }}>
      <MailCompose />
    </ProjectWorldShell>
  );
}
