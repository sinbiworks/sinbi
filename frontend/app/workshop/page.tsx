import type { Metadata } from "next";
import { ProjectWorldShell } from "@/components/ProjectWorldShell";
import { TeamGate } from "@/components/TeamGate";
import { WorkshopDesk } from "./WorkshopDesk";

export const metadata: Metadata = { title: "작업장" };

// 라운지에서 고른 역할을 맡아 일하는 작업장. 입장 여부는 백엔드 /team-access가 판단한다.
export default function WorkshopPage() {
  return (
    <ProjectWorldShell title="작업장" parent={{ href: "/lounge", label: "라운지" }}>
      <TeamGate>
        <WorkshopDesk />
      </TeamGate>
    </ProjectWorldShell>
  );
}
