import { useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { LayoutDashboard, LogIn, LogOut, Mail, Menu, Moon, Sun } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import titanicIcon from "../assets/titanic.png";
import { ContactMailDialog } from "./ContactMailDialog";
import { SiteShortcuts } from "./SiteShortcuts";
import { Button } from "./ui/button";

export type SitePage = "main" | "login" | "admin" | "titanic";
export const TITANIC_PATH = "/titanic.html";

const THEME_STORAGE_KEY = "sinbi-theme";
const MENU_ITEM_CLASS =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50";

type SiteNavigationProps = {
  page: SitePage;
  userEmail: string | null;
  loggingOut: boolean;
  onNavigate: (page: SitePage) => void;
  onConversation: () => void;
  onLogout: () => void;
};

export function SiteNavigation({
  page, userEmail, loggingOut, onNavigate, onConversation, onLogout,
}: SiteNavigationProps) {
  const [mailOpen, setMailOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) !== "light";
    } catch {
      return true;
    }
  });
  const menuButton = useRef<HTMLButtonElement>(null);
  const openMailAfterMenuClose = useRef(false);
  const themeLabel = isDark ? "라이트 모드로 전환" : "다크 모드로 전환";

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    } catch {
      // 저장할 수 없는 브라우저에서도 현재 테마는 적용합니다.
    }
  }, [isDark]);

  function followPageLink(event: MouseEvent<HTMLAnchorElement>, nextPage: SitePage) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(nextPage);
  }

  return (
    <header className="sticky top-0 z-40 bg-background">
      <nav
        aria-label="주 내비게이션"
        className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5 pr-17 pb-3 pl-6"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-2.5">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button ref={menuButton} type="button" variant="secondary" size="icon" className="rounded-full" aria-label="메인 메뉴">
                  <Menu aria-hidden="true" />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="start"
                  sideOffset={8}
                  collisionPadding={12}
                  className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-96 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
                  onCloseAutoFocus={(event) => {
                    if (!openMailAfterMenuClose.current) return;
                    event.preventDefault();
                    openMailAfterMenuClose.current = false;
                    setMailOpen(true);
                  }}
                >
                  {userEmail ? (
                    <>
                      <DropdownMenu.Label className="truncate px-2.5 py-2 text-xs text-muted-foreground">
                        {userEmail}
                      </DropdownMenu.Label>
                      <DropdownMenu.Item className={MENU_ITEM_CLASS} onSelect={() => onNavigate("admin")}>
                        <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                        관리실
                      </DropdownMenu.Item>
                      <DropdownMenu.Item className={MENU_ITEM_CLASS} onSelect={onLogout} disabled={loggingOut}>
                        <LogOut className="size-4 shrink-0" aria-hidden="true" />
                        로그아웃
                      </DropdownMenu.Item>
                    </>
                  ) : (
                    <DropdownMenu.Item className={MENU_ITEM_CLASS} onSelect={() => onNavigate("login")}>
                      <LogIn className="size-4 shrink-0" aria-hidden="true" />
                      로그인
                    </DropdownMenu.Item>
                  )}
                  <DropdownMenu.Item
                    className={MENU_ITEM_CLASS}
                    onSelect={() => { openMailAfterMenuClose.current = true; }}
                  >
                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                    메일
                  </DropdownMenu.Item>
                  <SiteShortcuts />
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <a
              href="/"
              aria-label="Sinbi 홈"
              aria-current={page === "main" ? "page" : undefined}
              className="rounded-sm text-2xl font-bold tracking-tight focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(event) => followPageLink(event, "main")}
            >
              Sinbi
            </a>
          </div>
          <Button asChild variant="outline">
            <a
              href={TITANIC_PATH}
              aria-current={page === "titanic" ? "page" : undefined}
              onClick={(event) => followPageLink(event, "titanic")}
            >
              <img src={titanicIcon} alt="" width={24} height={24} className="shrink-0 dark:invert" />
              타이타닉
            </a>
          </Button>
        </div>

        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-3">
          <Button variant="outline" type="button" onClick={onConversation}>
            대화기록
          </Button>
          {userEmail ? (
            <>
              <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{userEmail}</span>
              <Button variant="outline" type="button" onClick={() => onNavigate("admin")}>
                관리실
              </Button>
              <Button variant="outline" type="button" onClick={onLogout} disabled={loggingOut}>
                {loggingOut ? "로그아웃 중…" : "로그아웃"}
              </Button>
            </>
          ) : (
            <Button variant="outline" type="button" onClick={() => onNavigate("login")}>
              로그인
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
          onClick={() => setIsDark((current) => !current)}
        >
          {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
      </nav>

      <ContactMailDialog
        open={mailOpen}
        onOpenChange={setMailOpen}
        onCloseFocus={() => menuButton.current?.focus()}
      />
    </header>
  );
}
