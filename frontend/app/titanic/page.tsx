import type { Metadata } from "next";
import { TitanicPage } from "./TitanicPage";

export const metadata: Metadata = { title: "타이타닉" };

export default function TitanicRoute() {
  return <TitanicPage />;
}
