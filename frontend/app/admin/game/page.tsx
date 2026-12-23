import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { RoutineManager } from "./RoutineManager";

export const metadata: Metadata = { title: "게임 관리자" };

export default function AdminGamePage() {
  return (
    <ProjectWorldShell title="게임 관리자" parent={{ href: "/admin", label: "관리실" }}>
      <RoutineManager />
    </ProjectWorldShell>
  );
}
