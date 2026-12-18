"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Cctv, LayoutGrid, Sparkles, Table2, Telescope } from "lucide-react";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";

const TILE_CLASS =
  "flex cursor-pointer flex-col items-center gap-2 rounded-xl px-2 py-3 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground";
const ICON_FRAME_CLASS = "grid size-11 place-items-center rounded-full bg-muted";

// 로그인·로그아웃·관리실은 햄버거 메뉴에만 두고, 런처는 사이트 화면 바로가기만 둔다.
const LAUNCHER_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/projects", label: "프로젝트", icon: Telescope },
  { href: "/persona", label: "페르소나", icon: Sparkles },
  { href: "/feature-work", label: "피처작업", icon: Table2 },
  { href: "/cctv", label: "CCTV", icon: Cctv },
];

export function SiteLauncher() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="앱 런처"
          title="앱 런처"
          className="data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
        >
          <LayoutGrid aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="z-50 grid w-60 max-w-[calc(100vw-1.5rem)] grid-cols-2 gap-1 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-lg"
      >
        {LAUNCHER_LINKS.map(({ href, label, icon: Icon }) => (
          <DropdownMenuItem key={href} asChild className={TILE_CLASS}>
            <Link href={href}>
              <span className={ICON_FRAME_CLASS}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
