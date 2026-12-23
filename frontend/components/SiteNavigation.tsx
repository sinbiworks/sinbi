"use client";

import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { KeyRound, LayoutDashboard, LogIn, LogOut, Menu, Moon, Sun } from "lucide-react";
import { SiteLauncher } from "./SiteLauncher";
import { SiteLogo } from "./SiteLogo";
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
  const isAdmin = useSiteStore((state) => state.isAdmin);
  const loggingOut = useSiteStore((state) => state.loggingOut);
  const logout = useSiteStore((state) => state.logout);
  const storedDarkMode = useSyncExternalStore(subscribeToTheme, readStoredDarkMode, () => true);
  const [selectedDarkMode, setSelectedDarkMode] = useState<boolean>();
  const isDark = selectedDarkMode ?? storedDarkMode;
  const themeLabel = isDark ? "라이트 모드로 전환" : "다크 모드로 전환";

  useLayoutEffect(() => {
    // 하이드레이션 중 isDark는 서버 값(다크)이므로, 저장된 값을 직접 읽어 라이트 화면이 다크로 되돌아가지 않게 한다.
    document.documentElement.classList.toggle("dark", selectedDarkMode ?? readStoredDarkMode());
  }, [isDark, selectedDarkMode]);

  function toggleTheme() {
    const nextIsDark = !isDark;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduceMotion) {
      // 바뀐 테마를 동기로 그려야 새 화면으로 0.5초 동안 교차 페이드된다.
      document.startViewTransition(() => flushSync(() => setSelectedDarkMode(nextIsDark)));
    } else {
      setSelectedDarkMode(nextIsDark);
    }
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
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 pt-5 pb-3"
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
                    {isAdmin && (
                      <DropdownMenuItem asChild className={MENU_ITEM_CLASS}>
                        <Link href="/admin">
                          <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                          관리실
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild className={MENU_ITEM_CLASS}>
                      <Link href="/account/password">
                        <KeyRound className="size-4 shrink-0" aria-hidden="true" />
                        비밀번호 변경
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
              className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SiteLogo />
            </Link>
          </div>
        </div>

        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-3">
          {userEmail && (
            <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{userEmail}</span>
          )}
          <SiteLauncher />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={themeLabel}
            title={themeLabel}
            onClick={toggleTheme}
          >
            {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </Button>
        </div>
      </nav>
    </header>
  );
}
