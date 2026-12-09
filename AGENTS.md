# AGENTS.md

이 저장소에서 작업하는 모든 AI 에이전트는 아래 **데이터 흐름 아키텍처 불변식(하네스)**, **카파시 4대 코딩 규칙**, **표준 기술 스택과 품질 기준**을 반드시 준수한다.

---

## 1. 아키텍처 불변식: `Frontend ↔ Backend ↔ Supabase`

프론트엔드에서 입력되는 모든 데이터와 사용자에게 출력되는 모든 데이터는 **예외 없이 `backend/`(FastAPI)를 중계 경계로 통과**해야 한다.

```text
[Frontend (Next.js App Router)] ──(HTTP + HttpOnly Cookie)──▶ [Backend (FastAPI)] ──(httpx / Server Env)──▶ [Supabase]
[Frontend (Next.js App Router)] ◀──(검증·가공된 JSON 응답)──── [Backend (FastAPI)] ◀──(Supabase 응답)──────── [Supabase]
```

### 필수 규칙
1. **모든 입력은 백엔드를 경유**: 로그인, 회원가입, 조회, 생성, 수정, 삭제, 채팅 질의 등 `frontend/`에서 발생한 모든 입력 데이터는 반드시 `backend/` 엔드포인트로 전송한 뒤 백엔드에서 Supabase로 전달한다.
2. **모든 출력은 백엔드를 경유**: Supabase에서 조회·응답된 데이터는 반드시 `backend/`가 상태 코드, 인증 여부, 응답 필드를 검증·가공한 뒤 `frontend/`로 반환한다.
3. **서버 측 검증 및 세션 유지**: 인증·인가(`current_user`, `require_frontend`)와 입력 스키마 검증(Pydantic)은 `backend/`에서 강제하며, 프론트엔드는 `credentials: "include"`로 HttpOnly 쿠키 세션을 전달한다.

### 절대 금지 사항 (Hard Guardrails)
- `frontend/`에 `@supabase/supabase-js` 등 Supabase 클라이언트 SDK를 설치하거나 임포트하지 않는다.
- `frontend/`에서 `*.supabase.co` 또는 Supabase Auth/REST/Storage/Realtime API를 직접 `fetch` 호출하지 않는다.
- `frontend/` 코드와 클라이언트에 공개되는 환경 변수(`NEXT_PUBLIC_SUPABASE_*` 등)에 Supabase URL이나 키를 노출하지 않는다.
- 백엔드 승인 없이 프론트엔드 상태만으로 로그인 성공·권한 통과·데이터 저장 완료로 처리하지 않는다.

---

## 2. 카파시(Karpathy) 4대 작업 규칙

### Rule 1. Think Before Coding (추측 금지 · 구현 전 확인)
- 요구사항을 임의로 추측하거나 불확실한 부분을 조용히 넘기지 않는다.
- 코드를 수정하기 전에 `frontend/`, `backend/main.py`의 실제 API 계약(엔드포인트, 요청/응답 스키마, 쿠키/CORS/환경 변수)을 먼저 확인한다.
- 해석이 여러 가지이거나 아키텍처 트레이드오프가 있으면 구현 전에 질문하거나 선택지를 명확히 알린다.

### Rule 2. Simplicity First (단순성 우선 · 과잉 설계 금지)
- 요청을 해결하는 **최소한의 단순한 코드**만 작성한다.
- 요청받지 않은 추상화 계층, 범용 래퍼, 불필요한 상태 관리 라이브러리, 예측성 설정 옵션을 추가하지 않는다.
- "시니어 엔지니어가 보기에 과하게 복잡한가?"를 스스로 점검하고, 그렇다면 즉시 단순화한다.

### Rule 3. Surgical Changes (외과적 수정 · 최소 범위 변경)
- 현재 작업과 직접 관련된 파일과 줄만 수정한다.
- 무관한 기존 코드의 포맷, 변수명, 주석, 정상 동작하는 다른 모듈을 임의로 리팩터링하지 않는다.
- 기존 프로젝트의 스타일과 아래 표준 기술 스택을 따른다.

### Rule 4. Goal-Driven Execution (목표 기반 검증 루프)
- 작업을 시작할 때 **검증 가능한 완료 조건**을 먼저 정하고, 구현 후 모든 조건이 통과할 때까지 확인한다.
- 단순히 코드 작성이나 컴파일에서 멈추지 말고, 실제 데이터 흐름(`Frontend → Backend → Supabase → Backend → Frontend`)과 오류 처리(401/403/5xx)가 기대대로 동작하는지 검증한다.

---

## 3. 표준 기술 스택

| 역할 | 표준 기술 |
| --- | --- |
| 프레임워크 | Next.js App Router |
| 언어 | TypeScript |
| UI | shadcn/ui |
| CSS | Tailwind CSS |
| 클라이언트 전역 상태 | Zustand |
| 아이콘 | Lucide React |
| 백엔드 | FastAPI |
| 데이터베이스 및 인증 | Supabase |
| 패키지 관리자 | npm |
| 린터 | ESLint |

## 4. 기존 코드 리팩터링

