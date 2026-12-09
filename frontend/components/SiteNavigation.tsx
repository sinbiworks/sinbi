"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { LayoutDashboard, LogIn, LogOut, Menu, Moon, Sun } from "lucide-react";
import sinbisajuIcon from "../assets/sinbisaju.png";
import titanicIcon from "../assets/titanic.png";
import { useSiteStore } from "./SiteProvider";
import { SiteShortcuts } from "./SiteShortcuts";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "./ui/dropdown-menu";

const THEME_STORAGE_KEY = "sinbi-theme";
const MENU_ITEM_CLASS =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50";

function subscribeToTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readStoredDarkMode() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) !== "light";
  } catch {
    return true;
  }
}

export function SiteNavigation() {
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const userEmail = useSiteStore((state) => state.userEmail);
  const loggingOut = useSiteStore((state) => state.loggingOut);
  const logout = useSiteStore((state) => state.logout);
  const storedDarkMode = useSyncExternalStore(subscribeToTheme, readStoredDarkMode, () => true);
  const [selectedDarkMode, setSelectedDarkMode] = useState<boolean>();
  const isDark = selectedDarkMode ?? storedDarkMode;
  const themeLabel = isDark ? "라이트 모드로 전환" : "다크 모드로 전환";

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  function toggleTheme() {
    const nextIsDark = !isDark;
    setSelectedDarkMode(nextIsDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextIsDark ? "dark" : "light");
    } catch {
      // 저장할 수 없는 브라우저에서도 현재 테마는 적용합니다.
    }
  }

  async function handleLogout() {
    if (await logout()) router.replace("/");
  }

  return (
    <header className="sticky top-0 z-40 bg-background">
      <nav
        aria-label="주 내비게이션"
        className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5 pr-17 pb-3 pl-6"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-2.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="secondary" size="icon" className="rounded-full" aria-label="메인 메뉴">
                  <Menu aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                sideOffset={8}
                collisionPadding={12}
                className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-96 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
              >
                {userEmail ? (
                  <>
                    <DropdownMenuLabel className="truncate px-2.5 py-2 text-xs text-muted-foreground">
                      {userEmail}
                    </DropdownMenuLabel>
                    <DropdownMenuItem asChild className={MENU_ITEM_CLASS}>
                      <Link href="/admin">
                        <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                        관리실
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem className={MENU_ITEM_CLASS} onSelect={() => void handleLogout()} disabled={loggingOut}>
                      <LogOut className="size-4 shrink-0" aria-hidden="true" />
                      로그아웃
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem asChild className={MENU_ITEM_CLASS}>
                    <Link href="/login">
                      <LogIn className="size-4 shrink-0" aria-hidden="true" />
                      로그인
                    </Link>
                  </DropdownMenuItem>
                )}
                <SiteShortcuts />
              </DropdownMenuContent>
            </DropdownMenu>
            <Link
              href="/"
              aria-label="Sinbi 홈"
              aria-current={segment === null ? "page" : undefined}
              className="rounded-sm text-2xl font-bold tracking-tight focus-visible:ring-2 focus-visible:ring-ring"
            >
              Sinbi
            </Link>
          </div>
          <Button asChild variant="outline">
            <Link href="/titanic" aria-current={segment === "titanic" ? "page" : undefined}>
              <Image src={titanicIcon} alt="" width={24} height={24} className="shrink-0 dark:invert" />
              타이타닉
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sinbisaju" aria-current={segment === "sinbisaju" ? "page" : undefined}>
              <Image src={sinbisajuIcon} alt="" width={24} height={24} className="shrink-0" />
              신비사주
            </Link>
          </Button>
        </div>

        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-3">
          <Button asChild variant="outline">
            <Link href="/#conversation">대화기록</Link>
          </Button>
          {userEmail ? (
            <>
              <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{userEmail}</span>
              <Button asChild variant="outline">
                <Link href="/admin" aria-current={segment === "admin" ? "page" : undefined}>관리실</Link>
              </Button>
              <Button variant="outline" type="button" onClick={() => void handleLogout()} disabled={loggingOut}>
                {loggingOut ? "로그아웃 중…" : "로그아웃"}
              </Button>
            </>
          ) : (
            <Button asChild variant="outline">
              <Link href="/login" aria-current={segment === "login" ? "page" : undefined}>로그인</Link>
            </Button>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="absolute top-5 right-6"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={toggleTheme}
        >
          {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
      </nav>
    </header>
  );
}
