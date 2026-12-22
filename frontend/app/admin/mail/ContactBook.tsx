"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Student } from "@/lib/api-contract";
import { Button } from "@/components/ui/button";
import { AdminGate } from "../AdminPanel";
import { MailHeader } from "./MailHeader";

export function ContactBook() {
  return <AdminGate>{() => <ContactBookContent />}</AdminGate>;
}

function ContactBookContent() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api("/admin/students")
      .then((data) => {
        if (active) setStudents(data.students);
      })
      .catch((failure) => {
        if (active) setError(failure instanceof Error ? failure.message : "수강생 목록을 불러오지 못했습니다.");
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reload() {
    setStudents(null);
    setError("");
    setReloadKey(reloadKey + 1);
  }

  return (
    <section className="flex flex-col gap-4 p-5 md:p-8">
      <MailHeader active="contacts">
        <Button type="button" variant="outline" onClick={reload}>새로고침</Button>
      </MailHeader>
      <p className="text-sm text-muted-foreground">students 테이블에 등록된 수강생 목록입니다.</p>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!error && !students && <p role="status" className="text-sm">수강생 목록을 불러오는 중입니다.</p>}
      {students && students.length === 0 && <p className="text-sm text-muted-foreground">등록된 수강생이 없습니다.</p>}

      {students && students.length > 0 && (
        <>
          <p className="text-sm text-foreground/80">등록된 수강생 {students.length}명</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-foreground/30 text-sm">
              <thead>
                <tr className="border-b border-foreground/30 text-left">
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">번호</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">이름</th>
                  <th className="px-3 py-2.5 font-semibold">이메일</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">팀</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">분야</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap md:w-40">마지막 로그인</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="border-b border-foreground/20 last:border-b-0">
                    <td className="px-3 py-2.5 whitespace-nowrap">{student.id}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{student.name}</td>
                    <td className="px-3 py-2.5 break-all">
                      <a className="underline-offset-4 hover:underline" href={`mailto:${student.email}`}>{student.email}</a>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{student.team}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{student.role}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{student.last_login_at ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
