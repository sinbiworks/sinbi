"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cctv, LayoutDashboard, LayoutGrid, LockKeyhole, LogOut, SlidersHorizontal } from "lucide-react";
import sinbisajuIcon from "../assets/sinbisaju.png";
import titanicIcon from "../assets/titanic.png";
import { useSiteStore } from "./SiteProvider";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";

const TILE_CLASS =
  "flex cursor-pointer flex-col items-center gap-2 rounded-xl px-2 py-3 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground";
const ICON_FRAME_CLASS = "grid size-11 place-items-center rounded-full bg-muted";

export function SiteLauncher() {
  const router = useRouter();
  const userEmail = useSiteStore((state) => state.userEmail);
  const isAdmin = useSiteStore((state) => state.isAdmin);
  const loggingOut = useSiteStore((state) => state.loggingOut);
  const logout = useSiteStore((state) => state.logout);

  async function handleLogout() {
    if (await logout()) router.replace("/");
  }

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
        className="z-50 grid w-80 max-w-[calc(100vw-1.5rem)] grid-cols-3 gap-1 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-lg"
      >
        {userEmail ? (
          <>
            <DropdownMenuItem className={TILE_CLASS} onSelect={() => void handleLogout()} disabled={loggingOut}>
              <span className={ICON_FRAME_CLASS}>
                <LogOut className="size-6" aria-hidden="true" />
              </span>
              {loggingOut ? "로그아웃 중…" : "로그아웃"}
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem asChild className={TILE_CLASS}>
                <Link href="/admin">
                  <span className={ICON_FRAME_CLASS}>
                    <LayoutDashboard className="size-6" aria-hidden="true" />
                  </span>
                  관리실
                </Link>
              </DropdownMenuItem>
            )}
          </>
        ) : (
          <DropdownMenuItem asChild className={TILE_CLASS}>
            <Link href="/login">
              <span className={ICON_FRAME_CLASS}>
                <LockKeyhole className="size-6" aria-hidden="true" />
              </span>
              로그인
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild className={TILE_CLASS}>
          <Link href="/feature-work">
            <span className={ICON_FRAME_CLASS}>
              <SlidersHorizontal className="size-6" aria-hidden="true" />
            </span>
            피처작업
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={TILE_CLASS}>
          <Link href="/titanic">
            <span className={ICON_FRAME_CLASS}>
              <Image src={titanicIcon} alt="" width={36} height={36} className="size-9 dark:invert" />
            </span>
            타이타닉
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={TILE_CLASS}>
          <Link href="/cctv">
            <span className={ICON_FRAME_CLASS}>
              <Cctv className="size-6" aria-hidden="true" />
            </span>
            CCTV
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={TILE_CLASS}>
          <Link href="/sinbisaju">
            <span className={ICON_FRAME_CLASS}>
              <Image src={sinbisajuIcon} alt="" width={36} height={36} className="size-9" />
            </span>
            신비사주
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
