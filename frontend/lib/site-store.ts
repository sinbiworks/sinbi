import { createStore } from "zustand/vanilla";
import { api, ApiError } from "./api";
import type { SessionUser } from "./api-contract";

type Message = { role: "나" | "신비" | "오류"; text: string };

type ChatState = {
  question: string;
  messages: Message[];
  sending: boolean;
};

type SiteState = ChatState & {
  userEmail: string | null;
  isAdmin: boolean;
  checkingSession: boolean;
  sessionMessage: string;
  loggingOut: boolean;
  setSession: (user: SessionUser | null, message?: string) => void;
  logout: () => Promise<boolean>;
  setQuestion: (question: string) => void;
  sendQuestion: () => Promise<void>;
};

const emptyChat: ChatState = { question: "", messages: [], sending: false };

export function createSiteStore() {
  return createStore<SiteState>()((set, get) => ({
    ...emptyChat,
    userEmail: null,
    isAdmin: false,
    checkingSession: true,
    sessionMessage: "",
    loggingOut: false,
    setSession: (user, message = "") => set((state) => ({
      ...(state.userEmail === (user?.email ?? null) ? {} : emptyChat),
      userEmail: user?.email ?? null,
      isAdmin: user?.is_admin ?? false,
      checkingSession: false,
      sessionMessage: message,
    })),
    async logout() {
      if (get().loggingOut) return false;
      set({ loggingOut: true, sessionMessage: "" });
      try {
        await api("/logout", {});
        get().setSession(null);
        return true;
      } catch (error) {
        set({ sessionMessage: error instanceof Error ? error.message : "로그아웃에 실패했습니다." });
        return false;
      } finally {
        set({ loggingOut: false });
      }
    },
    setQuestion: (question) => set({ question }),
    async sendQuestion() {
      const { question, messages, sending, checkingSession } = get();
      const text = question.trim();
      if (!text || sending || checkingSession) return;

      const pendingMessages: Message[] = [...messages, { role: "나", text }];
      set({ question: "", messages: pendingMessages, sending: true });

      let reply: Message;
      try {
        const { answer } = await api("/chat", { question });
        reply = { role: "신비", text: answer };
      } catch (error) {
        const detail = error instanceof Error ? error.message : "요청에 실패했습니다.";
        if (error instanceof ApiError && error.status === 401) {
          if (get().messages === pendingMessages) {
            get().setSession(null, detail);
            set({ sending: false });
          }
          return;
        }
        reply = { role: "오류", text: detail };
      }

      if (get().messages === pendingMessages) {
        set({ messages: [...pendingMessages, reply], sending: false });
      }
    },
  }));
}
