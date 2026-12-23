import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { TeamInvite } from "../TeamInvite";

export const metadata: Metadata = { title: "팀 초대" };

export default function AdminMailInvitePage() {
  return (
    <ProjectWorldShell title="팀 초대" parent={{ href: "/admin/mail", label: "메일 관리" }}>
      <TeamInvite />
    </ProjectWorldShell>
  );
}
