import type { Metadata } from "next";
import { AdminPanel } from "./AdminPanel";

export const metadata: Metadata = { title: "신비 관리실" };

export default function AdminPage() {
  return <AdminPanel />;
}
