import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "신비 로그인" };

export default function LoginPage() {
  return (
    <div className="relative flex flex-1">
      <div className="absolute top-6 left-6">
        <Button asChild variant="outline" size="sm">
          <Link href="/">← 메인으로</Link>
        </Button>
      </div>
      <LoginForm />
    </div>
  );
}
