import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { MailInbox } from "./MailInbox";

export const metadata: Metadata = { title: "메일 관리" };

export default function AdminMailPage() {
  return (
    <ProjectWorldShell title="메일 관리" parent={{ href: "/admin", label: "관리실" }}>
      <MailInbox />
    </ProjectWorldShell>
  );
}
