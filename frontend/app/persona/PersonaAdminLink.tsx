"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { useSiteStore } from "@/components/SiteProvider";

// 관리자에게만 사주 관리자 페이지로 가는 바로가기를 보여준다.
export function PersonaAdminLink() {
  const isAdmin = useSiteStore((state) => state.isAdmin);
  if (!isAdmin) return null;

  return (
    <Link
      href="/admin/persona"
      className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-[#1c2048] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#2a3068]"
    >
      <Settings className="size-4" aria-hidden="true" />
      사주 관리자
    </Link>
  );
}
