import type { Metadata } from "next";
import { FileUpload } from "./FileUpload";

export const metadata: Metadata = { title: "피처 작업" };

export default function FeatureWorkPage() {
  return (
    <main aria-labelledby="feature-work-title" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-6 pt-3 pb-8">
      <div>
        <h1 id="feature-work-title" className="text-2xl font-bold tracking-tight sm:text-3xl">피처 작업</h1>
        <p className="mt-1 text-sm text-muted-foreground">피처 엔지니어링에 사용할 데이터 파일을 올립니다.</p>
      </div>
      <FileUpload />
    </main>
  );
}
