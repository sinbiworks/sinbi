"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useStore } from "zustand";
import { api } from "@/lib/api";
import { createSiteStore } from "@/lib/site-store";

type SiteStore = ReturnType<typeof createSiteStore>;
type SiteState = ReturnType<SiteStore["getState"]>;

const SiteStoreContext = createContext<SiteStore | null>(null);

export function useSiteStore<T>(selector: (state: SiteState) => T) {
  const store = useContext(SiteStoreContext);
  if (!store) throw new Error("SiteProvider is required.");
  return useStore(store, selector);
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createSiteStore);
  const router = useRouter();

  useEffect(() => {
    if (!store.getState().checkingSession) return;
    const enteringHome = window.location.pathname === "/" && !window.location.hash;
    let active = true;

    api("/session")
      .then((user) => {
        if (!active) return;
        const email = user?.email ?? null;
        store.getState().setSession(email);
        if (email && enteringHome && window.location.pathname === "/" && !window.location.hash) {
          router.replace("/admin");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          store.getState().setSession(null, error instanceof Error ? error.message : "로그인 세션을 확인할 수 없습니다.");
        }
      });

    return () => { active = false; };
  }, [router, store]);

  return <SiteStoreContext.Provider value={store}>{children}</SiteStoreContext.Provider>;
}

export function SessionNotice() {
  const message = useSiteStore((state) => state.sessionMessage);
  return message ? (
    <p role="alert" className="mx-auto w-full max-w-6xl px-6 pt-2 text-sm text-destructive">
      {message}
    </p>
  ) : null;
}
