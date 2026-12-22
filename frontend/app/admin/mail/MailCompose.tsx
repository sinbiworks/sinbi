"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdminGate } from "../AdminPanel";
import { MailHeader } from "./MailHeader";

export function MailCompose() {
  return <AdminGate>{() => <MailComposeContent />}</AdminGate>;
}

function MailComposeContent() {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const requestId = useRef<string | null>(null);

  function editDraft() {
    requestId.current = null;
    setSendError("");
    setSentTo("");
  }

  async function sendMail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSendError("");
    setSentTo("");
    setSending(true);
    try {
      requestId.current ??= crypto.randomUUID();
      await api("/send-email", { to, subject, message, request_id: requestId.current });
      requestId.current = null;
      setSentTo(to);
      setTo("");
      setSubject("");
      setMessage("");
    } catch (failure) {
      setSendError(failure instanceof Error ? failure.message : "메일을 보내지 못했습니다.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 p-5 md:p-8">
      <MailHeader active="write" />
      <p className="text-sm text-muted-foreground">hello@sinbiworks.com 이름으로 보내고, 답장도 이 주소로 옵니다.</p>

      <form onSubmit={sendMail}>
        <fieldset disabled={sending} className="grid gap-3">
          <label className="grid gap-1.5 text-sm font-medium">
            받는 사람
            <Input
              type="email"
              name="to"
              autoComplete="email"
              maxLength={254}
              placeholder="name@example.com"
              required
              value={to}
              onChange={(event) => {
                editDraft();
                setTo(event.currentTarget.value);
              }}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            제목
            <Input
              name="subject"
              maxLength={150}
              required
              value={subject}
              onChange={(event) => {
                editDraft();
                setSubject(event.currentTarget.value);
              }}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            내용
            <Textarea
              name="message"
              rows={12}
              maxLength={10000}
              required
              className="field-sizing-fixed resize-y"
              value={message}
              onChange={(event) => {
                editDraft();
                setMessage(event.currentTarget.value);
              }}
            />
          </label>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {sendError && <p role="alert" className="mr-auto text-sm text-destructive">{sendError}</p>}
            {sentTo && <p role="status" className="mr-auto text-sm">{sentTo}에게 메일을 보냈습니다.</p>}
            <Button type="submit">{sending ? "보내는 중…" : "보내기"}</Button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