- 기존 React/Vite 기반 프런트엔드를 Next.js App Router 기반으로 전환한다.
- 표준 기술 스택과 일치하지 않는 기존 코드를 리팩터링한다.
- 기존 UI 컴포넌트를 shadcn/ui와 Tailwind CSS 기반으로 전환한다.
- 클라이언트 전역 상태를 Zustand로 통합한다.
- 역할이 중복되는 기존 라이브러리를 표준 라이브러리로 대체한 뒤 제거한다.
- 기존 서비스의 기능과 비즈니스 로직을 유지한다.
- FastAPI를 통한 Supabase 단일 게이트웨이 구조를 유지한다.
- 이 기술 스택 전환은 외과적 수정 원칙의 승인된 예외다. 전환에 필요한 범위만 변경한다.

## 5. 의존성 통제

- 표준 기술 스택을 임의로 변경하지 않는다.
- 기존 표준 라이브러리와 컴포넌트를 우선 재사용한다.
- 표준 기술 스택으로 전환하는 데 필요한 의존성 설치와 제거를 허용한다.
- 그 외 신규 라이브러리 설치와 의존성 버전 변경은 사용자 승인을 받는다.
- shadcn/ui 공식 필수 의존성은 허용한다.
- MUI, Ant Design, Chakra UI, Bootstrap, Redux, Jotai, Recoil, MobX, styled-components 등 표준 기술과 역할이 중복되는 라이브러리는 설치하거나 사용하지 않는다.

## 6. 코드 품질 통제

- TypeScript `strict` 모드를 강제한다.
- 명시적 `any`와 타입 검사 우회를 금지한다.
- ESLint 오류 0건과 경고 0건을 강제한다.
- `eslint-disable`, `@ts-ignore`, `@ts-nocheck` 사용을 금지한다.
- 미사용 변수와 import를 제거한다.
- React Hooks 규칙을 엄격하게 준수한다.
- ESLint 검사 대상에서 소스 파일을 임의로 제외하지 않는다.
- 오류를 해결하기 위해 검사 규칙을 완화하거나 비활성화하지 않는다.
- 하네스 및 품질 검증 설정을 사용자 승인 없이 변경하지 않는다.
- 코드 품질 문제는 코드에서 해결한다. 검사를 통과시키기 위해 설정을 수정하지 않는다.

## 7. Next.js 개발 규칙

- Server Component를 우선 사용한다. 필요한 경우에만 Client Component를 사용한다.
- 컴포넌트 지역 상태는 React 기본 기능으로 관리한다.
- 클라이언트 전역 상태는 Zustand로 관리한다.
- 모든 업무 데이터와 인증 요청은 FastAPI를 경유한다.
- Next.js 내부에 FastAPI의 비즈니스 로직을 중복 구현하지 않는다.

---

## 8. 작업 완료 전 하네스 검증 체크리스트

에이전트는 코드 변경을 마친 뒤 적용되는 검증을 모두 통과해야 작업 완료로 판단한다. 최종 답변에는 통과 범위와 검증하지 못한 항목 및 사유를 보고한다.

1. **경계 위반 검사**: `frontend/` 전체에서 `supabase` 직접 참조(패키지, URL, 키, 직접 `fetch`)가 `0건`인지 확인한다.
2. **백엔드 경유 확인**: `frontend/`의 모든 데이터 송수신이 `backend/` API를 호출하며, 요청에 `credentials: "include"` 및 백엔드 오류(`!response.ok`) 처리가 누락되지 않았는지 확인한다.
3. **백엔드 검증 확인**: `backend/` 엔드포인트가 Pydantic 모델로 입력을 받고, 필요한 인증/Origin 의존성(`require_frontend`, `current_user`)과 응답 가공을 거치는지 확인한다.
4. **의존성 검사**에서 `package.json`, `package-lock.json`, 소스의 import를 확인해 미승인 의존성 및 금지 라이브러리가 없는지 검증한다.
5. **린트·타입·빌드 검사**는 변경 범위에 따라 실행한다.
   - 프론트엔드 변경 시 `frontend/`에서 `npx --no eslint . --max-warnings 0`을 실행해 ESLint 오류와 경고가 각각 0건인지 확인한다.
   - 프론트엔드 변경 시 `frontend/`에서 `npx tsc --noEmit`과 `npm run build`를 실행해 타입 검사와 프로덕션 빌드가 통과하는지 확인한다.
   - 백엔드 변경 시 Python 문법/모듈 로드 및 관련 엔드포인트 동작을 확인한다.
6. **기존 기능 및 API 연동 회귀 검사**에서 변경과 관련된 기존 기능, FastAPI를 경유하는 데이터 흐름과 인증, 401/403/5xx 오류 처리를 확인한다.
7. **컨트롤러를 테스트할 때는** 로컬 FastAPI를 실행하고 Swagger UI(`/docs`)를 브라우저에서 열어 테스트한 엔드포인트를 사용자에게 보여준다. 사용자가 직접 확인할 수 있도록 테스트 서버를 실행 상태로 두고 최종 답변에 Swagger 링크를 제공한다. 브라우저를 직접 열 수 없는 환경에서는 그 사실과 접속 링크를 안내한다.
