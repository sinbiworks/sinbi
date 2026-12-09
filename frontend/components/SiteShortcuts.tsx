import Image from "next/image";
import { ExternalLink } from "lucide-react";
import awsIcon from "../assets/sites/aws.ico";
import chatgptIcon from "../assets/sites/chatgpt.png";
import claudeIcon from "../assets/sites/claude.svg";
import cloudflareIcon from "../assets/sites/cloudflare.svg";
import dockerIcon from "../assets/sites/docker.svg";
import geminiIcon from "../assets/sites/gemini.svg";
import githubIcon from "../assets/sites/github.svg";
import googleNewsIcon from "../assets/sites/google-news.svg";
import grokIcon from "../assets/sites/grok.ico";
import higgsfieldIcon from "../assets/sites/higgsfield.png";
import huggingFaceIcon from "../assets/sites/hugging-face.svg";
import kubernetesIcon from "../assets/sites/kubernetes.svg";
import langcookIcon from "../assets/sites/langcook.png";
import naverStockIcon from "../assets/sites/naver-stock.svg";
import neonIcon from "../assets/sites/neon.svg";
import nextjsIcon from "../assets/sites/nextjs.svg";
import ollamaIcon from "../assets/sites/ollama.svg";
import supabaseIcon from "../assets/sites/supabase.svg";
import vercelIcon from "../assets/sites/vercel.svg";
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel } from "./ui/dropdown-menu";

const SITE_CATEGORIES = [
  {
    title: "AI 도구",
    sites: [
      { label: "ChatGPT", href: "https://chatgpt.com/", icon: chatgptIcon },
      { label: "Claude", href: "https://claude.ai/", icon: claudeIcon },
      { label: "Gemini", href: "https://gemini.google.com/", icon: geminiIcon },
      { label: "Grok", href: "https://grok.com/", icon: grokIcon },
      { label: "Hugging Face", href: "https://huggingface.co/", icon: huggingFaceIcon },
      { label: "Higgsfield", href: "https://higgsfield.ai/", icon: higgsfieldIcon },
      { label: "Ollama", href: "https://ollama.com/", icon: ollamaIcon },
    ],
  },
  {
    title: "개발 도구",
    sites: [
      { label: "GitHub", href: "https://github.com/", icon: githubIcon },
      { label: "Cloudflare", href: "https://www.cloudflare.com/", icon: cloudflareIcon },
      { label: "Vercel", href: "https://vercel.com/", icon: vercelIcon },
      { label: "Neon", href: "https://neon.com/", icon: neonIcon },
      { label: "Docker", href: "https://www.docker.com/", icon: dockerIcon },
      { label: "Kubernetes", href: "https://kubernetes.io/", icon: kubernetesIcon },
      { label: "AWS", href: "https://aws.amazon.com/", icon: awsIcon },
      { label: "Supabase", href: "https://supabase.com/", icon: supabaseIcon },
      { label: "Next.js", href: "https://nextjs.org/", icon: nextjsIcon },
    ],
  },
  {
    title: "자주 가는 사이트",
    sites: [
      { label: "네이버증권", href: "https://stock.naver.com/", icon: naverStockIcon },
      {
        label: "구글뉴스 과학/기술",
        href: "https://news.google.com/topics/CAAqKAgKIiJDQkFTRXdvSkwyMHZNR1ptZHpWbUVnSnJieG9DUzFJb0FBUAE?hl=ko&gl=KR&ceid=KR%3Ako",
        icon: googleNewsIcon,
      },
      { label: "랭쿡", href: "https://langcook.com/", icon: langcookIcon },
      { label: "내비서", href: "https://www.naebiseo.com/", icon: null },
    ],
  },
];

export function SiteShortcuts() {
  return SITE_CATEGORIES.map(({ title, sites }) => (
    <DropdownMenuGroup key={title} aria-label={title} className="mt-1 border-t pt-1">
      <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">
        {title}
      </DropdownMenuLabel>
      <div className="grid grid-cols-2 gap-0.5">
        {sites.map(({ label, href, icon }) => (
          <DropdownMenuItem
            key={label}
            asChild
            className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm leading-tight outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
          >
            <a href={href} target="_blank" rel="noopener noreferrer">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted dark:bg-white">
                {icon ? (
                  <Image src={icon} alt="" width={16} height={16} className="size-4 object-contain" />
                ) : (
                  <ExternalLink aria-hidden="true" className="size-4 text-slate-700" />
                )}
              </span>
              {label}
            </a>
          </DropdownMenuItem>
        ))}
      </div>
    </DropdownMenuGroup>
  ));
}
