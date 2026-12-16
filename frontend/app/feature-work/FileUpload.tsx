"use client";

import { useId, useState } from "react";
import type { DragEvent } from "react";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { FeatureSavedFile, FeatureUploadFile } from "@/lib/api-contract";
import { FilePreview } from "./FilePreview";

const ACCEPTED_EXTENSIONS = [".csv", ".xls", ".xlsx"];

type UploadStatus = "uploading" | "saved" | "failed";
type UploadItem = { key: string; name: string; size: number; status: UploadStatus };

const STATUS_LABELS: Record<UploadStatus, string> = {
  uploading: "저장 중…",
  saved: "저장됨",
  failed: "실패",
};

const STATUS_CLASSES: Record<UploadStatus, string> = {
  uploading: "text-muted-foreground",
  saved: "text-emerald-700 dark:text-emerald-400",
  failed: "text-destructive",
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function encodeFile(file: File) {
  return new Promise<FeatureUploadFile>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result.split(",", 2)[1] : undefined;
      if (content) resolve({ filename: file.name, content });
      else reject(new Error(`${file.name}: 파일을 읽을 수 없습니다.`));
    };
    reader.onerror = () => reject(new Error(`${file.name}: 파일을 읽을 수 없습니다.`));
    reader.readAsDataURL(file);
  });
}

export function FileUpload() {
  const inputId = useId();
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<FeatureSavedFile[]>([]);

  function setStatus(keys: ReadonlySet<string>, status: UploadStatus) {
    setItems((current) => current.map((item) => (keys.has(item.key) ? { ...item, status } : item)));
  }

  async function uploadFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    const accepted = incoming.filter((file) => ACCEPTED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext)));
    setError(accepted.length < incoming.length ? "CSV, XLS, XLSX 파일만 올릴 수 있습니다." : "");
    if (accepted.length === 0) return;

    const keys = new Set(accepted.map(fileKey));
    setItems((current) => [
      ...current.filter((item) => !keys.has(item.key)),
      ...accepted.map((file) => ({ key: fileKey(file), name: file.name, size: file.size, status: "uploading" as const })),
    ]);

    try {
      const files = await Promise.all(accepted.map(encodeFile));
      const { saved_files } = await api("/feature/upload", { files });
      setStatus(keys, "saved");
      const savedNames = new Set(saved_files.map((file) => file.filename));
      setResults((current) => [...current.filter((file) => !savedNames.has(file.filename)), ...saved_files]);
    } catch (caught) {
      setStatus(keys, "failed");
      setError(caught instanceof Error ? caught.message : "파일을 저장하지 못했습니다.");
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void uploadFiles(event.dataTransfer.files);
  }

  const uploading = items.some((item) => item.status === "uploading");

  return (
    <>
    <section aria-labelledby="file-upload-title" className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
      <h2 id="file-upload-title" className="text-lg font-semibold">파일 업로드</h2>
      <p className="mt-1 text-sm text-muted-foreground">CSV, XLS, XLSX 파일을 끌어다 놓거나 선택하면 바로 서버에 저장됩니다. 여러 파일을 함께 올릴 수 있습니다.</p>

      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:ring-2 focus-within:ring-ring ${
          dragging ? "border-sky-600 bg-sky-50 dark:border-sky-400 dark:bg-sky-950/40" : "border-input hover:bg-muted/50"
        }`}
      >
        <span className="grid size-12 place-items-center rounded-full bg-muted">
          <Upload className="size-6" aria-hidden="true" />
        </span>
        <span className="text-sm font-medium">여기에 파일을 끌어다 놓거나 클릭해서 선택</span>
        <span className="text-xs text-muted-foreground">지원 형식: CSV, XLS, XLSX · 파일당 10MB · 한 번에 10개까지</span>
        <input
          id={inputId}
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(",")}
          multiple
          className="sr-only"
          onChange={(event) => {
            void uploadFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </label>

      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

      {items.length > 0 && (
        <ul aria-label="업로드한 파일" className="mt-4 divide-y rounded-lg border">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <FileSpreadsheet className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{formatSize(item.size)}</span>
              <span role="status" className={`w-16 shrink-0 text-right ${STATUS_CLASSES[item.status]}`}>
                {STATUS_LABELS[item.status]}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${item.name} 목록에서 제거`}
                disabled={item.status === "uploading"}
                onClick={() => {
                  setItems((current) => current.filter(({ key }) => key !== item.key));
                  setResults((current) => current.filter(({ filename }) => filename !== item.name.trim()));
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={items.length === 0 || uploading}
          onClick={() => {
            setItems([]);
            setResults([]);
          }}
        >
          목록 지우기
        </Button>
      </div>
    </section>

    {results.length > 0 && (
      <section aria-labelledby="upload-result-title" className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
        <h2 id="upload-result-title" className="text-lg font-semibold">업로드 결과</h2>
        <div className="mt-3 grid gap-6">
          {results.map((file) => (
            <FilePreview key={file.filename} file={file} />
          ))}
        </div>
      </section>
    )}
    </>
  );
}
