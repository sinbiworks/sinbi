# sinbi

신비웍스(sinbiworks.com) 사이트 저장소입니다. 이 문서는 에이전트 페이지를 설명합니다. 에이전트 페이지는 캐릭터 에이전트가 사람 대신 화면을 지키는 관리실, 라운지, 작업장 세 곳입니다.

## 구조

모든 데이터는 아래 순서로만 오갑니다. 프론트엔드는 Supabase에 직접 접속하지 않습니다.

```text
Frontend (Next.js) → Backend (FastAPI, backend/main.py) → Supabase (Auth / DB)
```

| 영역 | 기술 |
|---|---|
| 프론트엔드 | Next.js App Router(정적 내보내기), TypeScript, Tailwind CSS, shadcn/ui, Zustand, lucide-react |
| 백엔드 | FastAPI, Pydantic, httpx |
| 데이터·인증 | Supabase |
| 메일 | Resend(보내기), Cloudflare Email Worker(받기, `cloudflare/inbound-mail-worker.js`) |

## 에이전트 페이지

### 1. 관리실 에이전트 사무실 (`/admin` → 에이전트 탭)

관리자만 들어갈 수 있습니다. 아이소메트릭 본사 그림 위에 담당 에이전트가 있고, 에이전트를 누르면 그 에이전트가 맡은 화면으로 이동합니다.

| 에이전트 | 이름 | 하는 일 | 화면 |
|---|---|---|---|
| 총괄 | 신비 | 일을 맡지 않고 위쪽 사장실 의자에 앉아 있음 | 없음 |
| 메일 관리자 | 천왕성 | 사이트로 들어온 메일 확인, 메일 쓰기, 주소록, 팀 초대 | `/admin/mail` |
| 사주 관리자 | 명운 | 사주 등 Persona 페이지 관리 | `/admin/persona` |
| 게임 관리자 | 픽셀 | 루틴 지시문 저장·수정·삭제 | `/admin/game` |

- 신비를 뺀 에이전트들은 쉬었다가 사무실 안 정해진 지점으로 걸어 다닙니다. 마우스를 올리면 멈춥니다.
- 아래 '업무 일지'와 '상태 제어'에서 에이전트 상태(작업·동기화·대기·휴식)를 바꿀 수 있습니다. 지금은 화면에서만 바뀌고 저장되지 않습니다.
- 게임 관리자 페이지는 지시문을 보관만 합니다. 자동 실행이나 예약은 하지 않습니다.

관련 파일: `frontend/app/admin/AgentOffice.tsx`, `frontend/app/admin/game/`, 캐릭터 그림 `frontend/public/admin/hq/`

### 2. 라운지 (`/lounge`)

팀원(Supabase `students.team = '1팀'`)과 관리자만 들어갈 수 있습니다. 팀원은 로그인하면 이메일 로그인과 Google 로그인 모두 라운지로 바로 옵니다.

- **에이전트 설정**: 이름(20자까지), 역할 1개, 캐릭터 12개 중 1개를 고르고 '저장'하면 라운지에 내 에이전트가 이름표를 달고 앉습니다. '작업장 이동'을 누르면 저장한 뒤 작업장으로 갑니다.
  - AA 아키텍트, DBA DB관리자, DEV 서버개발자, FE 프론트 엔지니어 중에서 역할을 고릅니다.
- **걸어서 이동**: 내 에이전트를 누르고 바닥을 누르면 그곳으로 걸어갑니다. 물건을 누르면 그 앞으로 가서 상호작용합니다.
  - 소파, 안락의자, 커피 바, 책장, 망원경, 메모 게시판, 찻상, 노트북 테이블 등이 있습니다.
  - 위치가 저장되어 다른 팀원 화면에서도 내 에이전트가 걸어갑니다. 10초마다 다시 불러옵니다.
- **온라인 상태**: 로그아웃한 팀원의 에이전트는 방에서 사라집니다. 아래 '라운지의 에이전트' 목록에는 오프라인으로 남습니다.
  - 로그아웃하지 않고 창만 닫았다면 30분 동안 활동이 없을 때 오프라인이 됩니다.
- 화면에는 실명 대신 에이전트 이름만 보입니다.

관련 파일: `frontend/app/lounge/`, `frontend/components/AgentSetup.tsx`, `frontend/components/TeamGate.tsx`

### 3. 작업장 (`/workshop`)

라운지와 같은 사람만 들어갈 수 있습니다. 네 역할 구역(FE·DEV·AA·DBA)과 가운데 회의 공간이 있습니다.

