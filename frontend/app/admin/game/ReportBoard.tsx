"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleCheck, CircleAlert, ArrowRight, FileText } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import type { GameReport } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";

// 화면 표시용: 메일 본문 줄을 제목·문단·섹션·목록으로 나눈다.
type Item = { text: string; details: string[] };
type Section = { label: string; summary: string; items: Item[]; paragraphs: string[] };
type Layout = { lead: string; intro: string[]; sections: Section[] };

const SECTION_LABEL = /^([^:\-–·]{1,14}):\s*(.*)$/;

const SECTION_STYLES: { match: RegExp; icon: LucideIcon; tone: string }[] = [
  { match: /안\s*되|문제|막힌|실패/, icon: CircleAlert, tone: "border-amber-500/40 bg-amber-500/5 text-amber-600 dark:text-amber-300" },
  { match: /되는|완료|한\s*것|성공/, icon: CircleCheck, tone: "border-emerald-500/40 bg-emerald-500/5 text-emerald-600 dark:text-emerald-300" },
  { match: /다음|할\s*일|계획/, icon: ArrowRight, tone: "border-sky-500/40 bg-sky-500/5 text-sky-600 dark:text-sky-300" },
];
const DEFAULT_STYLE = { icon: FileText, tone: "border-border bg-muted/30 text-foreground" };

// HTML 본문은 줄바꿈이 문장 단위로 남아 있어 우선 쓴다. DOMParser는 스크립트를 실행하지 않는다.
function readableLines(report: GameReport): string[] {
  let text = report.body_text;
  if (report.body_html) {
    const html = report.body_html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n");
    text = new DOMParser().parseFromString(html, "text/html").body.textContent ?? text;
  }
  return text.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").split("\n");
}

function buildLayout(report: GameReport): Layout {
  const layout: Layout = { lead: "", intro: [], sections: [] };
  let section: Section | null = null;
  let item: Item | null = null;

  for (const raw of readableLines(report)) {
    const line = raw.trim();
    if (!line) {
      item = null;
      continue;
    }
    const indented = /^\s{2,}/.test(raw);
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const label = !bullet && !indented ? line.match(SECTION_LABEL) : null;

    if (!layout.lead && !bullet && !label) {
      layout.lead = line;
    } else if (label) {
      section = { label: label[1].trim(), summary: label[2].trim(), items: [], paragraphs: [] };
      layout.sections.push(section);
      item = null;
    } else if (bullet) {
      item = { text: bullet[1], details: [] };
      if (section) section.items.push(item);
      else {
        section = { label: "", summary: "", items: [item], paragraphs: [] };
        layout.sections.push(section);
      }
    } else if (item && indented) {
      item.details.push(line);
    } else if (section) {
      section.paragraphs.push(line);
    } else {
      layout.intro.push(line);
    }
  }
  return layout;
}

function ReportBody({ report }: { report: GameReport }) {
  const layout = useMemo(() => buildLayout(report), [report]);

  return (
    <div className="flex flex-col gap-4 text-[15px] leading-7">
      {layout.lead && <p className="text-lg font-semibold break-keep">{layout.lead}</p>}
      {layout.intro.map((line, index) => (
        <p key={index} className="text-foreground/85 break-keep">{line}</p>
      ))}
      {layout.sections.map((section, index) => {
        const style = SECTION_STYLES.find((entry) => entry.match.test(section.label)) ?? DEFAULT_STYLE;
        const Icon = style.icon;
        return (
          <section key={index} className={`rounded-xl border p-4 ${style.tone}`}>
            {section.label && (
              <h4 className="flex items-center gap-2 text-sm font-bold">
                <Icon className="size-4 shrink-0" aria-hidden />
                {section.label}
              </h4>
            )}
            {section.summary && <p className={`text-foreground break-keep ${section.label ? "mt-1.5" : ""}`}>{section.summary}</p>}
            {section.items.length > 0 && (
              <ul className={`flex flex-col gap-2.5 ${section.label || section.summary ? "mt-2.5" : ""}`}>
                {section.items.map((entry, itemIndex) => (
                  <li key={itemIndex} className="flex gap-2.5 text-foreground">
                    <span className="mt-[0.7rem] size-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden />
                    <div className="min-w-0 break-keep">
                      <p className={entry.details.length > 0 ? "font-semibold" : ""}>{entry.text}</p>
                      {entry.details.map((detail, detailIndex) => (
                        <p key={detailIndex} className="mt-1 text-sm leading-6 text-muted-foreground">{detail}</p>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {section.paragraphs.map((line, lineIndex) => (
              <p key={lineIndex} className="mt-2 text-foreground/85 break-keep">{line}</p>
            ))}
          </section>
        );
      })}
    </div>
  );
}

// game@sinbiworks.com으로 받은 개발일지를 날짜별로 보여 준다.
// 원본 HTML은 '원본 보기'에서만, 스크립트를 막은 sandbox iframe 안에 그린다.
export function ReportBoard() {
  const [reports, setReports] = useState<GameReport[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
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
        <div className="grid gap-4 md:grid-cols-[15rem_1fr]">
          <ul className="flex max-h-[75vh] flex-col gap-1 overflow-auto rounded-2xl border p-2">
            {reports.map((report) => (
              <li key={report.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(report.id);
                    setShowOriginal(false);
                  }}
                  aria-current={report.id === selected.id}
                  className={`w-full rounded-lg border-l-2 px-3 py-2.5 text-left transition-colors hover:bg-muted ${
                    report.id === selected.id ? "border-primary bg-muted" : "border-transparent"
                  }`}
                >
                  <span className="block truncate text-sm font-semibold">{report.subject || "(제목 없음)"}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{report.received_at}</span>
                </button>
              </li>
            ))}
          </ul>

          <article className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-background/60 p-5 md:p-7">
            <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
              <div className="min-w-0">
                <h3 className="text-xl font-bold tracking-tight break-keep">{selected.subject || "(제목 없음)"}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{selected.received_at} · {selected.from_email}</p>
              </div>
              {selected.body_html && (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowOriginal(!showOriginal)}>
                  {showOriginal ? "정리해서 보기" : "원본 보기"}
                </Button>
              )}
            </header>
            {showOriginal && selected.body_html ? (
              <iframe
                title={selected.subject || "개발일지 원본"}
                sandbox=""
                srcDoc={selected.body_html}
                className="h-[60vh] w-full rounded-xl bg-white"
              />
            ) : (
              <ReportBody report={selected} />
            )}
          </article>
        </div>
      )}
    </section>
  );
}
