import "./index.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { LayoutDashboard, LogIn, LogOut, Mail, Menu } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { AdminPage } from "./AdminPage";
import { Chat } from "./Chat";
import { LoginForm } from "./LoginForm";
import { api } from "./api";
import facebookIcon from "./assets/social/facebook.svg";
import instagramIcon from "./assets/social/instagram.svg";
import threadsIcon from "./assets/social/threads.svg";
import xIcon from "./assets/social/x.svg";
import youtubeIcon from "./assets/social/youtube.svg";
import titanicIcon from "./assets/titanic.png";
import { ContactMailDialog } from "@/components/ContactMailDialog";
import { SiteShortcuts } from "@/components/SiteShortcuts";
import { Button } from "@/components/ui/button";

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

function focusConversation() {
  document.getElementById("conversation")?.focus();
}

function App() {
  const [page, setPage] = useState<"main" | "login" | "admin">("main");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [sessionMessage, setSessionMessage] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const openMailAfterMenuClose = useRef(false);

  useEffect(() => {
    let active = true;
    api<{ email: string }>("/me")
      .then((data) => {
        if (active && data?.email) {
          setUserEmail(data.email);
          setPage("admin");
        }
      })
      .catch(() => {
        // 세션이 없으면 비로그인 상태로 메인 화면을 표시합니다.
      });

    return () => {
      active = false;
    };
  }, []);

  const handleUnauthorized = useCallback((message: string) => {
    setUserEmail(null);
    setSessionMessage(message);
    setPage("main");
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setSessionMessage("");
    setLoggingOut(true);
    try {
      await api("/logout", {});
      setUserEmail(null);
      setPage("main");
    } catch (error) {
      setSessionMessage(error instanceof Error ? error.message : "로그아웃에 실패했습니다.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (page === "login") {
    return (
      <div className="relative">
        <div className="absolute left-6 top-6">
          <Button variant="outline" size="sm" onClick={() => setPage("main")}>
            ← 메인으로
          </Button>
        </div>
        <LoginForm
          onLogin={(email) => {
            setUserEmail(email);
            setSessionMessage("");
            setPage("admin");
          }}
        />
      </div>
    );
  }

  return (
    <>
      {page === "admin" && userEmail && (
        <AdminPage
          userEmail={userEmail}
          onGoHome={() => setPage("main")}
          onLogout={handleLogout}
          onUnauthorized={handleUnauthorized}
          loggingOut={loggingOut}
          logoutError={sessionMessage}
        />
      )}
      <main hidden={page !== "main"} className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-6 py-5">
        <header className="flex items-center justify-between gap-4">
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
                        <DropdownMenu.Item className={MENU_ITEM_CLASS} onSelect={() => setPage("admin")}>
                          <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                          관리실
                        </DropdownMenu.Item>
                        <DropdownMenu.Item className={MENU_ITEM_CLASS} onSelect={handleLogout} disabled={loggingOut}>
                          <LogOut className="size-4 shrink-0" aria-hidden="true" />
                          로그아웃
                        </DropdownMenu.Item>
                      </>
                    ) : (
                      <DropdownMenu.Item className={MENU_ITEM_CLASS} onSelect={() => setPage("login")}>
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
              <h1 className="text-2xl font-bold tracking-tight">Sinbi</h1>
            </div>
            <Button asChild variant="outline">
              <a href="/titanic.html">
                <img src={titanicIcon} alt="" width={24} height={24} className="shrink-0 dark:invert" />
                타이타닉
              </a>
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={focusConversation}
            >
              대화기록
            </Button>
            {userEmail ? (
              <>
                <span className="text-sm text-muted-foreground">{userEmail}</span>
                <Button variant="outline" type="button" onClick={() => setPage("admin")}>
                  관리실
                </Button>
                <Button variant="outline" type="button" onClick={handleLogout} disabled={loggingOut}>
                  {loggingOut ? "로그아웃 중…" : "로그아웃"}
                </Button>
              </>
            ) : (
              <Button variant="outline" type="button" onClick={() => setPage("login")}>
                로그인
              </Button>
            )}
          </div>
        </header>
        {sessionMessage && <p role="alert" className="text-sm text-destructive">{sessionMessage}</p>}
        <Chat key={userEmail} onUnauthorized={handleUnauthorized} />
        <section aria-label="하단 영역" className="h-28 w-full shrink-0 border border-foreground/40 p-4">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <h4 style={{ margin: 0 }}>Quiz 01. 타이타닉호에 탄 승객은 총 몇 명인가요?</h4>

          <button
            type="button"
            style={{
            background: "transparent",
            border: "1px solid currentColor",
            color: "inherit",
            padding: "4px 8px",
            whiteSpace: "nowrap",
            cursor: "pointer",
      }}
        >
          정답 확인
          </button>
</div>
        </section>
      </main>
      <ContactMailDialog
        open={mailOpen}
        onOpenChange={setMailOpen}
        onCloseFocus={() => menuButton.current?.focus()}
      />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
