// 에이전트 설정에서 고르고 작업장에서 맡는 팀 역할. 화면 표시용 목록이다.
export const TEAM_ROLES = [
  { id: "aa", code: "AA", label: "아키텍트", description: "서비스 전체 구조와 기술 방향을 설계합니다." },
  { id: "dba", code: "DBA", label: "DB관리자", description: "테이블 설계와 데이터 품질·권한을 관리합니다." },
  { id: "dev", code: "DEV", label: "서버개발자", description: "FastAPI 백엔드 API와 비즈니스 로직을 개발합니다." },
  { id: "fe", code: "FE", label: "프론트 엔지니어", description: "Next.js 화면과 사용자 경험을 만듭니다." },
] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];
export type TeamRoleId = TeamRole["id"];

// 에이전트로 고를 수 있는 신비 캐릭터 12종. 그림은 public/agents/{id}.webp에 있다.
export const AGENT_CHARACTERS = [
  { id: "publisher", name: "퍼블리셔" },
  { id: "developer", name: "디벨로퍼" },
  { id: "architect", name: "아키텍트" },
  { id: "dba", name: "DBA" },
  { id: "stargazer", name: "별지기" },
  { id: "barista", name: "바리스타" },
  { id: "gamer", name: "게이머" },
  { id: "gardener", name: "정원사" },
  { id: "detective", name: "탐정" },
  { id: "guitarist", name: "기타리스트" },
  { id: "dreamer", name: "잠꾸러기" },
  { id: "photographer", name: "사진가" },
] as const;

export type AgentCharacterId = (typeof AGENT_CHARACTERS)[number]["id"];

export const AGENT_NAME_MAX_LENGTH = 20;
