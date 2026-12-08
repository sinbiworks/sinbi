import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "./api";

type Message = { role: string; text: string };

type ChatResponse = { answer: string };

type ChatProps = {
  onUnauthorized?: (message: string) => void;
};

export function Chat({ onUnauthorized }: ChatProps) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);

  const conversation = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = conversation.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [messages, sending]);

  async function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || sending) return;

    setMessages((previous) => [...previous, { role: "나", text }]);
    setQuestion("");
    setSending(true);

    try {
      const { answer } = await api<ChatResponse>("/chat", { question: text });
      setMessages((previous) => [
        ...previous,
        { role: "신비", text: answer },
      ]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "요청에 실패했습니다.";
      if (error instanceof ApiError && error.status === 401 && onUnauthorized) {
        onUnauthorized(detail);
        return;
      }
      setMessages((previous) => [
        ...previous,
        { role: "오류", text: detail },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
      <div className="flex flex-col gap-5">
        <h1 className="text-3xl font-semibold leading-snug tracking-tight">
          오늘은 무엇을
          <br />
          도와드릴까요?
        </h1>
        <form onSubmit={sendQuestion} className="flex flex-1 flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground focus-within:border-ring">
          <textarea
            id="question"
            aria-label="질문"
            placeholder="예시) 내일 발표 준비할 일 정리해 줘"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            required
            className="min-h-48 w-full flex-1 resize-none rounded-lg bg-transparent p-2 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Button disabled={sending} type="submit" size="lg" className="self-end px-5">
            {sending ? "응답 중" : "전송"}
          </Button>
        </form>
      </div>
      <section
        id="conversation"
        ref={conversation}
        role="log"
        aria-label="대화 기록"
        tabIndex={-1}
        className="flex min-h-[320px] flex-col overflow-y-auto rounded-2xl border bg-card p-6 text-card-foreground [overflow-wrap:anywhere]"
      >
        {messages.length === 0 && !sending ? (
          <div className="flex flex-1 items-center justify-center text-3xl font-medium">
            Sinbi
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <article
                key={index}
                aria-label={message.role === "나" ? "내 질문" : message.role}
                style={{
                  marginBlock: message.role === "나" ? "16px 12px" : "0 20px",
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.6,
                  ...(message.role === "나" && {
                    width: "fit-content",
                    maxWidth: "80%",
                    marginLeft: "auto",
                    background: "var(--muted)",
                    borderRadius: 12,
                    padding: "8px 12px",
                  }),
                }}
              >
                {message.role !== "나" && <strong>{message.role}</strong>}
                <div>{message.text}</div>
              </article>
            ))}
            {sending && (
              <p className="text-sm text-muted-foreground">
                신비가 답변을 준비하고 있습니다.
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
