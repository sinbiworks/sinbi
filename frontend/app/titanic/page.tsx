import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { TitanicPage } from "./TitanicPage";

export const metadata: Metadata = { title: "타이타닉" };

export default function TitanicRoute() {
  return (
    <ProjectWorldShell title="타이타닉">
      <TitanicPage />
    </ProjectWorldShell>
  );
}
