import Link from "next/link";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import "./project-world.css";

// 테마를 바꿀 때 페이드 중에 배경이 비지 않도록 현재 화면 방향의 두 테마 배경을 미리 받는다.
export function preloadProjectWorld() {
  for (const theme of ["light", "dark"]) {
    preload(`/projects/${theme}/world-desktop.webp`, { as: "image", media: "(orientation: landscape)" });
    preload(`/projects/${theme}/world-mobile.webp`, { as: "image", media: "(orientation: portrait)" });
  }
}

type ParentCrumb = { href: string; label: string };

const PROJECTS_CRUMB: ParentCrumb = { href: "/projects", label: "프로젝트" };

// 프로젝트 화면에 프로젝트 페이지 배경과 '홈 > 상위 화면 > 현재 화면' 경로를 씌운다.
export function ProjectWorldShell({
  title,
  parent = PROJECTS_CRUMB,
  children,
}: {
  title: string;
  parent?: ParentCrumb;
  children: ReactNode;
}) {
  preloadProjectWorld();

  return (
    <div className="projects-world flex flex-col">
      <div className="projects-world-bg" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-6xl px-3 pt-5 sm:px-6">
        <Breadcrumb className="inline-flex rounded-full bg-background/85 px-4 py-2 shadow-sm backdrop-blur">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">홈</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={parent.href}>{parent.label}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold">{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="relative mx-3 mt-4 mb-10 flex flex-1 flex-col rounded-3xl bg-background/92 text-foreground shadow-xl backdrop-blur-md sm:mx-auto sm:w-[calc(100%-3rem)] sm:max-w-6xl">
        {children}
      </div>
    </div>
  );
}
