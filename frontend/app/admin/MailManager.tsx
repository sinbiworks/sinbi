"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "@/lib/api";
import type { AdminMail } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function MailManager({ onBack }: { onBack: () => void }) {
  const [mails, setMails] = useState<AdminMail[] | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api("/admin/mails")
      .then((data) => {
        if (active) setMails(data.mails);
      })
      .catch((failure) => {
        if (active) setError(failure instanceof Error ? failure.message : "메일 목록을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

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

  function reload() {
    setMails(null);
    setError("");
    setReloadKey(reloadKey + 1);
  }

  return (
    <section className="mt-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-foreground/80">
          메일 관리자 · 여기서 메일을 쓰고, 사이트 메일 창으로 hello@sinbiworks.com에 들어온 메일을 확인합니다.
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={reload}>새로고침</Button>
          <Button type="button" variant="outline" size="sm" onClick={onBack}>사무실로</Button>
        </div>
      </div>

      <form onSubmit={sendMail} className="rounded-md border border-foreground/40 p-4">
        <h2 className="text-sm font-semibold">메일 쓰기</h2>
        <p className="mt-1 text-xs text-muted-foreground">hello@sinbiworks.com 이름으로 보내고, 답장도 이 주소로 옵니다.</p>
        <fieldset disabled={sending} className="mt-3 grid gap-3">
          <label className="grid gap-1.5 text-sm font-medium">
            받는 사람
            <Input
              type="email"
              name="to"
              autoComplete="email"
              maxLength={254}
              placeholder="someone@example.com"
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
              placeholder="메일 제목을 입력해 주세요."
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
              rows={8}
              maxLength={10000}
              placeholder="보낼 내용을 입력해 주세요."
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

      <h2 className="mt-2 text-sm font-semibold">받은 메일</h2>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!error && !mails && <p role="status" className="text-sm">메일을 불러오는 중입니다.</p>}
      {mails && mails.length === 0 && <p className="text-sm text-muted-foreground">받은 메일이 없습니다.</p>}

      {mails && mails.length > 0 && (
        <>
          <p className="text-sm text-foreground/80">최근 받은 메일 {mails.length}건</p>
          <table className="w-full border-collapse border border-foreground/40 text-sm">
            <thead>
              <tr className="border-b border-foreground/40 text-left">
                <th className="px-3 py-2.5 font-semibold">제목</th>
                <th className="px-3 py-2.5 font-semibold">보낸 사람</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap md:w-40">받은 시각</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap md:w-24">상태</th>
              </tr>
            </thead>
            <tbody>
              {mails.map((mail) => (
                <tr key={mail.id} className="border-b border-foreground/30 last:border-b-0">
                  <td className="px-3 py-2.5 break-keep">{mail.subject || "(제목 없음)"}</td>
                  <td className="px-3 py-2.5 break-all">
                    {mail.reply_to ? (
                      <a className="underline-offset-4 hover:underline" href={`mailto:${mail.reply_to}`}>{mail.reply_to}</a>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{mail.received_at}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{mail.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
