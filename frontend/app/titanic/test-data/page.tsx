import type { Metadata } from "next";
import { PassengerTable } from "../PassengerTable";

export const metadata: Metadata = { title: "테스트 데이터" };

export default function Page() {
  return <PassengerTable title="테스트 데이터" includeSurvival={false} />;
}
