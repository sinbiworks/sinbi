import "./index.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Chat } from "./Chat";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";

const API_BASE = "http://127.0.0.1:8080";

function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as { email: string };
      })
      .then((data) => {
        if (active && data?.email) setUserEmail(data.email);
      })
      .catch(() => {
        // 백엔드가 꺼져 있거나 세션이 없으면 로그인 화면을 표시합니다.
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(email: string, password: string) {
    setLoggingIn(true);
    setLoginError(null);

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setLoginError(body?.detail ?? "로그인에 실패했습니다.");
        return;
      }

      const data: { email: string } = await response.json();
      setUserEmail(data.email);
    } catch {
      setLoginError("백엔드에 연결할 수 없습니다.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch(`${API_BASE}/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUserEmail(null);
      setLoginError(null);
    }
  }

  if (checkingSession) {
    return null;
  }

  if (!userEmail) {
    return (
      <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm">
          <LoginForm
            onLogin={handleLogin}
            loading={loggingIn}
            error={loginError}
          />
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto flex h-dvh max-w-[760px] flex-col px-3 py-4">
      <header className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">내비서</h1>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{userEmail}</span>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            로그아웃
          </Button>
        </div>
      </header>
      <Chat
        onUnauthorized={(message) => {
          setUserEmail(null);
          setLoginError(message);
        }}
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);