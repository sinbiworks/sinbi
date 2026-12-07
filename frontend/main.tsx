import "./index.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AdminPage } from "./AdminPage";
import { Chat } from "./Chat";
import { LoginForm } from "./LoginForm";
import { api } from "./api";
import { Button } from "@/components/ui/button";

function App() {
  const [page, setPage] = useState<"main" | "login" | "admin">("main");
  const [userEmail, setUserEmail] = useState<string | null>(null);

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

  async function handleLogout() {
    try {
      await api("/logout", {});
    } catch {
      // 로그아웃 요청 실패 여부와 무관하게 클라이언트 상태를 초기화합니다.
    } finally {
      setUserEmail(null);
      setPage("main");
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
            setPage("admin");
          }}
        />
      </div>
    );
  }

  if (page === "admin" && userEmail) {
    return <AdminPage userEmail={userEmail} onLogout={handleLogout} />;
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-6 py-5">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Sinbi</h1>
        <div className="flex items-center gap-3">
          <Button variant="outline" type="button">
            대화기록
          </Button>
          {userEmail ? (
            <>
              <span className="text-sm text-muted-foreground">{userEmail}</span>
              <Button variant="outline" type="button" onClick={() => setPage("admin")}>
                관리실
              </Button>
              <Button variant="outline" type="button" onClick={handleLogout}>
                로그아웃
              </Button>
            </>
          ) : (
            <Button variant="outline" type="button" onClick={() => setPage("login")}>
              로그인
            </Button>
          )}
        </div>
      </header>
      <Chat
        onUnauthorized={() => {
          setUserEmail(null);
        }}
      />
      <section aria-label="하단 영역" className="h-28 w-full shrink-0 border border-foreground/40 p-4" />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);