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

export const metadata: Metadata = { title: "신비" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`dark ${geist.variable}`}>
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
