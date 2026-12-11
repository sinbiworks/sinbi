import type { Metadata } from "next";
import { PassengerTable } from "../PassengerTable";

export const metadata: Metadata = { title: "학습 데이터 생존자" };

export default function Page() {
  return <PassengerTable title="학습 데이터 생존자" />;
}
