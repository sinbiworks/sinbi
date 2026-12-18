import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { SajuPage } from "./SajuPage";

export const metadata: Metadata = { title: "사주팔자" };

export default function SajuRoute() {
  return (
    <ProjectWorldShell title="사주팔자" parent={{ href: "/persona", label: "Persona" }}>
      <SajuPage />
    </ProjectWorldShell>
  );
}
