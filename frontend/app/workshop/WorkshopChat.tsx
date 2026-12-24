"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { MessageCircle, Send } from "lucide-react";
import { api } from "@/lib/api";
import type { WorkshopMessage } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// 원탁 채팅이 열려 있는 동안 새 메시지를 불러오는 간격.
const POLL_MS = 3000;
const MAX_LENGTH = 500;

const timeFormat = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });

// 작업장 원탁에 모두 모였을 때 열리는 팀 채팅. 열림 여부와 메시지는 모두 백엔드가 정한다.
// 백엔드가 채팅이 닫혔다고 알려 주면 onClosed로 작업장 상태를 다시 불러오게 한다.
export function WorkshopChat({ onClosed }: { onClosed: () => void }) {
  const [messages, setMessages] = useState<WorkshopMessage[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const onClosedRef = useRef(onClosed);

  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.hidden) return;
      api("/workshop/messages")
        .then((result) => {
          if (!active) return;
          if (!result.chat_open) {
            onClosedRef.current();
            return;
          }
          setMessages(result.messages);
          setError("");
        })
        .catch((reason: unknown) => {
          if (active) setError(reason instanceof Error ? reason.message : "채팅을 불러오지 못했습니다.");
        });
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // 새 메시지가 오면 맨 아래로 내린다.
  const lastId = messages?.at(-1)?.id;
  useEffect(() => {
    const list = listRef.current;
    if (list && lastId) list.scrollTop = list.scrollHeight;
  }, [lastId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    try {
      await api("/workshop/messages/send", { body });
      setDraft("");
      const result = await api("/workshop/messages");
      if (result.chat_open) setMessages(result.messages);
      else onClosedRef.current();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "메시지를 보내지 못했습니다.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="workshop-chat-title" className="flex flex-col rounded-2xl border">
      <h2 id="workshop-chat-title" className="flex items-center gap-2 border-b px-4 py-3 text-lg font-bold">
        <MessageCircle className="size-5" aria-hidden="true" />
        원탁 채팅
        <span className="text-sm font-normal text-muted-foreground">모두 모였어요. 이야기를 나눠 보세요.</span>
      </h2>
      <ol ref={listRef} aria-live="polite" className="flex h-72 flex-col gap-2 overflow-y-auto px-4 py-3">
        {messages === null && <li className="text-sm text-muted-foreground">대화를 불러오고 있습니다.</li>}
        {messages?.length === 0 && <li className="text-sm text-muted-foreground">아직 대화가 없어요. 첫 메시지를 남겨 보세요.</li>}
        {messages?.map((message) => (
          <li key={message.id} className={cn("flex max-w-[80%] flex-col gap-0.5", message.is_mine ? "self-end items-end" : "self-start")}>
            <span className="text-xs text-muted-foreground">
              {message.is_mine ? "나" : message.agent_name} · {timeFormat.format(new Date(message.created_at))}
            </span>
            <span
              className={cn(
                "whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm",
                message.is_mine ? "bg-amber-400 text-[#1c2048]" : "bg-muted",
              )}
            >
              {message.body}
            </span>
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="px-4 pb-2 text-sm text-destructive">{error}</p>}
      <form onSubmit={(event) => void send(event)} className="flex gap-2 border-t p-3">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_LENGTH}
          placeholder="메시지를 입력하세요"
          aria-label="채팅 메시지"
          disabled={sending}
        />
        <Button type="submit" disabled={sending || !draft.trim()}>
          <Send className="size-4" aria-hidden="true" />
          {sending ? "보내는 중…" : "보내기"}
        </Button>
      </form>
    </section>
  );
}
