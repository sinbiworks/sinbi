import type { ReactNode } from "react";

/**
 * 에이전트 사무실 배경 (직접 그린 픽셀아트, viewBox 0 0 640 360).
 * 빛은 왼쪽 위에서 들어온다고 보고 윗면은 밝게, 앞면·오른쪽은 어둡게 칠한다.
 */

const WOOD = { dark: "#4a2c18", mid: "#7a4a2a", base: "#9a6238", light: "#b97a48", hi: "#d49a63" };
const INK = "#2b1a10";

export const SCENE_WIDTH = 640;
export const SCENE_HEIGHT = 360;

export function OfficeScene() {
  return (
    <g>
      <SceneDefs />
      <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill={INK} />
      <WorkRoom />
      <Lounge />
      <ServerRoom />
      <Bedroom />
      <Partitions />
      <RoomLabel x={14} y={102} text="업무실" />
      <RoomLabel x={290} y={100} text="휴게실" />
      <RoomLabel x={540} y={150} text="서버실" />
      <RoomLabel x={448} y={240} text="숙소" />
      <Signboard />
    </g>
  );
}

function SceneDefs() {
  return (
    <defs>
      <pattern id="os-floor" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#f8eed3" />
        <rect width="8" height="8" fill="#efe0b8" />
        <rect x="8" y="8" width="8" height="8" fill="#efe0b8" />
        <rect width="16" height="1" fill="#ead9ad" opacity="0.6" />
      </pattern>
      <pattern id="os-tile" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#f3e7c2" />
        <rect width="8" height="8" fill="#e9d9a6" />
        <rect x="8" y="8" width="8" height="8" fill="#e9d9a6" />
      </pattern>
      <pattern id="os-brick" width="24" height="12" patternUnits="userSpaceOnUse">
        <rect width="24" height="12" fill="#b9673e" />
        <rect width="24" height="1" fill="#cf7d50" />
        <rect y="5" width="24" height="1" fill="#8a4426" />
        <rect y="6" width="24" height="1" fill="#cf7d50" />
        <rect y="11" width="24" height="1" fill="#8a4426" />
        <rect x="11" width="1" height="5" fill="#8a4426" />
        <rect x="23" y="6" width="1" height="5" fill="#8a4426" />
        <rect x="3" y="2" width="4" height="2" fill="#c47248" />
        <rect x="15" y="8" width="5" height="2" fill="#a95a35" />
      </pattern>
      <pattern id="os-paper" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#f6ecd2" />
        <rect x="5" width="2" height="12" fill="#ecdfbd" />
        <rect x="5" y="5" width="2" height="2" fill="#e2d1a6" />
      </pattern>
      <pattern id="os-yellow" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#f8e3a1" />
        <rect y="10" width="12" height="1" fill="#efd283" />
      </pattern>
      <pattern id="os-plank" width="20" height="6" patternUnits="userSpaceOnUse">
        <rect width="20" height="6" fill={WOOD.light} />
        <rect y="5" width="20" height="1" fill={WOOD.base} />
        <rect x="13" width="1" height="5" fill={WOOD.base} />
        <rect x="3" y="2" width="5" height="1" fill={WOOD.hi} opacity="0.6" />
      </pattern>
      <radialGradient id="os-glow">
        <stop offset="0" stopColor="#ffe28a" stopOpacity="0.45" />
        <stop offset="1" stopColor="#ffe28a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="os-red-glow">
        <stop offset="0" stopColor="#ff5a4a" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ff5a4a" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/* ---------- 공통 소품 ---------- */

function Shadow({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g fill={INK}>
      <rect x={x + 2} y={y} width={w - 4} height={h} opacity="0.12" />
      <rect x={x} y={y + 2} width={w} height={h - 4} opacity="0.1" />
    </g>
  );
}

function Glow({ x, y, r }: { x: number; y: number; r: number }) {
  return <circle cx={x} cy={y} r={r} fill="url(#os-glow)" />;
}

function WallTrim({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height="3" fill={WOOD.light} />
      <rect x={x} y={y + 3} width={w} height="5" fill={WOOD.mid} />
      <rect x={x} y={y + 8} width={w} height="2" fill={WOOD.dark} />
      <rect x={x} y={y + 10} width={w} height="3" fill={INK} opacity="0.12" />
    </g>
  );
}

function Rug({ x, y, w, h, fill = "#ecdcae", edge = "#c9ad72" }: { x: number; y: number; w: number; h: number; fill?: string; edge?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={edge} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill={fill} />
      <rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} fill="none" stroke={edge} strokeWidth="2" />
      <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} fill="none" stroke="#f6ecd0" strokeWidth="1" />
      {[
        [x + 8, y + 8],
        [x + w - 14, y + 8],
        [x + 8, y + h - 14],
        [x + w - 14, y + h - 14],
      ].map(([cx, cy]) => (
        <rect key={`${cx}-${cy}`} x={cx} y={cy} width="6" height="6" fill={edge} />
      ))}
      <rect x={x + w / 2 - 4} y={y + h / 2 - 4} width="8" height="8" fill={edge} opacity="0.5" transform={`rotate(45 ${x + w / 2} ${y + h / 2})`} />
    </g>
  );
}

