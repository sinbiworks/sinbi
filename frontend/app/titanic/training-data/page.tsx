import type { Metadata } from "next";
import { PassengerTable } from "../PassengerTable";

export const metadata: Metadata = { title: "학습 데이터" };

export default function Page() {
  return <PassengerTable title="학습 데이터" />;
}
