import type { Metadata } from "next";
import { CctvPage } from "./CctvPage";

export const metadata: Metadata = { title: "CCTV" };

export default function CctvRoute() {
  return <CctvPage />;
}
