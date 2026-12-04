# AGENTS.md

이 저장소에서 작업하는 모든 AI 에이전트는 아래 **카파시 4대 코딩 규칙**과 **데이터 흐름 아키텍처 불변식(하네스)**을 반드시 준수한다.

---

## 1. 아키텍처 불변식: `Frontend ↔ Backend ↔ Supabase`

프론트엔드에서 입력되는 모든 데이터와 사용자에게 출력되는 모든 데이터는 **예외 없이 `backend/`(FastAPI)를 중계 경계로 통과**해야 한다.

```text
[Frontend (React/Vite)] ──(HTTP + HttpOnly Cookie)──▶ [Backend (FastAPI)] ──(httpx / Server Env)──▶ [Supabase]
[Frontend (React/Vite)] ◀──(검증·가공된 JSON 응답)──── [Backend (FastAPI)] ◀──(Supabase 응답)──────── [Supabase]
```

### 필수 규칙
1. **모든 입력은 백엔드를 경유**: 로그인, 회원가입, 조회, 생성, 수정, 삭제, 채팅 질의 등 `frontend/`에서 발생한 모든 입력 데이터는 반드시 `backend/` 엔드포인트로 전송한 뒤 백엔드에서 Supabase로 전달한다.
2. **모든 출력은 백엔드를 경유**: Supabase에서 조회·응답된 데이터는 반드시 `backend/`가 상태 코드, 인증 여부, 응답 필드를 검증·가공한 뒤 `frontend/`로 반환한다.
3. **서버 측 검증 및 세션 유지**: 인증·인가(`current_user`, `require_frontend`)와 입력 스키마 검증(Pydantic)은 `backend/`에서 강제하며, 프론트엔드는 `credentials: "include"`로 HttpOnly 쿠키 세션을 전달한다.

### 절대 금지 사항 (Hard Guardrails)
- `frontend/`에 `@supabase/supabase-js` 등 Supabase 클라이언트 SDK를 설치하거나 임포트하지 않는다.
- `frontend/`에서 `*.supabase.co` 또는 Supabase Auth/REST/Storage/Realtime API를 직접 `fetch` 호출하지 않는다.
- `frontend/` 코드 및 환경 변수(`VITE_SUPABASE_*` 등)에 Supabase URL이나 키를 노출하지 않는다.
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
- 기존 프로젝트의 스타일(React + TypeScript + Tailwind/shadcn, FastAPI + Pydantic)을 그대로 따른다.

### Rule 4. Goal-Driven Execution (목표 기반 검증 루프)
- 작업을 시작할 때 **검증 가능한 완료 조건**을 먼저 정하고, 구현 후 모든 조건이 통과할 때까지 확인한다.
- 단순히 코드 작성이나 컴파일에서 멈추지 말고, 실제 데이터 흐름(`Frontend → Backend → Supabase → Backend → Frontend`)과 오류 처리(401/403/5xx)가 기대대로 동작하는지 검증한다.

---

## 3. 작업 완료 전 하네스 검증 체크리스트

에이전트는 코드 변경을 마친 뒤 아래 항목을 모두 확인하고, 통과 사실과 범위를 정확히 보고해야 한다.

1. **경계 위반 검사**: `frontend/` 전체에서 `supabase` 직접 참조(패키지, URL, 키, 직접 `fetch`)가 `0건`인지 확인한다.
2. **백엔드 경유 확인**: `frontend/`의 모든 데이터 송수신이 `backend/` API를 호출하며, 요청에 `credentials: "include"` 및 백엔드 오류(`!response.ok`) 처리가 누락되지 않았는지 확인한다.
3. **백엔드 검증 확인**: `backend/` 엔드포인트가 Pydantic 모델로 입력을 받고, 필요한 인증/Origin 의존성(`require_frontend`, `current_user`)과 응답 가공을 거치는지 확인한다.
4. **빌드 및 타입 검사**:
   - 프론트엔드 변경 시 `frontend/`에서 `npx tsc --noEmit && npm run build`가 오류 없이 통과하는지 실행해 확인한다.
   - 백엔드 변경 시 Python 문법/모듈 로드 및 관련 엔드포인트 동작을 확인한다.
