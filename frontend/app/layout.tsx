import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNavigation } from "@/components/SiteNavigation";
import { SessionNotice, SiteProvider } from "@/components/SiteProvider";
import "./globals.css";

const geist = localFont({
  src: "./fonts/geist-variable.woff2",
  variable: "--font-geist",
  weight: "100 900",
});

const THEME_INIT_SCRIPT = `try{if(localStorage.getItem("sinbi-theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export const metadata: Metadata = { title: "신비", icons: { icon: "/logo/favicon.png" } };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`dark ${geist.variable}`} suppressHydrationWarning>
      <head>
        {/* 화면을 그리기 전에 저장된 테마를 적용해 새로고침 시 깜빡임을 막는다. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <SiteProvider>
          <SiteNavigation />
          <SessionNotice />
          {children}
          <SiteFooter />
        </SiteProvider>
      </body>
    </html>
  );
}
