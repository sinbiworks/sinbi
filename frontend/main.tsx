import "./index.css";
import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AdminPage } from "./AdminPage";
import { Chat } from "./Chat";
import { LoginForm } from "./LoginForm";
import { api } from "./api";
import { Button } from "@/components/ui/button";

function App() {
  const [page, setPage] = useState<"main" | "login" | "admin">("main");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [sessionMessage, setSessionMessage] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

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
          <h1 className="text-2xl font-bold tracking-tight">Sinbi</h1>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => document.getElementById("conversation")?.focus()}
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
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
