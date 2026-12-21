"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PERSONA_CARDS } from "../../persona/persona-cards";
import { AdminGate } from "../AdminPanel";

export function PersonaManager() {
  return <AdminGate>{() => <PersonaStatus />}</AdminGate>;
}

function PersonaStatus() {
  const liveCount = PERSONA_CARDS.filter((card) => card.href).length;

  return (
    <section className="flex flex-col gap-5 p-5 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">사주 관리자</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Persona 페이지 {PERSONA_CARDS.length}개 중 {liveCount}개 운영 중, {PERSONA_CARDS.length - liveCount}개 준비 중
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/admin">에이전트 사무실로</Link>
          </Button>
          <Button asChild>
            <Link href="/persona">
              Persona 페이지 열기
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-foreground/30 text-sm">
          <thead>
            <tr className="border-b border-foreground/30 text-left">
              <th className="px-3 py-2.5 font-semibold">페이지</th>
              <th className="px-3 py-2.5 font-semibold">설명</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">상태</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">바로가기</th>
            </tr>
          </thead>
          <tbody>
            {PERSONA_CARDS.map((card) => (
              <tr key={card.image} className="border-b border-foreground/20 last:border-b-0">
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <Image
                      src={`/persona/${card.image}.webp`}
                      alt=""
                      width={72}
                      height={48}
                      className="aspect-[3/2] w-18 shrink-0 rounded-md object-cover"
                    />
                    <span className="font-medium whitespace-nowrap">{card.title}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-muted-foreground">{card.description}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  {card.href ? (
                    <span className="rounded-full bg-[#1c2048] px-2.5 py-0.5 text-xs font-medium text-white">운영 중</span>
                  ) : (
                    <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">준비 중</span>
                  )}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  {card.href ? (
                    <Link href={card.href} className="inline-flex items-center gap-1 text-blue-600 underline-offset-4 hover:underline">
                      열기
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
