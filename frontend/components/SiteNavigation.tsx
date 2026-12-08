import { useRef, useState } from "react";
import type { MouseEvent } from "react";
import { LayoutDashboard, LogIn, LogOut, Mail, Menu } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import facebookIcon from "../assets/social/facebook.svg";
import instagramIcon from "../assets/social/instagram.svg";
import threadsIcon from "../assets/social/threads.svg";
import xIcon from "../assets/social/x.svg";
import youtubeIcon from "../assets/social/youtube.svg";
import titanicIcon from "../assets/titanic.png";
import { ContactMailDialog } from "./ContactMailDialog";
import { SiteShortcuts } from "./SiteShortcuts";
import { Button } from "./ui/button";

export type SitePage = "main" | "login" | "admin" | "titanic";
export const TITANIC_PATH = "/titanic.html";

const MENU_ITEM_CLASS =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50";
const SHORTCUT_CLASS =
  "flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-lg px-0.5 py-2 text-center text-[11px] whitespace-nowrap outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground";
const SHORTCUT_ICON_CLASS = "grid size-8 place-items-center rounded-lg bg-muted";
const SOCIAL_LINKS = [
  { label: "유튜브", href: "https://www.youtube.com/@sinbiworks", icon: youtubeIcon },
  { label: "인스타그램", href: "https://www.instagram.com/sinbiworks/", icon: instagramIcon },
  { label: "X", href: "https://x.com/sinbiworks", icon: xIcon },
  { label: "스레드", href: "https://www.threads.com/@sinbiworks", icon: threadsIcon },
  { label: "페이스북", href: "https://www.facebook.com/profile.php?id=61597307461690", icon: facebookIcon },
];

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
  const menuButton = useRef<HTMLButtonElement>(null);
  const openMailAfterMenuClose = useRef(false);

  function followPageLink(event: MouseEvent<HTMLAnchorElement>, nextPage: SitePage) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(nextPage);
  }

  return (
    <header className="sticky top-0 z-40 bg-background">
      <nav
        aria-label="주 내비게이션"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 pt-5 pb-3"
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
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">
                    바로가기
                  </DropdownMenu.Label>
                  <DropdownMenu.Group className="grid grid-cols-3 gap-0.5 sm:grid-cols-6">
                    {SOCIAL_LINKS.map(({ label, href, icon }) => (
                      <DropdownMenu.Item asChild key={label} className={SHORTCUT_CLASS}>
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          <span className={SHORTCUT_ICON_CLASS}>
                            <img src={icon} alt="" width={18} height={18} className="dark:invert" />
                          </span>
                          {label}
                        </a>
                      </DropdownMenu.Item>
                    ))}
                    <DropdownMenu.Item
                      className={SHORTCUT_CLASS}
                      onSelect={() => { openMailAfterMenuClose.current = true; }}
                    >
                      <span className={SHORTCUT_ICON_CLASS}>
                        <Mail className="size-[18px]" aria-hidden="true" />
                      </span>
                      메일
                    </DropdownMenu.Item>
                  </DropdownMenu.Group>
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

        <div className="flex min-w-0 flex-wrap items-center gap-3">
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
      </nav>

      <ContactMailDialog
        open={mailOpen}
        onOpenChange={setMailOpen}
        onCloseFocus={() => menuButton.current?.focus()}
      />
    </header>
  );
}
