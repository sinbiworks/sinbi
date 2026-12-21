export type PersonaCard = {
  image: string;
  title: string;
  description: string;
  href?: "/persona/saju";
};

// href가 없는 카드는 아직 페이지가 없어 '준비 중'으로 표시한다.
// Persona 페이지와 사주 관리자 페이지(/admin/persona)가 함께 쓴다.
export const PERSONA_CARDS: PersonaCard[] = [
  { image: "01-saju", title: "사주팔자", description: "생년월일시 기반 운세 해석", href: "/persona/saju" },
  { image: "02-personality", title: "성격 유형 검사", description: "설문 기반 성격 분류" },
  { image: "03-tarot", title: "AI 타로", description: "카드 추첨 및 상징 해석" },
  { image: "04-compatibility", title: "AI 궁합", description: "두 사람의 유형과 관계 탐색" },
  { image: "05-dreams", title: "꿈 해몽", description: "꿈의 내용을 자연어로 해석" },
  { image: "06-numerology", title: "수비학", description: "생년월일 기반 숫자 계산" },
  { image: "07-zodiac", title: "별자리 운세", description: "생일 기반 서양 별자리 해석" },
  { image: "08-career", title: "직업 유형 검사", description: "흥미와 관심사 기반 유형 탐색" },
  { image: "09-self-discovery", title: "AI 성격 탐색", description: "질문과 답변을 통한 자기 탐색" },
];