function Plant({ x, y, scale = 1, pot = "#b9673e" }: { x: number; y: number; scale?: number; pot?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shadow x={2} y={46} w={28} h={6} />
      {/* 잎 */}
      <rect x="12" y="0" width="6" height="10" fill="#3f8a3a" />
      <rect x="4" y="6" width="10" height="8" fill="#4f9e45" />
      <rect x="18" y="5" width="10" height="9" fill="#4f9e45" />
      <rect x="0" y="13" width="12" height="8" fill="#3f8a3a" />
      <rect x="20" y="13" width="12" height="8" fill="#3f8a3a" />
      <rect x="8" y="12" width="16" height="14" fill="#5aa94c" />
      <rect x="10" y="8" width="3" height="3" fill="#7cc865" />
      <rect x="22" y="8" width="3" height="3" fill="#7cc865" />
      <rect x="3" y="15" width="3" height="2" fill="#7cc865" />
      <rect x="14" y="16" width="4" height="4" fill="#7cc865" />
      <rect x="26" y="16" width="3" height="2" fill="#2f6e2c" />
      <rect x="15" y="24" width="2" height="6" fill="#2f6e2c" />
      {/* 화분 */}
      <rect x="6" y="28" width="20" height="5" fill={pot} />
      <rect x="6" y="28" width="20" height="2" fill="#d98a5e" />
      <rect x="8" y="33" width="16" height="15" fill={pot} />
      <rect x="20" y="33" width="4" height="15" fill={INK} opacity="0.18" />
      <rect x="9" y="34" width="3" height="10" fill="#ffffff" opacity="0.18" />
    </g>
  );
}

function FloorLamp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Glow x={12} y={10} r={34} />
      <Shadow x={2} y={74} w={20} h={5} />
      <path d="M5 0 H19 L23 16 H1 Z" fill="#f7d98a" />
      <path d="M5 0 H9 L6 16 H1 Z" fill="#fbe9b6" />
      <rect x="1" y="15" width="22" height="2" fill="#d3a648" />
      <rect x="11" y="17" width="2" height="56" fill="#4a3a30" />
      <rect x="5" y="72" width="14" height="3" fill="#4a3a30" />
      <rect x="5" y="72" width="14" height="1" fill="#6b5a4e" />
    </g>
  );
}

function TableLamp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Glow x={9} y={8} r={24} />
      <path d="M3 0 H15 L18 12 H0 Z" fill="#f7d98a" />
      <path d="M3 0 H6 L4 12 H0 Z" fill="#fbe9b6" />
      <rect x="0" y="11" width="18" height="2" fill="#d3a648" />
      <rect x="6" y="13" width="6" height="8" fill="#c9b08a" />
      <rect x="4" y="21" width="10" height="2" fill="#8a7458" />
    </g>
  );
}

