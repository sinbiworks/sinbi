import facebookIcon from "../assets/social/facebook.svg";
import instagramIcon from "../assets/social/instagram.svg";
import threadsIcon from "../assets/social/threads.svg";
import xIcon from "../assets/social/x.svg";
import youtubeIcon from "../assets/social/youtube.svg";
import { Button } from "./ui/button";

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
        <span className="text-lg font-semibold tracking-tight">Sinbi</span>
        <nav aria-label="Sinbi SNS">
          <ul className="flex flex-wrap justify-center gap-2">
            {SOCIAL_LINKS.map(({ label, href, icon }) => (
              <li key={label}>
                <Button asChild variant="outline" size="icon" className="group/social size-11 rounded-full">
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                    <img src={icon} alt="" width={17} height={17} className="opacity-75 group-hover/social:opacity-100 dark:invert" />
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
