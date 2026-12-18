import Image from "next/image";
import { Mail } from "lucide-react";
import facebookIcon from "../assets/social/facebook.svg";
import instagramIcon from "../assets/social/instagram.svg";
import threadsIcon from "../assets/social/threads.svg";
import xIcon from "../assets/social/x.svg";
import youtubeIcon from "../assets/social/youtube.svg";
import { ContactMailDialog } from "./ContactMailDialog";
import { SiteLogo } from "./SiteLogo";
import { Button } from "./ui/button";

const FOOTER_BUTTON_CLASS = "size-10 rounded-full sm:size-11";
const SOCIAL_LINKS = [
  { label: "페이스북", href: "https://www.facebook.com/profile.php?id=61597307461690", icon: facebookIcon },
  { label: "인스타그램", href: "https://www.instagram.com/sinbiworks/", icon: instagramIcon },
  { label: "X", href: "https://x.com/sinbiworks", icon: xIcon },
  { label: "스레드", href: "https://www.threads.com/@sinbiworks", icon: threadsIcon },
  { label: "유튜브", href: "https://www.youtube.com/@sinbiworks", icon: youtubeIcon },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/35">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-6 sm:flex-row sm:justify-between">
        <div className="flex flex-col items-center gap-3 sm:items-start">
          <SiteLogo size="footer" />
          <p className="text-xs text-muted-foreground">© SinbiWorks</p>
        </div>
        <nav aria-label="Sinbi SNS 및 연락처">
          <ul className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
            {SOCIAL_LINKS.map(({ label, href, icon }) => (
              <li key={label}>
                <Button asChild variant="outline" size="icon" className={FOOTER_BUTTON_CLASS}>
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                    <Image src={icon} alt="" width={17} height={17} className="opacity-75 group-hover/button:opacity-100 dark:invert" />
                  </a>
                </Button>
              </li>
            ))}
            <li>
              <ContactMailDialog>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className={FOOTER_BUTTON_CLASS}
                  aria-label="메일 보내기"
                  title="메일 보내기"
                >
                  <Mail aria-hidden="true" className="size-[17px] opacity-75 group-hover/button:opacity-100" />
                </Button>
              </ContactMailDialog>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
