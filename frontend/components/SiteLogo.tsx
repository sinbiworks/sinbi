import Image from "next/image";

// i의 점 자리에 올리는 마스코트의 네 갈래 별
function StarDot() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="absolute top-[0.05em] left-1/2 size-[0.3em] -translate-x-1/2 text-[#f5c542]">
      <path fill="currentColor" d="M10 0c.7 5.3 4.7 9.3 10 10-5.3.7-9.3 4.7-10 10-.7-5.3-4.7-9.3-10-10 5.3-.7 9.3-4.7 10-10Z" />
    </svg>
  );
}

function StarredI() {
  return (
    <span className="relative inline-block">
      ı
      <StarDot />
    </span>
  );
}

export function SiteLogo({ size = "nav" }: { size?: "nav" | "footer" }) {
  const isNav = size === "nav";

  return (
    <span className="flex items-center gap-2">
      <Image src="/logo/sinbi-mascot.png" alt="" width={127} height={192} priority={isNav} className="h-10 w-auto" />
      <span className="flex flex-col leading-none">
        <span className="sr-only">Sinbi</span>
        <span
          aria-hidden="true"
          className="bg-linear-to-r from-[#222651] to-[#6b5fd3] bg-clip-text text-[1.7rem] font-extrabold tracking-tight text-transparent dark:from-[#ffe7a3] dark:to-[#b7b3ff]"
        >
          S<StarredI />nb<StarredI />
        </span>
        {/* 내비게이션은 좁은 화면에서 자리를 아끼려고 슬로건을 숨기고, 푸터는 항상 보인다. */}
        <span
          className={`mt-1 text-[0.7rem] font-medium tracking-wide text-muted-foreground ${isNav ? "hidden sm:block" : "block"}`}
        >
          Curious by Nature
        </span>
      </span>
    </span>
  );
}
