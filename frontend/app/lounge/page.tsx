import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { preloadProjectWorld } from "@/components/ProjectWorldShell";
import "@/components/project-world.css";
import { LoungeAdminLink } from "./LoungeAdminLink";
import { LoungeGate } from "./LoungeGate";
import "./lounge.css";

export const metadata: Metadata = { title: "라운지" };

// 팀원이 로그인한 뒤 가장 먼저 보는 공용 라운지. 역할을 골라 작업장으로 간다. 입장 여부는 백엔드 /team-access가 판단한다.
export default function LoungePage() {
  preloadProjectWorld();

  return (
    <main className="projects-world">
      <div className="projects-world-bg" aria-hidden="true" />
      <div className="lounge-inner">
        <Link href="/" className="lounge-home-link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          홈으로
        </Link>
        <LoungeAdminLink />
        <LoungeGate />
      </div>
    </main>
  );
}
