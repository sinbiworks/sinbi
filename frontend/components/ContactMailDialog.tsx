"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { Clipboard, Mail, Paperclip, X } from "lucide-react";
import { api } from "@/lib/api";
import type { ContactAttachment } from "@/lib/api-contract";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const CONTACT_EMAIL = "hello@sinbiworks.com";
const ATTACHMENT_TYPES = [
  ".avif", ".bmp", ".gif", ".heic", ".heif", ".jpeg", ".jpg", ".png",
  ".tif", ".tiff", ".webp", ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
];
const ATTACHMENT_LIMIT = 3 * 1024 * 1024;
const SEND_ERROR = "메일을 발송하지 못했습니다. 잠시 후 다시 시도하거나 메일 앱을 이용해 주세요.";
const FIELD_CLASS =
  "h-auto rounded-md bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring dark:bg-background";

function encodeAttachment(file: File) {
  return new Promise<ContactAttachment>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result.split(",", 2)[1] : undefined;
      if (content) resolve({ filename: file.name, content });
      else reject(new Error("첨부파일을 읽을 수 없습니다."));
    };
    reader.onerror = () => reject(new Error("첨부파일을 읽을 수 없습니다."));
    reader.readAsDataURL(file);
  });
}

export function ContactMailDialog({ children }: { children: ReactNode }) {
  const [copyMessage, setCopyMessage] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const requestId = useRef<string | null>(null);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyMessage("메일 주소를 복사했습니다.");
    } catch {
      setCopyMessage("주소를 선택해 복사해 주세요.");
    }
  }

  function editDraft() {
    requestId.current = null;
    setError("");
    setSent(false);
  }

  function addAttachments(event: ChangeEvent<HTMLInputElement>) {
    const next = [...attachments, ...Array.from(event.currentTarget.files ?? [])];
    event.currentTarget.value = "";
    if (next.length > 3) {
      setError("첨부파일은 최대 3개까지 보낼 수 있습니다.");
      return;
    }
    if (next.some((file) => file.size === 0 || !ATTACHMENT_TYPES.some((ext) => file.name.toLowerCase().endsWith(ext)))) {
      setError("내용이 있는 이미지, PDF, TXT, DOC 또는 HWP 파일을 선택해 주세요.");
      return;
    }
    if (next.reduce((total, file) => total + file.size, 0) > ATTACHMENT_LIMIT) {
      setError("첨부파일의 총 용량은 3MB까지입니다.");
      return;
    }
    editDraft();
    setAttachments(next);
  }

  async function sendMail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSent(false);
    if (!subject.trim()) {
      setError("메일 제목을 입력해 주세요.");
      return;
    }
    if (!message.trim()) {
      setError("메일 내용을 입력해 주세요.");
      return;
    }

    setError("");
    setSending(true);
    try {
      requestId.current ??= crypto.randomUUID();
      await api("/contact-mail", {
        reply_to: replyTo,
        subject,
        message,
        request_id: requestId.current,
        attachments: await Promise.all(attachments.map(encodeAttachment)),
      });
      setReplyTo("");
      setSubject("");
      setMessage("");
      setAttachments([]);
      requestId.current = null;
      setSent(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : SEND_ERROR);
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog onOpenChange={(open) => { if (!open) setCopyMessage(""); }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border bg-background p-5 text-foreground shadow-xl sm:max-w-lg sm:p-6"
      >
        <header className="flex items-start gap-3 pr-8">
          <div className="rounded-lg bg-muted p-2.5">
            <Mail className="size-5" aria-hidden="true" />
          </div>
          <div>
            <DialogTitle className="font-semibold">메일 보내기</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              이 창에서 보내거나 메일 앱에서 직접 작성할 수 있습니다.
            </DialogDescription>
          </div>
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="메일 창 닫기" className="absolute top-4 right-4">
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </header>

        <div className="rounded-xl border bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">받는 사람</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-2 rounded text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              onClick={copyAddress}
              aria-label={CONTACT_EMAIL + " 복사"}
            >
              {CONTACT_EMAIL}
              <Clipboard className="size-4" aria-hidden="true" />
            </button>
            <Button asChild variant="outline" size="sm">
              <a href={"mailto:" + CONTACT_EMAIL}>메일 앱 열기</a>
            </Button>
          </div>
          <p role="status" className="text-xs text-muted-foreground">{copyMessage}</p>
        </div>

        <form onSubmit={sendMail}>
          <fieldset disabled={sending} className="grid gap-3.5">
            <label className="grid gap-1.5 text-sm font-medium">
              회신 이메일
              <Input
                name="reply_to"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="you@example.com"
                required
                className={FIELD_CLASS}
                value={replyTo}
                onChange={(event) => {
                  editDraft();
                  setReplyTo(event.currentTarget.value);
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
                className={FIELD_CLASS}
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
                rows={5}
                maxLength={4000}
                placeholder="전달할 내용을 입력해 주세요."
                required
                className={FIELD_CLASS + " field-sizing-fixed resize-y"}
                value={message}
                onChange={(event) => {
                  editDraft();
                  setMessage(event.currentTarget.value);
                }}
              />
            </label>
            <div>
              <p className="mb-2 text-xs text-muted-foreground">이미지, PDF, TXT, DOC, HWP 첨부 가능 · 최대 3개, 총 3MB</p>
              <input
                ref={fileInput}
                type="file"
                aria-label="첨부파일"
                multiple
                accept={ATTACHMENT_TYPES.join(",")}
                hidden
                onChange={addAttachments}
              />
              <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
                <Paperclip aria-hidden="true" />
                파일 선택
              </Button>
              {attachments.length > 0 && (
                <ul className="mt-2 grid gap-1 text-sm">
                  {attachments.map((file, index) => (
                    <li key={file.name + "-" + index} className="flex items-center justify-between gap-2">
                      <span className="truncate">{file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={file.name + " 첨부 제거"}
                        onClick={() => {
                          editDraft();
                          setAttachments(attachments.filter((_, fileIndex) => fileIndex !== index));
                        }}
                      >
                        <X aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {error && <p role="alert" className="mr-auto text-sm text-destructive">{error}</p>}
              {sent && <p role="status" className="mr-auto text-sm">메일을 보냈습니다.</p>}
              <Button type="submit" disabled={sending}>{sending ? "보내는 중…" : "보내기"}</Button>
            </div>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
