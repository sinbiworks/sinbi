"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { AdminMail } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";
import { AdminGate } from "../AdminPanel";
import { MailHeader } from "./MailHeader";

export function MailInbox() {
  return <AdminGate>{() => <MailInboxContent />}</AdminGate>;
}

function MailInboxContent() {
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

  function reload() {
    setMails(null);
    setError("");
    setReloadKey(reloadKey + 1);
  }

  return (
    <section className="flex flex-col gap-4 p-5 md:p-8">
      <MailHeader active="inbox">
        <Button type="button" variant="outline" onClick={reload}>새로고침</Button>
      </MailHeader>
      <p className="text-sm text-muted-foreground">사이트 메일 창으로 hello@sinbiworks.com에 들어온 메일입니다.</p>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!error && !mails && <p role="status" className="text-sm">메일을 불러오는 중입니다.</p>}
      {mails && mails.length === 0 && <p className="text-sm text-muted-foreground">받은 메일이 없습니다.</p>}

      {mails && mails.length > 0 && (
        <>
          <p className="text-sm text-foreground/80">최근 받은 메일 {mails.length}건</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-foreground/30 text-sm">
              <thead>
                <tr className="border-b border-foreground/30 text-left">
                  <th className="px-3 py-2.5 font-semibold">제목</th>
                  <th className="px-3 py-2.5 font-semibold">보낸 사람</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap md:w-40">받은 시각</th>
                </tr>
              </thead>
              <tbody>
                {mails.map((mail) => (
                  <tr key={mail.id} className="border-b border-foreground/20 last:border-b-0">
                    <td className="px-3 py-2.5 break-keep">{mail.subject || "(제목 없음)"}</td>
                    <td className="px-3 py-2.5 break-all">
                      <a className="underline-offset-4 hover:underline" href={`mailto:${mail.from_email}`}>{mail.from_email}</a>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{mail.received_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
