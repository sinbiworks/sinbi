import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { CctvPage } from "./CctvPage";

export const metadata: Metadata = { title: "CCTV" };

export default function CctvRoute() {
  return (
    <ProjectWorldShell title="CCTV">
      <CctvPage />
    </ProjectWorldShell>
  );
}
