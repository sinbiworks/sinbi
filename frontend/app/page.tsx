import type { Metadata } from "next";
import { Chat } from "./Chat";

export const metadata: Metadata = { icons: { icon: "/logo/favicon.png" } };

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pt-3 pb-6">
      <Chat />
    </main>
  );
}
