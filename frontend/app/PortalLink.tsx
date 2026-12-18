"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MouseEvent, ReactNode } from "react";

const ZOOM_MS = 700;

// 포털을 누르면 문 안쪽으로 화면이 확대된 뒤 프로젝트 페이지로 넘어간다.
export function PortalLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const router = useRouter();
  const [entering, setEntering] = useState(false);

  function enter(event: MouseEvent<HTMLAnchorElement>) {
    // 새 탭 열기 같은 수정 키 클릭과 동작 줄이기 설정에서는 기본 이동을 그대로 둔다.
    const modified = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (modified || entering || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    setEntering(true);
    window.setTimeout(() => router.push(href), ZOOM_MS);
  }

  return (
    <>
      <Link href={href} onClick={enter} data-entering={entering || undefined} className={`home-portal-link ${className}`}>
        {children}
      </Link>
      <div aria-hidden="true" data-entering={entering || undefined} className="home-portal-veil" />
    </>
  );
}
