import "./index.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AdminPage } from "./AdminPage";
import { Chat } from "./Chat";
import { LoginForm } from "./LoginForm";
import { api } from "./api";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNavigation, TITANIC_PATH } from "@/components/SiteNavigation";
import type { SitePage } from "@/components/SiteNavigation";
import { TitanicPage } from "@/components/TitanicPage";
import { Button } from "@/components/ui/button";

function getCurrentPage(): SitePage {
  if (window.location.pathname === TITANIC_PATH) return "titanic";
  const storedPage = window.history.state?.sinbiPage;
  return storedPage === "login" || storedPage === "admin" ? storedPage : "main";
}

function focusConversation() {
  document.getElementById("conversation")?.focus();
}

function App() {
  const [page, setPage] = useState(getCurrentPage);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionMessage, setSessionMessage] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const focusConversationAfterNavigation = useRef(false);

  const navigate = useCallback((nextPage: SitePage) => {
    const path = nextPage === "titanic" ? TITANIC_PATH : "/";
    const state = { sinbiPage: nextPage };
    if (window.location.pathname === path) {
      window.history.replaceState(state, "");
    } else {
      window.history.pushState(state, "", path);
    }
    setPage(nextPage);
  }, []);

  useEffect(() => {
    function restorePage() {
      setPage(getCurrentPage());
    }

    window.addEventListener("popstate", restorePage);
    return () => window.removeEventListener("popstate", restorePage);
  }, []);

  useEffect(() => {
    document.title = page === "titanic" ? "타이타닉" : "신비";
    if (page === "main" && focusConversationAfterNavigation.current) {
      focusConversationAfterNavigation.current = false;
      focusConversation();
    }
  }, [page]);

  useEffect(() => {
    let active = true;
    api<{ email: string }>("/me")
      .then((data) => {
        if (!active || !data?.email) return;
        setUserEmail(data.email);
        if (getCurrentPage() === "main" && !window.history.state?.sinbiPage) {
          navigate("admin");
        }
      })
      .catch(() => {
        // 세션이 없으면 비로그인 상태로 표시합니다.
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleUnauthorized = useCallback((message: string) => {
    setUserEmail(null);
    setSessionMessage(message);
    navigate("main");
  }, [navigate]);

  async function handleLogout() {
    if (loggingOut) return;
    setSessionMessage("");
    setLoggingOut(true);
    try {
      await api("/logout", {});
      setUserEmail(null);
      navigate("main");
    } catch (error) {
      setSessionMessage(error instanceof Error ? error.message : "로그아웃에 실패했습니다.");
    } finally {
      setLoggingOut(false);
    }
  }

  function showConversation() {
    if (page === "main") {
      focusConversation();
      return;
    }
    focusConversationAfterNavigation.current = true;
    navigate("main");
  }

  const showLogin = page === "login" || (page === "admin" && !userEmail && !checkingSession);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNavigation
        page={page}
        userEmail={userEmail}
        loggingOut={loggingOut}
        onNavigate={navigate}
        onConversation={showConversation}
        onLogout={handleLogout}
      />
      {sessionMessage && (
        <p role="alert" className="mx-auto w-full max-w-6xl px-6 pt-2 text-sm text-destructive">
          {sessionMessage}
        </p>
      )}
      {showLogin && (
        <div className="relative flex flex-1">
          <div className="absolute left-6 top-6">
            <Button variant="outline" size="sm" onClick={() => navigate("main")}>
              ← 메인으로
            </Button>
          </div>
          <LoginForm
            onLogin={(email) => {
              setUserEmail(email);
              setSessionMessage("");
              navigate("admin");
            }}
          />
        </div>
      )}
      {page === "admin" && userEmail && (
        <AdminPage
          userEmail={userEmail}
          onGoHome={() => navigate("main")}
          onUnauthorized={handleUnauthorized}
        />
      )}
      {page === "titanic" && <TitanicPage />}
      <main className={`mx-auto w-full max-w-6xl flex-1 flex-col px-6 pt-3 pb-6 ${page === "main" ? "flex" : "hidden"}`}>
        <Chat key={userEmail} onUnauthorized={handleUnauthorized} />
      </main>
      <SiteFooter />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
