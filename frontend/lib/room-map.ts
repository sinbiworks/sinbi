// 라운지·작업장 그림(원본 1672 × 941px) 기준으로 걸어 다닐 수 있는 바닥과 상호작용할 수 있는 물건을 정한다.
// 좌표는 그림 픽셀이고, 화면에서는 백분율로 바꿔 배치한다.
export const ROOM = { width: 1672, height: 941 };

export type Point = { x: number; y: number };
type Rect = { left: number; top: number; right: number; bottom: number };

export type Hotspot = {
  id: string;
  label: string;
  // sit: 그 자리에 앉는다. stand: 물건 앞에 서서 상호작용한다.
  pose: "sit" | "stand";
  rect: Rect;
  // 에이전트가 걸어가 멈추는 발끝 위치.
  stand: Point;
  // 도착하면 머리 위 말풍선에 보여 줄 행동.
  action: string;
  // 누군가 상호작용하면 불이 켜지는 조명.
  glow?: boolean;
  // 여러 에이전트가 함께 쓸 수 있는 자리(작업 책상).
  shared?: boolean;
};

export type RoomMap = { hotspots: Hotspot[]; isFloor: (point: Point) => boolean };

export const pctX = (x: number) => `${(x / ROOM.width) * 100}%`;
export const pctY = (y: number) => `${(y / ROOM.height) * 100}%`;

const rect = (left: number, top: number, right: number, bottom: number): Rect => ({ left, top, right, bottom });
const inRect = ({ x, y }: Point, area: Rect) => x >= area.left && x <= area.right && y >= area.top && y <= area.bottom;

