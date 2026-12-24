"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { GameReport } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";

// game@sinbiworks.com으로 받은 개발일지를 날짜별로 보여 준다.
// HTML 본문은 스크립트를 막은 sandbox iframe 안에서만 그린다.
export function ReportBoard() {
  const [reports, setReports] = useState<GameReport[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api("/admin/game-reports")
      .then((result) => {
        if (active) setReports(result.reports);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "개발일지를 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reload() {
    setReports(null);
    setError("");
    setReloadKey(reloadKey + 1);
  }

  const selected = reports?.find((report) => report.id === selectedId) ?? reports?.[0] ?? null;

  return (
    <section aria-labelledby="report-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="report-title" className="font-bold">아침 보고</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">game@sinbiworks.com으로 온 개발일지예요. 최근 30건까지 보여요.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={reload}>새로고침</Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!error && reports === null && <p role="status" className="text-sm text-muted-foreground">개발일지를 불러오고 있습니다.</p>}
      {reports?.length === 0 && <p className="text-sm text-muted-foreground">아직 받은 개발일지가 없어요.</p>}

      {reports && selected && (
        <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
          <ul className="flex max-h-[70vh] flex-col gap-1 overflow-auto rounded-2xl border p-2">
            {reports.map((report) => (
              <li key={report.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(report.id)}
                  aria-current={report.id === selected.id}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted ${report.id === selected.id ? "bg-muted font-semibold" : ""}`}
                >
                  <span className="block">{report.received_at}</span>
                  <span className="block truncate text-xs text-muted-foreground">{report.subject || "(제목 없음)"}</span>
                </button>
              </li>
            ))}
          </ul>

          <article className="flex min-w-0 flex-col gap-3 rounded-2xl border p-5">
            <header>
              <h3 className="font-bold break-keep">{selected.subject || "(제목 없음)"}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{selected.received_at} · {selected.from_email}</p>
            </header>
            {selected.body_html ? (
              <iframe
                title={selected.subject || "개발일지"}
                sandbox=""
                srcDoc={selected.body_html}
                className="h-[65vh] w-full rounded-xl bg-white"
              />
            ) : (
              <pre className="max-h-[65vh] overflow-auto rounded-xl bg-muted/50 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {selected.body_text}
              </pre>
            )}
          </article>
        </div>
      )}
    </section>
  );
}