function Frame({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  return (
    <g>
      <rect x={x + 2} y={y + 2} width={w} height={h} fill={INK} opacity="0.2" />
      <rect x={x} y={y} width={w} height={h} fill={WOOD.mid} />
      <rect x={x} y={y} width={w} height="2" fill={WOOD.light} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill="#fdf6e3" />
      {children}
    </g>
  );
}

function Bookshelf({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const shelves = Math.floor((h - 10) / 22);
  const colors = ["#c0504d", "#4f81bd", "#e8c76a", "#6aa05a", "#8064a2", "#d9d2c0", "#d97a3a", "#3f6e8f"];
  return (
    <g>
      <Shadow x={x - 2} y={y + h - 4} w={w + 8} h={8} />
      <rect x={x} y={y} width={w} height={h} fill={WOOD.mid} />
      <rect x={x - 2} y={y} width={w + 4} height="5" fill={WOOD.light} />
      <rect x={x - 2} y={y} width={w + 4} height="1" fill={WOOD.hi} />
      <rect x={x + w - 3} y={y + 5} width="3" height={h - 5} fill={WOOD.dark} />
      {Array.from({ length: shelves }, (_, shelf) => {
        const sy = y + 7 + shelf * 22;
        return (
          <g key={shelf}>
            <rect x={x + 3} y={sy} width={w - 7} height="18" fill="#3a2214" />
            <rect x={x + 3} y={sy + 18} width={w - 7} height="3" fill={WOOD.base} />
            {Array.from({ length: Math.floor((w - 10) / 5) }, (_, book) => {
              const tall = 11 + ((book * 7 + shelf * 3) % 6);
              const color = colors[(book + shelf * 3) % colors.length];
              if ((book + shelf) % 7 === 5) return null;
              return (
                <g key={book}>
                  <rect x={x + 4 + book * 5} y={sy + 18 - tall} width="4" height={tall} fill={color} />
                  <rect x={x + 4 + book * 5} y={sy + 20 - tall} width="4" height="1" fill="#ffffff" opacity="0.35" />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

function Mug({ x, y, color = "#ffffff" }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="animate-pulse" opacity="0.7">
        <rect x="3" y="-8" width="1" height="3" fill="#ffffff" />
        <rect x="6" y="-11" width="1" height="4" fill="#ffffff" />
      </g>
      <rect x="0" y="0" width="10" height="10" fill={color} />
      <rect x="10" y="2" width="3" height="5" fill="none" stroke={color} strokeWidth="1.5" />
      <rect x="1" y="1" width="8" height="2" fill="#6b3f22" />
      <rect x="7" y="0" width="3" height="10" fill={INK} opacity="0.12" />
    </g>
  );
}

function RoomLabel({ x, y, text }: { x: number; y: number; text: string }) {
  const width = text.length * 11 + 10;
  return (
    <g>
      <rect x={x + 2} y={y + 2} width={width} height="16" fill={INK} opacity="0.25" />
      <rect x={x} y={y} width={width} height="16" fill="#fff6dc" stroke={WOOD.dark} strokeWidth="1.5" />
      <text x={x + width / 2} y={y + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill={WOOD.dark}>
        {text}
      </text>
    </g>
  );
}

/* ---------- 방 ---------- */

function WorkRoom() {
  return (
    <g>
      <rect x="8" y="8" width="210" height="344" fill="url(#os-floor)" />
      <rect x="8" y="8" width="210" height="84" fill="url(#os-brick)" />
      <WallTrim x={8} y={88} w={210} />

      <Bookshelf x={18} y={22} w={58} h={84} />
      {/* 포스터: 밤하늘의 별 (직접 그림) */}
      <Frame x={88} y={20} w={38} h={50}>
        <rect x="91" y="23" width="32" height="44" fill="#1f2a55" />
        <rect x="91" y="53" width="32" height="14" fill="#2d3d72" />
        <rect x="91" y="59" width="32" height="8" fill="#38508a" />
        {[[96, 28], [116, 31], [101, 42], [119, 46], [109, 26]].map(([sx, sy]) => (
          <rect key={`${sx}-${sy}`} x={sx} y={sy} width="2" height="2" fill="#fff4b0" />
        ))}
        <path d="M107 33 L109 38 L114 38 L110 41 L112 46 L107 43 L102 46 L104 41 L100 38 L105 38 Z" fill="#ffd977" />
        <text x="107" y="64" textAnchor="middle" fontSize="5" fontWeight="700" fill="#ffffff">SINBI</text>
      </Frame>
      <FloorLamp x={136} y={30} />
      <Plant x={166} y={58} scale={1.05} />

      <Rug x={26} y={150} w={178} h={124} />
      {/* 책상 */}
      <Shadow x={42} y={228} w={150} h={14} />
      <rect x="44" y="166" width="144" height="28" fill="url(#os-plank)" />
      <rect x="44" y="166" width="144" height="2" fill={WOOD.hi} />
      <rect x="44" y="194" width="144" height="5" fill={WOOD.base} />
      <rect x="48" y="199" width="136" height="30" fill={WOOD.mid} />
      <rect x="56" y="204" width="40" height="18" fill={WOOD.base} />
      <rect x="136" y="204" width="40" height="18" fill={WOOD.base} />
      <rect x="73" y="212" width="6" height="2" fill="#e0b04a" />
      <rect x="153" y="212" width="6" height="2" fill="#e0b04a" />
      <rect x="48" y="229" width="8" height="10" fill={WOOD.dark} />
      <rect x="176" y="229" width="8" height="10" fill={WOOD.dark} />
      {/* 모니터 */}
      <rect x="92" y="186" width="44" height="4" fill="#cfd2da" />
      <rect x="108" y="176" width="12" height="10" fill="#aeb2bc" />
      <rect x="84" y="128" width="62" height="48" fill="#d9dce3" />
      <rect x="84" y="128" width="62" height="2" fill="#f3f4f7" />
      <rect x="88" y="132" width="54" height="38" fill="#2f4f7a" />
      <rect x="88" y="132" width="54" height="5" fill="#3d6aa3" />
      {[0, 1, 2, 3, 4].map((line) => (
        <rect key={line} x={92 + (line % 2) * 4} y={141 + line * 5} width={20 + ((line * 9) % 22)} height="2" fill={line === 2 ? "#ffd977" : "#9fd3ff"} />
      ))}
      <rect x="132" y="160" width="6" height="3" fill="#6ee7a8" className="animate-pulse" />
      <rect x="84" y="170" width="62" height="6" fill="#c3c7d0" />
      {/* 책상 스탠드 */}
      <Glow x={62} y={150} r={26} />
      <rect x="58" y="182" width="14" height="4" fill="#3b3b45" />
      <rect x="63" y="160" width="3" height="22" fill="#3b3b45" />
      <path d="M56 148 L70 152 L68 160 L54 156 Z" fill="#e0a526" />
      <Mug x={160} y={172} />
      {/* 작은 꽃 화분 */}
      <rect x="174" y="170" width="8" height="10" fill="#c96a3a" />
      <rect x="172" y="162" width="4" height="4" fill="#e86aa0" />
      <rect x="178" y="160" width="4" height="4" fill="#e86aa0" />
      <rect x="175" y="165" width="4" height="5" fill="#5aa94c" />

      {/* 고양이 방석 (숨쉬는 고양이) */}
      <Shadow x={16} y={318} w={70} h={10} />
      <ellipse cx="50" cy="310" rx="34" ry="16" fill="#b8a07a" />
      <ellipse cx="50" cy="307" rx="28" ry="12" fill="#e8dcc0" />
      <ellipse cx="50" cy="306" rx="22" ry="8" fill="#d6c8a8" />
      <g className="origin-center animate-pulse">
        <ellipse cx="48" cy="302" rx="15" ry="7" fill="#fbfbf8" />
        <rect x="58" y="293" width="11" height="9" fill="#fbfbf8" />
        <rect x="58" y="290" width="3" height="4" fill="#fbfbf8" />
        <rect x="66" y="290" width="3" height="4" fill="#fbfbf8" />
        <rect x="59" y="291" width="1" height="2" fill="#f3a6b5" />
        <rect x="67" y="291" width="1" height="2" fill="#f3a6b5" />
        <rect x="61" y="297" width="2" height="1" fill="#5a4a3a" />
        <rect x="65" y="297" width="2" height="1" fill="#5a4a3a" />
        <rect x="34" y="305" width="14" height="3" fill="#ecece6" />
      </g>
      <text x="74" y="288" fontSize="7" fontWeight="700" fill="#8a7a6a" className="animate-pulse">z</text>
    </g>
  );
}

function Lounge() {
  return (
    <g>
      <rect x="230" y="8" width="200" height="344" fill="url(#os-floor)" />
      <rect x="230" y="8" width="200" height="56" fill="url(#os-paper)" />
      {/* 징두리 판벽 */}
      <rect x="230" y="60" width="200" height="30" fill="#e9d4a6" />
      <rect x="230" y="60" width="200" height="3" fill={WOOD.light} />
      {[236, 268, 300, 332, 364, 396].map((px) => (
        <g key={px}>
          <rect x={px} y="66" width="26" height="20" fill="#e0c690" />
          <rect x={px} y="66" width="26" height="1" fill="#f3e2b8" />
          <rect x={px + 25} y="66" width="1" height="20" fill="#c9ad72" />
        </g>
      ))}
      <WallTrim x={230} y={88} w={200} />

      <Plant x={238} y={70} scale={1.35} />
      {/* 족자 그림 */}
      <rect x="292" y="14" width="34" height="2" fill={WOOD.dark} />
      <rect x="294" y="16" width="30" height="44" fill="#f8f0da" />
      <rect x="294" y="16" width="30" height="44" fill="none" stroke="#c9ad72" strokeWidth="1" />
      <path d="M298 48 L306 34 L312 42 L316 36 L321 48 Z" fill="#6a8f6a" />
      <rect x="312" y="22" width="5" height="5" fill="#e0603a" />
      <rect x="292" y="60" width="34" height="2" fill={WOOD.dark} />
      <Bookshelf x={340} y={20} w={56} h={86} />
      {/* 시계 */}
      <circle cx="414" cy="34" r="9" fill={WOOD.mid} />
      <circle cx="414" cy="34" r="7" fill="#fdf6e3" />
      <rect x="413" y="28" width="2" height="7" fill="#3b2414" />
      <rect x="413" y="33" width="5" height="2" fill="#3b2414" />

      <Rug x={256} y={150} w={160} h={128} />
      {/* 안락의자 */}
      <Shadow x={366} y={170} w={60} h={10} />
      <rect x="372" y="108" width="50" height="24" fill="#e7d6a8" />
      <rect x="372" y="108" width="50" height="3" fill="#f6ead0" />
      <rect x="368" y="128" width="58" height="34" fill="#efe1b8" />
      <rect x="368" y="128" width="10" height="34" fill="#dcc690" />
      <rect x="416" y="128" width="10" height="34" fill="#cdb57a" />
      <rect x="378" y="136" width="38" height="14" fill="#f8eed3" />
      <rect x="378" y="150" width="38" height="12" fill="#e6d3a2" />
      <rect x="372" y="162" width="5" height="7" fill={WOOD.dark} />
      <rect x="417" y="162" width="5" height="7" fill={WOOD.dark} />
      <rect x="386" y="138" width="14" height="10" fill="#c0504d" opacity="0.85" />
      <rect x="386" y="138" width="14" height="2" fill="#e07a6a" />

      {/* 커피 테이블 */}
      <Shadow x={282} y={232} w={108} h={12} />
      <rect x="284" y="196" width="104" height="20" fill="url(#os-plank)" />
      <rect x="284" y="196" width="104" height="2" fill={WOOD.hi} />
      <rect x="284" y="216" width="104" height="8" fill={WOOD.mid} />
      <rect x="288" y="224" width="7" height="12" fill={WOOD.dark} />
      <rect x="377" y="224" width="7" height="12" fill={WOOD.dark} />
      {/* 에스프레소 머신 */}
      <rect x="298" y="158" width="40" height="44" fill="#5b5d66" />
      <rect x="298" y="158" width="40" height="3" fill="#8a8d97" />
      <rect x="301" y="163" width="34" height="10" fill="#70737d" />
      <rect x="304" y="166" width="6" height="4" fill="#2b2b30" />
      <circle cx="324" cy="168" r="3" fill="#d9dce3" />
      <rect x="323" y="166" width="1" height="2" fill="#c0504d" />
      <rect x="306" y="176" width="24" height="4" fill="#2b2b30" />
      <rect x="316" y="180" width="4" height="4" fill="#2b2b30" />
      <rect x="301" y="194" width="34" height="5" fill="#3d3f46" />
      <rect x="333" y="161" width="2" height="2" fill="#6ee7a8" className="animate-pulse" />
      <Mug x={312} y={185} color="#fdf6e3" />
      <Mug x={350} y={190} color="#9fc7e8" />
      <Plant x={364} y={168} scale={0.55} />

      {/* 사이드 테이블과 스탠드 */}
      <Shadow x={236} y={300} w={34} h={8} />
      <rect x="236" y="262" width="32" height="6" fill={WOOD.light} />
      <rect x="236" y="262" width="32" height="1" fill={WOOD.hi} />
      <rect x="238" y="268" width="28" height="30" fill={WOOD.mid} />
      <rect x="242" y="274" width="20" height="8" fill={WOOD.base} />
      <rect x="250" y="277" width="4" height="2" fill="#e0b04a" />
      <TableLamp x={243} y={240} />
    </g>
  );
}

function ServerRoom() {
  return (
    <g>
      <rect x="442" y="8" width="190" height="168" fill="url(#os-tile)" />
      <rect x="442" y="8" width="190" height="54" fill="url(#os-yellow)" />
      <WallTrim x={442} y={58} w={190} />

      {[452, 494].map((rx) => (
        <g key={rx}>
          <Shadow x={rx - 2} y={128} w={44} h={10} />
          <rect x={rx} y="24" width="38" height="8" fill="#3a4266" />
          <rect x={rx} y="24" width="38" height="2" fill="#5a648f" />
          <rect x={rx} y="32" width="38" height="98" fill="#1d2340" />
          <rect x={rx + 34} y="32" width="4" height="98" fill="#141831" />
          {Array.from({ length: 11 }, (_, unit) => (
            <g key={unit}>
              <rect x={rx + 3} y={35 + unit * 8.6} width="30" height="6" fill="#262d50" />
              <rect
                className={unit % 3 === 0 ? "animate-pulse" : undefined}
                x={rx + 5}
                y={37 + unit * 8.6}
                width="2"
                height="2"
                fill={unit % 4 === 1 ? "#ffd166" : "#6ee7a8"}
              />
              <rect x={rx + 9} y={37 + unit * 8.6} width="2" height="2" fill="#60a5fa" />
              <rect x={rx + 14} y={37.5 + unit * 8.6} width="16" height="1" fill="#46507f" />
            </g>
          ))}
        </g>
      ))}

      {/* 경고 표지판 */}
      <rect x="540" y="24" width="38" height="24" fill="#fdf6e3" stroke="#3b2414" strokeWidth="1" />
      <rect x="540" y="24" width="38" height="6" fill="#e0a526" />
      <path d="M552 46 L559 33 L566 46 Z" fill="#f6c443" stroke="#3b2414" strokeWidth="1" />
      <rect x="558" y="37" width="2" height="5" fill="#3b2414" />
      <rect x="558" y="43" width="2" height="2" fill="#3b2414" />
      {/* 경광등 */}
      <circle cx="594" cy="30" r="20" fill="url(#os-red-glow)" className="animate-pulse" />
      <rect x="588" y="34" width="12" height="4" fill="#3b3b45" />
      <rect x="590" y="24" width="8" height="10" fill="#ef4444" className="animate-pulse" />
      <rect x="591" y="25" width="2" height="4" fill="#ffb4a8" />

      {/* 서류 캐비닛 2개 */}
      {[586, 608].map((cx) => (
        <g key={cx}>
          <Shadow x={cx - 2} y={136} w={24} h={8} />
          <rect x={cx} y="72" width="20" height="66" fill="#8f978f" />
          <rect x={cx} y="72" width="20" height="3" fill="#b5bdb5" />
          <rect x={cx + 17} y="75" width="3" height="63" fill="#6f776f" />
          {[78, 98, 118].map((dy) => (
            <g key={dy}>
              <rect x={cx + 2} y={dy} width="14" height="17" fill="#a3aba3" />
              <rect x={cx + 5} y={dy + 3} width="8" height="4" fill="#f3efe0" />
              <rect x={cx + 6} y={dy + 10} width="6" height="2" fill="#4f564f" />
            </g>
          ))}
        </g>
      ))}
      {/* 케이블 */}
      <path d="M472 130 V150 H520 V130" fill="none" stroke="#3b3b45" strokeWidth="2" />
      <path d="M514 130 V144 H560" fill="none" stroke="#c0504d" strokeWidth="1.5" />
    </g>
  );
}

function Bedroom() {
  return (
    <g>
      <rect x="442" y="188" width="190" height="164" fill="url(#os-floor)" />
      <rect x="442" y="188" width="190" height="46" fill="url(#os-paper)" />
      <WallTrim x={442} y={230} w={190} />

      {/* 창문 */}
      <rect x="468" y="194" width="50" height="34" fill={WOOD.mid} />
      <rect x="471" y="197" width="44" height="28" fill="#8fc3ec" />
      <rect x="471" y="215" width="44" height="10" fill="#b9dcf5" />
      <rect x="480" y="200" width="10" height="4" fill="#ffffff" />
      <rect x="484" y="198" width="8" height="4" fill="#ffffff" />
      <rect x="492" y="197" width="2" height="28" fill={WOOD.mid} />
      <rect x="471" y="210" width="44" height="2" fill={WOOD.mid} />
      <rect x="464" y="192" width="8" height="38" fill="#d9a0a0" />
      <rect x="514" y="192" width="8" height="38" fill="#c98e8e" />
      {/* 액자 */}
      <Frame x={554} y={196} w={30} h={26}>
        <rect x="557" y="199" width="24" height="20" fill="#f6d1b8" />
        <circle cx="569" cy="209" r="6" fill="#e86a5a" />
        <rect x="563" y="215" width="12" height="4" fill="#6aa05a" />
      </Frame>

      <Plant x={448} y={244} scale={1.2} />
      <Rug x={478} y={286} w={74} h={56} fill="#e6d0c4" edge="#c49a8a" />
      {/* 협탁 */}
      <Shadow x={502} y={274} w={28} h={8} />
      <rect x="504" y="252" width="24" height="5" fill={WOOD.light} />
      <rect x="504" y="252" width="24" height="1" fill={WOOD.hi} />
      <rect x="506" y="257" width="20" height="20" fill={WOOD.mid} />
      <rect x="509" y="262" width="14" height="8" fill={WOOD.base} />
      <TableLamp x={507} y={230} />

      {/* 침대 */}
      <Shadow x={534} y={338} w={98} h={10} />
      <rect x="538" y="240" width="90" height="16" fill={WOOD.mid} />
      <rect x="538" y="240" width="90" height="3" fill={WOOD.light} />
      <rect x="542" y="256" width="82" height="80" fill="#fbf6e8" />
      <rect x="548" y="260" width="32" height="18" fill="#ffffff" />
      <rect x="548" y="276" width="32" height="2" fill="#e4dccb" />
      <rect x="586" y="260" width="32" height="18" fill="#ffffff" />
      <rect x="586" y="276" width="32" height="2" fill="#e4dccb" />
      <rect x="542" y="284" width="82" height="52" fill="#d9c08e" />
      <rect x="542" y="284" width="82" height="6" fill="#f3ead2" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect key={`${row}-${col}`} x={548 + col * 19} y={296 + row * 13} width="8" height="6" fill="#c9ab72" opacity={(row + col) % 2 ? 1 : 0.5} />
        )),
      )}
      <rect x="618" y="284" width="6" height="52" fill={INK} opacity="0.12" />
      <rect x="538" y="334" width="90" height="8" fill={WOOD.mid} />
      <rect x="538" y="334" width="90" height="2" fill={WOOD.light} />
    </g>
  );
}

function Partitions() {
  return (
    <g>
      {/* 업무실 | 휴게실 (아래는 통로) */}
      <rect x="218" y="254" width="12" height="98" fill="url(#os-floor)" />
      <rect x="218" y="8" width="12" height="246" fill={WOOD.mid} />
      <rect x="218" y="8" width="4" height="246" fill={WOOD.light} />
      <rect x="227" y="8" width="3" height="246" fill={WOOD.dark} />
      <rect x="218" y="254" width="12" height="4" fill={WOOD.dark} />
      <rect x="230" y="92" width="4" height="162" fill={INK} opacity="0.12" />
      {/* 휴게실 | 오른쪽 방들 */}
      <rect x="430" y="8" width="12" height="344" fill={WOOD.mid} />
      <rect x="430" y="8" width="4" height="344" fill={WOOD.light} />
      <rect x="439" y="8" width="3" height="344" fill={WOOD.dark} />
      <rect x="442" y="62" width="4" height="290" fill={INK} opacity="0.12" />
      {/* 서버실 | 숙소 (가운데 문) */}
      {[
        [442, 34],
        [512, 120],
      ].map(([wx, ww]) => (
        <g key={wx}>
          <rect x={wx} y="176" width={ww} height="12" fill={WOOD.mid} />
          <rect x={wx} y="176" width={ww} height="4" fill={WOOD.light} />
          <rect x={wx} y="185" width={ww} height="3" fill={WOOD.dark} />
        </g>
      ))}
      <rect x="476" y="180" width="36" height="8" fill="#d8c79a" />
      {/* 바깥 테두리 */}
      <rect x="4" y="4" width="632" height="352" fill="none" stroke={WOOD.dark} strokeWidth="8" />
    </g>
  );
}

function Signboard() {
  return (
    <g>
      <rect x="268" y="320" width="128" height="24" fill={INK} opacity="0.3" transform="translate(3 3)" />
      <rect x="268" y="320" width="128" height="24" fill="#4a2c18" />
      <rect x="270" y="322" width="124" height="20" fill="none" stroke="#e0a526" strokeWidth="1.5" />
      <path d="M279 326 L281 331 L286 331 L282 334 L284 339 L279 336 L274 339 L276 334 L272 331 L277 331 Z" fill="#ffd977" />
      <path d="M385 326 L387 331 L392 331 L388 334 L390 339 L385 336 L380 339 L382 334 L378 331 L383 331 Z" fill="#ffd977" />
      <text x="332" y="336" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffd977">
        신비 에이전트 사무실
      </text>
    </g>
  );
}