- 에이전트는 자기 역할 책상 뒤에 앉습니다. 같은 역할을 여러 명이 맡을 수 있습니다.
- **역할 바꾸기**: 내 에이전트를 누르고 다른 역할 구역의 바닥이나 책상을 누르면 그쪽으로 걸어가며 역할이 바뀝니다.
  - 가운데 회의 공간이나 커피 머신 쪽으로 가면 역할은 그대로입니다.
- **물건**: 회의 의자, 소파, 커피 머신, 스탠드(불이 켜짐), 망원경, 책장, 화분과 상호작용할 수 있습니다.
- **모여주세요 (관리자)**: 모든 에이전트를 가운데 회의 의자에 앉힙니다. 모여 있는 동안에는 움직일 수 없습니다. '자리로 돌아가기'로 풉니다.
- **라운지로 모여요 (팀원)**: 다른 팀원 화면에 "라운지로 갈까요?" 안내가 10분 동안 뜹니다. 각자 '라운지로 가기'나 '여기 있을게요'를 고릅니다.
- 로그아웃한 팀원의 에이전트는 작업장에서 사라집니다.
- 머리글에서 비밀번호 변경과 로그아웃을 바로 할 수 있습니다.

관련 파일: `frontend/app/workshop/WorkshopDesk.tsx`, 걷기·물건 공통 부품 `frontend/components/room/`, 방 지도(바닥·물건 좌표) `frontend/lib/room-map.ts`

## API

요청과 응답의 형태는 각 기능 폴더(`backend/spokes/...`, `backend/shared/...`)의 `adapter/inbound/api/v1/schema/*_schema.py` Pydantic 모델과 `frontend/lib/api-contract.ts`의 TypeScript 타입에 정의되어 있습니다.

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/api/team-access` | 로그인 | 라운지·작업장 입장 확인. 1팀 또는 관리자만 통과 |
| GET | `/api/workshop/roles` | 1팀·관리자 | 팀 에이전트 목록, 위치, 온라인 여부, 모임 상태, 라운지 모임 요청 |
| POST | `/api/workshop/agent` | 1팀·관리자 | 에이전트 이름·역할·캐릭터 저장 |
| POST | `/api/workshop/role` | 1팀·관리자 | 역할 변경 |
| POST | `/api/workshop/position` | 1팀·관리자 | 라운지·작업장 위치와 상호작용 중인 물건 저장 |
| POST | `/api/workshop/lounge-call` | 1팀·관리자 | 라운지로 모이자는 요청 |
| POST | `/api/workshop/meeting` | 관리자 | 모여주세요 / 자리로 돌아가기 |
| GET | `/api/admin/routines` | 관리자 | 루틴 지시문 목록 |
| POST | `/api/admin/routines/save` | 관리자 | 루틴 저장(새로 만들기·고치기) |
| POST | `/api/admin/routines/delete` | 관리자 | 루틴 삭제 |

## Supabase 테이블

모든 테이블은 RLS를 켜 두었고, 백엔드의 `service_role`만 읽고 씁니다.

| 테이블 | 내용 |
|---|---|
| `workshop_roles` | 팀원별 에이전트(이름, 역할, 캐릭터), 온라인 상태, 라운지·작업장 위치 |
| `workshop_meetings` | 팀별 모임 상태와 라운지 모임 요청 |
| `admin_routines` | 게임 관리자 루틴 지시문 |

## 로컬 실행

```bash
# 백엔드 (프로젝트 루트에서, backend/.env 필요)
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8080 --reload

# 프론트엔드 (frontend/ 에서) → http://127.0.0.1:5173
npm install
npm run dev
```

- 프론트엔드 개발 서버는 `/api/*` 요청을 `http://127.0.0.1:8080`으로 넘깁니다.
- 백엔드에는 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `ADMIN_EMAILS`, `RESEND_API_KEY`, `FRONTEND_URL` 등이 필요합니다.
- 이 값들은 저장소에 올리지 않습니다.
- `npm run build`는 ESLint(경고 0개)와 TypeScript 검사를 함께 실행합니다.

## 알아 둘 점

- Windows 설정에서 '애니메이션 효과'를 끈 컴퓨터에서는 걸을 때 통통 튀는 동작과 라운지가 오르내리는 효과가 보이지 않습니다. 걸어서 이동하는 동작은 그대로 보입니다.
- 에이전트는 길찾기 없이 직선으로 걷습니다.
- 개발 규칙은 `CLAUDE.md`(`AGENTS.md`)에 있습니다.