function inPolygon({ x, y }: Point, polygon: Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function hotspotById(map: RoomMap, id: string | null) {
  return id ? map.hotspots.find((hotspot) => hotspot.id === id) : undefined;
}

const WORKSHOP_FLOOR = [rect(40, 270, 1630, 890), rect(130, 140, 585, 270), rect(1085, 140, 1545, 270)];
// 책상·회의 테이블·소파·수납장 위로는 걸어갈 수 없다.
const WORKSHOP_BLOCKED = [
  rect(210, 235, 520, 335), rect(1150, 235, 1465, 335), rect(210, 540, 520, 640), rect(1150, 540, 1465, 640),
  rect(750, 420, 920, 590), rect(245, 760, 495, 885), rect(1155, 800, 1455, 880),
];

export const WORKSHOP_MAP: RoomMap = {
  isFloor: (point) => WORKSHOP_FLOOR.some((area) => inRect(point, area)) && !WORKSHOP_BLOCKED.some((area) => inRect(point, area)),
  hotspots: [
    { id: "meeting-top", label: "회의 의자", pose: "sit", rect: rect(790, 300, 880, 395), stand: { x: 835, y: 392 }, action: "💬 회의 중" },
    { id: "meeting-right", label: "회의 의자", pose: "sit", rect: rect(925, 430, 1010, 545), stand: { x: 965, y: 508 }, action: "💬 회의 중" },
    { id: "meeting-bottom", label: "회의 의자", pose: "sit", rect: rect(790, 590, 880, 690), stand: { x: 835, y: 652 }, action: "💬 회의 중" },
    { id: "meeting-left", label: "회의 의자", pose: "sit", rect: rect(660, 430, 745, 545), stand: { x: 705, y: 508 }, action: "💬 회의 중" },
    { id: "desk-fe", label: "퍼블리셔(FE) 책상", pose: "sit", rect: rect(325, 160, 415, 240), stand: { x: 368, y: 238 }, action: "💻 작업 중", shared: true },
    { id: "desk-dev", label: "디벨로퍼(DEV) 책상", pose: "sit", rect: rect(1275, 160, 1365, 240), stand: { x: 1318, y: 238 }, action: "💻 작업 중", shared: true },
    { id: "desk-aa", label: "아키텍트(AA) 책상", pose: "sit", rect: rect(325, 465, 415, 545), stand: { x: 371, y: 541 }, action: "💻 작업 중", shared: true },
    { id: "desk-dba", label: "DBA 책상", pose: "sit", rect: rect(1270, 465, 1360, 545), stand: { x: 1313, y: 541 }, action: "💻 작업 중", shared: true },
    { id: "sofa-left", label: "소파", pose: "sit", rect: rect(250, 760, 365, 880), stand: { x: 315, y: 858 }, action: "🛋️ 쉬는 중" },
    { id: "sofa-right", label: "소파", pose: "sit", rect: rect(365, 760, 490, 880), stand: { x: 425, y: 858 }, action: "🛋️ 쉬는 중" },
    { id: "coffee", label: "커피 머신", pose: "stand", rect: rect(1215, 745, 1310, 830), stand: { x: 1262, y: 885 }, action: "☕ 커피 내리는 중" },
    { id: "lamp", label: "스탠드", pose: "stand", rect: rect(1380, 750, 1450, 830), stand: { x: 1415, y: 885 }, action: "💡 불 켜는 중", glow: true },
    { id: "telescope", label: "망원경", pose: "stand", rect: rect(970, 145, 1065, 300), stand: { x: 1000, y: 330 }, action: "🔭 별 보는 중" },
    { id: "books-left", label: "책장", pose: "stand", rect: rect(40, 110, 125, 390), stand: { x: 175, y: 430 }, action: "📚 책 찾는 중" },
    { id: "books-right", label: "책장", pose: "stand", rect: rect(1550, 110, 1632, 390), stand: { x: 1500, y: 430 }, action: "📚 책 찾는 중" },
    { id: "plant", label: "화분", pose: "stand", rect: rect(600, 140, 685, 270), stand: { x: 642, y: 320 }, action: "🪴 물 주는 중" },
  ],
};

const LOUNGE_FLOOR: Point[] = [
  { x: 95, y: 585 }, { x: 610, y: 330 }, { x: 1060, y: 330 }, { x: 1580, y: 585 },
  { x: 1580, y: 640 }, { x: 1060, y: 870 }, { x: 610, y: 870 }, { x: 95, y: 640 },
];

export const LOUNGE_MAP: RoomMap = {
  isFloor: (point) => inPolygon(point, LOUNGE_FLOOR),
  hotspots: [
    { id: "sofa-left", label: "소파", pose: "sit", rect: rect(640, 360, 765, 455), stand: { x: 700, y: 440 }, action: "🛋️ 쉬는 중" },
    { id: "sofa-center", label: "소파", pose: "sit", rect: rect(775, 345, 895, 440), stand: { x: 835, y: 425 }, action: "🛋️ 쉬는 중" },
    { id: "sofa-right", label: "소파", pose: "sit", rect: rect(905, 360, 1030, 455), stand: { x: 975, y: 440 }, action: "🛋️ 쉬는 중" },
    { id: "armchair-left", label: "안락의자", pose: "sit", rect: rect(510, 520, 640, 635), stand: { x: 575, y: 610 }, action: "😌 쉬는 중" },
    { id: "armchair-right", label: "안락의자", pose: "sit", rect: rect(1040, 520, 1165, 635), stand: { x: 1100, y: 610 }, action: "😌 쉬는 중" },
    { id: "reading-chair", label: "책 읽는 의자", pose: "sit", rect: rect(1245, 390, 1365, 525), stand: { x: 1300, y: 470 }, action: "📖 책 읽는 중" },
    { id: "bookshelf", label: "책장", pose: "stand", rect: rect(1370, 300, 1520, 545), stand: { x: 1430, y: 565 }, action: "📚 책 고르는 중" },
    { id: "coffee-bar", label: "커피 바", pose: "stand", rect: rect(265, 360, 365, 455), stand: { x: 300, y: 600 }, action: "☕ 커피 내리는 중" },
    { id: "stool-left", label: "바 의자", pose: "sit", rect: rect(335, 455, 395, 565), stand: { x: 365, y: 525 }, action: "🥤 바에서 쉬는 중" },
    { id: "stool-right", label: "바 의자", pose: "sit", rect: rect(400, 445, 460, 555), stand: { x: 430, y: 515 }, action: "🥤 바에서 쉬는 중" },
    { id: "telescope", label: "망원경", pose: "stand", rect: rect(1145, 250, 1235, 410), stand: { x: 1190, y: 445 }, action: "🔭 별 보는 중" },
    { id: "laptop-table", label: "노트북 테이블", pose: "sit", rect: rect(1300, 570, 1490, 705), stand: { x: 1345, y: 700 }, action: "💻 노트북 작업 중" },
    { id: "board", label: "메모 게시판", pose: "stand", rect: rect(90, 375, 205, 530), stand: { x: 200, y: 600 }, action: "📌 메모 보는 중" },
    { id: "tea-table", label: "찻상", pose: "stand", rect: rect(700, 470, 970, 585), stand: { x: 835, y: 640 }, action: "🍵 차 따르는 중" },
    { id: "floor-lamp", label: "스탠드", pose: "stand", rect: rect(1515, 410, 1590, 590), stand: { x: 1525, y: 625 }, action: "💡 불 켜는 중", glow: true },
  ],
};
