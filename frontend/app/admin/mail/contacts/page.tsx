import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { ContactBook } from "../ContactBook";

export const metadata: Metadata = { title: "주소록" };

export default function AdminMailContactsPage() {
  return (
    <ProjectWorldShell title="주소록" parent={{ href: "/admin/mail", label: "메일 관리" }}>
      <ContactBook />
    </ProjectWorldShell>
  );
}
