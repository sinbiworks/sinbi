import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { preloadProjectWorld } from "@/components/ProjectWorldShell";
import "@/components/project-world.css";
import "./projects.css";

export const metadata: Metadata = { title: "신비의 질문 관측소" };

const PROJECTS = [
  {
    slug: "titanic",
    href: "/titanic",
    category: "머신러닝 · 실습 프로젝트",
    title: "내가 1912년에 타이타닉에 탑승했다면 살아남았을까?",
    description: "승객 정보를 바꿔 생존 여부를 예측하고 머신러닝 모델별 정확도를 비교해 보세요.",
    tags: ["승객 데이터", "생존 예측", "모델 비교"],
  },
  {
    slug: "seoul-cctv",
    href: "/cctv",
    category: "데이터 분석 · 실습 프로젝트",
    title: "내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?",
    description: "서울 자치구별 범죄 발생과 검거 지표를 분석하고 배분 결과를 지도에서 확인해 보세요.",
    tags: ["Python", "Folium", "공공데이터"],
  },
  {
    slug: "ai-reading",
    href: "/persona",
    category: "규칙 기반 AI · 실습 프로젝트",
    title: "AI는 나에 대해 얼마나 알 수 있을까?",
    description: "사주팔자와 성격 유형, 타로, 궁합을 통해 AI와 함께 나를 탐색해 보세요.",
    tags: ["Rule Engine", "Gemini API", "PWA"],
  },
];

export default function ProjectsPage() {
  preloadProjectWorld();

  return (
    <main className="projects-world">
      <div className="projects-world-bg projects-world-enter" aria-hidden="true" />
      <div className="projects-world-inner">
        <Link href="/" className="projects-home-link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          홈으로
        </Link>
        <header className="projects-heading">
          <p className="projects-eyebrow">SINBI WORKS</p>
          <h1>신비의 질문 관측소</h1>
        </header>
        <ul className="projects-grid">
          {PROJECTS.map((project) => (
            <li key={project.slug} className="project-card">
              <div className="project-card-media">
                <Image
                  src={`/projects/cards/${project.slug}.webp`}
                  alt=""
                  width={1088}
                  height={612}
                  sizes="(min-width: 1328px) 424px, (min-width: 768px) 50vw, 100vw"
                  className="project-card-image"
                />
                <Image
                  src={`/projects/icons/${project.slug}.svg`}
                  alt=""
                  width={48}
                  height={48}
                  className="project-card-icon"
                />
              </div>
              <div className="project-card-body">
                <p className="project-card-category">{project.category}</p>
                <h2>{project.title}</h2>
                <p className="project-card-description">{project.description}</p>
                <ul className="project-card-tags" aria-label="기술 태그">
                  {project.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
                <Link href={project.href} className="project-card-link">
                  프로젝트 상세보기
                  <span className="sr-only">: {project.title}</span>
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
