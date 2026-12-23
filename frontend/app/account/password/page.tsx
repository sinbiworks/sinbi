import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "비밀번호 변경" };

export default function AccountPasswordPage() {
  return (
    <ProjectWorldShell title="비밀번호 변경" parent={{ href: "/lounge", label: "라운지" }}>
      <PasswordForm />
    </ProjectWorldShell>
  );
}
