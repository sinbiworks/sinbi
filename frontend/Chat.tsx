import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "./api";
import "./Chat.css";

type Message = { role: "나" | "신비" | "오류"; text: string };

type ChatResponse = { answer: string };

type ChatProps = {
  onUnauthorized?: (message: string) => void;
};

const EXAMPLE_QUESTIONS = [
  { label: "발표 준비", text: "내일 발표 준비 순서를 정리해 줘" },
  { label: "할 일 정리", text: "오늘 할 일을 우선순위별로 정리하고 싶어" },
];

export function Chat({ onUnauthorized }: ChatProps) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);

  const questionField = useRef<HTMLTextAreaElement>(null);
  const latestQuestion = useRef<HTMLElement>(null);
  const hasMessages = messages.length > 0;

  useEffect(() => {
    if (sending) latestQuestion.current?.scrollIntoView({ block: "nearest" });
  }, [sending]);

  function pickExample(text: string) {
    setQuestion(text);
    questionField.current?.focus();
  }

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
    <div
      className={`grid min-h-0 flex-1 grid-cols-1 gap-8 py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-12 md:py-10 lg:gap-16 ${
        hasMessages ? "content-start items-start" : "content-center items-center"
      }`}
    >
      <section
        id="conversation"
        aria-label="대화 기록"
        tabIndex={-1}
        className="min-w-0 scroll-mt-28 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 md:col-start-2 md:row-start-1"
      >
        {hasMessages ? (
          <>
            <div className="mb-5 border-b pb-3">
              <span className="inline-block rounded-md bg-[#f3e5ca] px-3 py-1 text-sm font-semibold text-[#3f2a20]">
                신비
              </span>
            </div>
            <div role="log" aria-label="메시지" className="grid gap-4 [overflow-wrap:anywhere]">
              {messages.map((message, index) => (
                <article
                  key={index}
                  ref={index === messages.length - 1 && message.role === "나" ? latestQuestion : undefined}
                  aria-label={message.role === "나" ? "내 질문" : message.role}
                  className={`min-w-0 scroll-mt-28 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    message.role === "나"
                      ? "ml-auto max-w-[88%] bg-muted"
                      : "border bg-card text-card-foreground"
                  }`}
                >
                  <p className={`mb-1 text-xs font-medium ${message.role === "오류" ? "text-destructive" : "text-muted-foreground"}`}>
                    {message.role}
                  </p>
                  <p className="whitespace-pre-wrap">{message.text}</p>
                </article>
              ))}
              {sending && <p className="text-sm text-muted-foreground">신비가 답변을 준비하고 있습니다.</p>}
            </div>
          </>
        ) : (
          <div className="sinbi-nameplate">
            <span className="sinbi-nameplate-face">신비</span>
          </div>
        )}
      </section>

      <div className={`min-w-0 md:col-start-1 md:row-start-1 ${hasMessages ? "md:sticky md:top-28" : ""}`}>
        <h1 className={`mb-5 text-3xl font-semibold leading-tight tracking-tight lg:text-4xl ${hasMessages ? "sr-only md:not-sr-only" : ""}`}>
          오늘은 무엇을
          <br />
          도와드릴까요?
        </h1>
        <form onSubmit={sendQuestion} className="flex h-28 flex-col gap-1.5 rounded-2xl border border-input bg-card p-2.5 text-card-foreground focus-within:border-ring">
          <textarea
            ref={questionField}
            id="question"
            aria-label="질문"
            placeholder={hasMessages ? "이어서 질문해 보세요" : "신비에게 질문해 보세요"}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            required
            className="min-h-0 w-full flex-1 resize-none rounded-lg bg-transparent px-2 py-1 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          <Button
            disabled={sending || !question.trim()}
            type="submit"
            className="self-end bg-[#f3e5ca] px-4 text-[#3f2a20] hover:bg-[#fff3da]"
          >
            {sending ? "응답 중" : "전송"}
          </Button>
        </form>
        <div role="group" aria-label="예시 질문" className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map(({ label, text }) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              size="sm"
              className="min-h-9 rounded-full px-3"
              onClick={() => pickExample(text)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
