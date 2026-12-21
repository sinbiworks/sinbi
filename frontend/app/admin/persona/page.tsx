import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { PersonaManager } from "./PersonaManager";

export const metadata: Metadata = { title: "사주 관리자" };

export default function AdminPersonaPage() {
  return (
    <ProjectWorldShell title="사주 관리자" parent={{ href: "/admin", label: "관리실" }}>
      <PersonaManager />
    </ProjectWorldShell>
  );
}
