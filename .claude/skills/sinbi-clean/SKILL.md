---
name: sinbi-clean
description: backend 기능 폴더를 sinbi 클린 구조(사용자가 DDD + 클린 아키텍처 + 헥사고날을 혼합해 만든 고유 패턴)로 맞춘다. 대상 폴더가 없으면 폴더를 만들고 그 아래에 구조·__init__.py·기본 클래스 파일을 생성하고, 대상 폴더가 있으면 세 패턴의 원칙(의존 방향, 포트·어댑터, 도메인 모델)에 따라 파일의 책임을 보고 재배치 계획을 세워 사용자에게 확인받아 리팩토링한 뒤 변경점과 실패 요소를 보고한다. 대상 없이 backend 전체의 구조 상태와 import 의존 위반을 점검할 수도 있다. "/sinbi-clean seoul", "/sinbi-clean backend/spokes/abc", "/sinbi-clean --audit", "클린 구조 스캐폴딩·리팩토링", "프랙탈 구조 전체 점검" 요청에 사용한다.
argument-hint: <기능 폴더 이름 또는 경로, 예 seoul, backend/spokes/abc, 또는 --audit>
---

# Sinbi Clean 스캐폴딩·리팩토링

기능 폴더를 **sinbi 클린 구조**로 만들거나, 이미 있는 기능 폴더를 이 구조로 리팩토링한다.

## 0. sinbi 클린 구조의 정의

sinbi 클린 구조는 사용자가 **DDD + 클린 아키텍처 + 헥사고날 아키텍처**를 혼합해 직접 설계한 고유 폴더 패턴이다. 어느 한 패턴의 표준 구조가 아니므로, 각 패턴의 교과서 구조를 그대로 가져와 폴더를 더하거나 빼지 않는다. 폴더 구성의 기준은 이 문서의 "만드는 구조"이고, `backend/spokes/workspace/titanic/`은 이 구조를 적용한 참고 예시일 뿐이다(예시에도 구조와 어긋난 파일이 있을 수 있다).

세 패턴은 각각 다음을 맡는다.

| 패턴 | 이 구조에서 맡는 것 | 해당 폴더 |
|---|---|---|
| 헥사고날 (포트·어댑터) | 바깥 세계와의 경계. 들어오는 쪽(HTTP·에이전트)과 나가는 쪽(Supabase·파일·외부 API)을 어댑터로 분리하고, 안쪽은 포트(인터페이스)로만 연결한다. | `adapter/inbound/`, `adapter/outbound/`, `use_cases/ports/` |
| 클린 아키텍처 | 레이어와 의존 방향. `adapter → use_cases → domain` 순으로 안쪽만 바라본다. 유스케이스는 인터랙터가 실행하고, 경계를 넘는 데이터는 DTO로, 출력 변환은 프레젠터·뷰모델로 한다. | `use_cases/interactors/`, `use_cases/dtos/`, `adapter/inbound/api/v1/presenter/`, `view_model/` |
| DDD | 도메인 모델. 업무 규칙을 엔티티·값 객체·도메인 정책으로 표현하고, 프레임워크와 저장소를 모른다. | `domain/entities/`, `domain/vos/`, `domain/strategies/`, `domain/constants/` |

### 레이어별 책임과 의존 규칙

| 레이어 | 담는 것 | import해도 되는 것 | import하면 안 되는 것 |
|---|---|---|---|
| `domain/` | 엔티티(식별자가 있는 업무 대상), 값 객체(불변·값으로 비교), 도메인 정책·알고리즘(`strategies`), 도메인 상수 | 같은 `domain/`, 표준 라이브러리, 계산용 라이브러리(pandas·sklearn 등) | `use_cases/`, `adapter/`, FastAPI, Pydantic, Supabase·외부 API 클라이언트(supabase·httpx·requests·resend) |
| `use_cases/` | 인터랙터(업무 흐름 조립), 포트(입력 포트·출력 포트·저장소 포트 인터페이스), DTO(레이어 경계 데이터) | `domain/`, 같은 `use_cases/` | `adapter/`, FastAPI, Supabase·외부 API 클라이언트(supabase·httpx·requests·resend) |
| `adapter/inbound/` | FastAPI 라우터, 요청·응답 스키마, 프레젠터, 뷰모델, 에이전트 진입점 | `use_cases/`(포트·DTO·인터랙터), 같은 어댑터 | `adapter/outbound/` 구현을 직접 호출하는 것(조립 지점 제외) |
| `adapter/outbound/` | 저장소 포트를 구현하는 Supabase·파일·외부 API 저장소, ORM 모델, 저장 형식 ↔ 도메인 매퍼 | `use_cases/ports/`, `domain/` | `adapter/inbound/` |

- 저장소 인터페이스는 `use_cases/ports/*_repository_port.py`에 두고, 구현은 `adapter/outbound/repositories/`에 둔다(의존 역전).
- 이 의존 규칙은 `scripts/scaffold.py`가 import를 읽어 검사한다(`--plan`과 `--audit`의 `VIOLATION`). 규칙을 바꾸면 스크립트의 `LAYER_RULES`도 같이 바꾼다.
- 프로젝트 규칙의 "Service 계층 매핑 원칙"은 이 구조에서 인터랙터(업무 가공)와 매퍼·프레젠터(필드 변환)가 나눠 맡는다. "Router 역할 제한"은 `adapter/inbound/api/v1/router/`에 그대로 적용한다.

## 1. 대상 확인과 모드 판정

1. 인자에서 대상을 받는다. 없으면 사용자에게 묻고 임의로 정하지 않는다.
2. 대상은 `backend/` 기준 경로다. `abc`는 `backend/abc`, `spokes/abc`는 `backend/spokes/abc`다. 사용자가 앞에 `/`를 붙여도 되지만, 명령에 넣을 때는 앞의 `/`를 빼고 넣는다(Git Bash가 `/`로 시작하는 인자를 설치 경로로 바꾼다). `backend/`는 붙어 있어도 된다.
   - `backend/<대상>`이 없고 대상이 이름 하나인데 `backend/` 안에 그 이름의 폴더가 딱 하나 있으면 그 폴더를 쓴다. 예: `seoul` → `backend/spokes/workspace/seoul`. 출력의 `Target:`을 사용자에게 보여 준다.
   - 그 밖에는 `backend/<대상>`을 새로 만든다. 없는 상위 폴더도 함께 만들고 `__init__.py`를 넣는다.
3. 프로젝트 루트에서 쓰기 없이 점검한다.

```bash
python .claude/skills/sinbi-clean/scripts/scaffold.py --target <대상> --plan
```

| 출력 | 뜻 |
|---|---|
| `MODE: create` | 대상 폴더가 없다. 2단계(생성)로 폴더를 만들고 구조를 생성한다. |
| `MODE: refactor` | 대상 폴더가 있다. 3단계(리팩토링)를 한다. |
| `RENAME a -> b` | 단수·오타 이름이라 구조의 폴더로 이름만 바꾸면 되는 폴더 |
| `EXTRA path` | sinbi 클린 구조에 없는 폴더. 안의 파일을 옮기거나 지울지 정해야 한다. |
| `DELETE path` | sinbi 클린 구조에 없고 `__init__.py`·`__pycache__`만 남은 폴더. 지울 대상이다. |
| `CREATE path` | 생성 단계에서 새로 만들 폴더·파일 |
| `VIOLATION file:line (layer -> import)` | 0단계 의존 규칙을 어기는 import. 상대 import도 실제 경로로 풀어서 검사한다. `--plan`은 대상 폴더가 있을 때만 검사한다. |

대상 없이 `backend/` 전체를 점검하려면 4단계(`--audit`)를 쓴다.

## 2. 생성 (`MODE: create`) — 기존 기능

대상 폴더를 만들고 그 아래에 구조 전체를 생성한다. 묻지 않고 바로 실행한다. 3-2의 5번에서도 같은 명령을 쓴다.

```bash
python .claude/skills/sinbi-clean/scripts/scaffold.py --target <대상>
```

출력의 `CREATED`·`SKIPPED` 목록과 `ERROR`를 그대로 보고한다. 실패하면 성공으로 보고하지 않는다.

## 3. 리팩토링 (`MODE: refactor`)

### 3-1. 계획을 세우고 먼저 묻는다

파일은 하나도 바꾸지 않은 상태에서 계획을 만든다. 원칙은 세 가지다: **구조에 맞는 것은 그대로 두고, 없는 것은 만들고, 이름이 다른 것은 구조에 맞게 바꾸고, 필요 없는 것은 지운다.** 바꿀 것이 없으면 `CREATE` 목록만 계획으로 보여 주고 묻는다.

- **폴더 이름 변경:** `RENAME`은 그대로 계획에 넣는다. `(target exists: merge needed)`가 붙으면 두 폴더의 파일을 합쳐야 하므로 겹치는 파일명을 따로 표시한다.
- **파일 이동:** `EXTRA` 폴더뿐 아니라 구조 폴더 안의 파일도 모두 읽고, **폴더명·파일명이 아니라 코드가 실제로 하는 일과 import하는 것**을 보고 0단계의 세 패턴 원칙에 따라 위치를 정한다. 아래 "재배치 판단 순서"와 표를 쓴다. 확신이 없는 파일은 "제자리 유지"로 두고 질문한다.
- **책임 분리 제안:** 한 파일에 여러 레이어의 책임이 섞여 있으면(예: 서비스 안에서 Supabase를 직접 호출하면서 업무 규칙도 계산, 라우터 안에 업무 로직) 어느 부분을 어디로 나눌지 "분리 제안"으로 따로 묻는다. 승인받으면 기존 코드를 해당 파일로 옮겨 나누되 동작은 바꾸지 않는다. 승인 전에는 파일 전체를 주된 책임의 위치로만 옮긴다.
- **의존 방향 위반:** `--plan`의 `VIOLATION` 줄을 모두 계획에 적는다. 파일을 통째로 옮기면 그 안의 import도 따라가므로, 옮긴 뒤에 위반이 생길 파일(예: `HTTPException`이나 스키마를 import하는 서비스를 `use_cases/`로 옮기는 경우)도 미리 적는다. 고치는 방법(포트 추가, 매퍼로 이동 등)은 제안만 하고 승인받은 것만 한다.
- **파일 이름 변경:** 구조 폴더 안의 파일명이 sinbi 클린 구조의 파일명 규칙(`<기능명>_<역할>.py`, 예 `seoul_router.py`, `seoul_input_dto.py`)과 다르면 새 이름을 제안한다. 옮기는 파일도 새 위치의 역할에 맞게 이름을 제안한다(예 `use_cases/service/cctv_service.py` → `use_cases/interactors/cctv_interactor.py`). 파일 이름을 바꾸면 클래스명도 파일명의 파스칼 케이스로 맞추고, 그 클래스를 쓰는 코드를 함께 고친다.
- **삭제:** 다음만 삭제 대상으로 계획에 넣는다. 로직이 있는 파일은 삭제하지 말고 옮긴다.
  - `DELETE` 폴더, 그리고 이동 후 `__init__.py`·`__pycache__`만 남게 될 옛 폴더
  - 어디서도 import되지 않는 빈 파일이나 기본 클래스만 있는 파일 중, 이동·이름 변경으로 같은 역할의 파일과 겹치게 된 것
  - 그 밖에 필요 없어 보이는 파일은 근거(어디서도 import되지 않음 등)를 적어 "삭제 제안"으로 따로 묻는다.

**재배치 판단 순서** (위에서부터 처음 맞는 것으로 정한다)

1. FastAPI(`APIRouter`, `Depends`, `HTTPException`)나 HTTP 요청·응답을 다루는가? → 헥사고날 inbound 어댑터 (`adapter/inbound/...`)
2. Supabase·파일·외부 API에 실제로 읽고 쓰는가? → 헥사고날 outbound 어댑터 (`adapter/outbound/repositories/`), 그 인터페이스는 `use_cases/ports/`
3. 저장 형식(행·dict·ORM)과 도메인 객체 사이를 변환하는가? → `adapter/outbound/mappers/` (ORM 모델 자체는 `orm/`)
4. 유스케이스 결과를 화면·API 응답 형태로 바꾸는가? → `adapter/inbound/api/v1/presenter/`·`view_model/`
5. 저장소·도메인 객체를 불러 업무 흐름을 순서대로 조립하는가? → 클린 아키텍처 인터랙터 (`use_cases/interactors/`), 경계 데이터는 `use_cases/dtos/`
6. 바깥 의존 없이 업무 규칙·계산만 하는가? → DDD 도메인 (`domain/`)
   - 식별자로 구분되는 업무 대상 → `entities/`
   - 값으로만 의미가 있고 불변인 것(나이·성별·금액 등) → `vos/`
   - 같은 인터페이스로 교체 가능한 정책·알고리즘 → `strategies/`
   - 도메인 상수·코드표 → `constants/`

| 기존 역할 (흔한 이름) | 옮길 위치 | 근거 패턴 |
|---|---|---|
| FastAPI 라우터(`APIRouter`, `*_controller.py`) | `adapter/inbound/api/v1/router/` | 헥사고날 inbound |
| 요청·응답 Pydantic 모델 | `adapter/inbound/api/v1/schema/` | 헥사고날 inbound |
| 업무 흐름 서비스(`*_service.py`) | `use_cases/interactors/` (Supabase 호출부는 분리 제안) | 클린 아키텍처 |
| 서비스·저장소의 추상 인터페이스 | `use_cases/ports/` | 헥사고날 포트 |
| 도메인 모델·계산 객체(`model`, `builder`, `handler`) | `domain/entities/` 또는 `domain/` 하위 | DDD |
| 값 하나를 감싸는 검증·변환 객체 | `domain/vos/` | DDD |
| 알고리즘 교체 대상 | `domain/strategies/` | DDD |
| Supabase·파일 등 외부 저장소 접근 | `adapter/outbound/repositories/` | 헥사고날 outbound |
| 저장소 ↔ 도메인 변환 | `adapter/outbound/mappers/` | 헥사고날 outbound |
| 싱글턴 클라이언트·외부 API 래퍼(`*_singleton.py`, `gmap_*`) | `adapter/outbound/` 하위 (저장소가 아니면 위치를 질문) | 헥사고날 outbound |

- 옮기거나 이름을 바꾸는 파일을 import하는 코드(`backend/main.py` 포함)를 `Grep`으로 찾아 계획에 "수정할 import"로 적는다.
- 계획을 "이름 변경 / 이동(옛 경로 → 새 경로, 근거 패턴) / 분리 제안 / 의존 방향 위반 / 삭제 / 생성 / 수정할 import"로 나눈 표로 보여 주고 `AskUserQuestion`으로 진행 여부를 묻는다. 승인받기 전에는 아무것도 바꾸지 않는다. 사용자가 일부만 승인하면 그 범위만 한다.

### 3-2. 실행

1. 리팩토링 전 기준을 기록한다: 프로젝트 루트에서 `python -c "import backend.main"` 결과. 이미 실패하면 그 오류를 "리팩토링 전부터 있던 실패"로 적어 둔다.
2. 승인된 폴더 이름 변경, 파일 이동·이름 변경을 `mv`로 한다. 새 경로에 같은 이름의 파일이 있으면 덮어쓰지 말고 그 항목을 실패로 남긴다.
3. 옮기거나 이름을 바꾼 파일의 상대 import, 그 파일을 import하던 코드, 바뀐 클래스명을 쓰는 코드를 고친다. 그 외의 코드는 바꾸지 않는다.
4. 승인된 삭제를 한다. 지우기 직전에 다시 확인해서 계획 때와 내용이 달라졌거나(파일이 생김, 내용이 바뀜) 아직 import되는 파일은 지우지 않고 실패로 남긴다.
5. 2단계의 생성 명령을 실행해 빠진 폴더·`__init__.py`·기본 클래스 파일을 채운다.

### 3-3. 검증

- `python -c "import backend.main"`이 성공하는지 확인한다.
- `--plan`을 다시 실행해 남은 `RENAME`·`EXTRA`·`DELETE`를 확인한다.
- 같은 `--plan` 출력에서 `VIOLATION`을 확인한다. 남은 위반은 "의존 방향 위반"으로 보고한다.
- 백엔드가 실행 중이면 옮긴 라우터의 엔드포인트를 한 번 호출한다. 서버를 임의로 끄거나 새로 띄우지 않는다.

### 3-4. 보고

아래 순서로 보고한다. 검증하지 못한 항목은 사유와 함께 적는다.

1. **변경점**: 이름 바꾼 폴더·파일·클래스, 옮긴 파일(옛 경로 → 새 경로), 고친 import, 삭제한 파일·폴더, 새로 만든 파일
2. **실패한 요소**: 실패한 이동·이름 변경·삭제, 고치지 못한 import, 검증 실패와 오류 메시지. 리팩토링 전부터 있던 실패는 따로 표시한다.
3. **남은 항목**: 제자리에 둔 `EXTRA` 폴더와 그 이유, 승인되지 않은 분리 제안, 남은 의존 방향 위반, 사용자가 정해야 할 것

`VIOLATION`이 하나라도 남으면 리팩토링을 "완료"가 아니라 "미완료(의존 방향 위반 N건)"로 보고한다. 폴더 구조만 맞았다고 완료로 보고하지 않는다.

## 4. 전체 점검 (`--audit`)

대상 없이 `backend/` 아래 기능 폴더 전체의 상태를 본다. 파일은 쓰지 않으므로 묻지 않고 바로 실행한다.

```bash
python .claude/skills/sinbi-clean/scripts/scaffold.py --audit
```

`backend/spokes`, `backend/shared`, `backend/hub`, `backend/infra`를 훑어, 바로 아래에 `adapter`·`domain`·`use_cases`나 옛 구조 폴더(`controller`·`model`·`service`·`repository`)가 있는 폴더를 기능 폴더로 본다.

| 출력 | 뜻 |
|---|---|
| `FEATURE path clean` | sinbi 클린 구조이고 기본 클래스 외의 코드가 있다. 뒤에 `missing`·`rename`·`extra`·`violations` 개수가 붙는다. |
| `FEATURE path stub` | sinbi 클린 구조지만 모든 파일이 기본 클래스(또는 빈 `*_controller.py`)뿐이다. |
| `FEATURE path mixed` | 클린 구조와 옛 구조 폴더가 함께 있다. `legacy=`에 옛 폴더가 나온다. |
| `FEATURE path legacy` | 옛 구조(`controller`·`model`·`service`·`repository`)만 있다. 3단계 리팩토링 대상이다. |
| `  VIOLATION ...` | 바로 위 기능 폴더의 의존 규칙 위반 |
| `EMPTY path` | 기능 폴더도 코드도 없이 `__init__.py`만 있는 폴더 |
| `OUTSIDE file` | `backend/` 바로 아래에서 기능 폴더 밖에 있는 코드 파일(`main.py`·`__init__.py` 제외) |

- 결과를 위 표의 분류대로 보고하고, 고칠 순서(위반이 있는 `clean` → `mixed` → `legacy` → `EMPTY`·`OUTSIDE`)를 제안한다.
- 점검 결과만으로 파일을 옮기거나 지우지 않는다. 고칠 폴더마다 3단계(계획 → 승인 → 실행)를 따른다.

## 만드는 구조 (`abc` 기준)

```text
abc/
├── adapter/                  [헥사고날] 어댑터: 바깥 세계와의 경계
│   ├── inbound/              들어오는 쪽(주도 어댑터)
│   │   ├── agent/            abc_agent_controller.py, abc_agent_keywords.py, abc_agent_presenter.py
│   │   └── api/v1/
│   │       ├── presenter/    abc_presenter.py        [클린] 출력 DTO → 응답 변환
│   │       ├── router/       abc_router.py           FastAPI 라우터(요청 수신·검증·인터랙터 호출)
│   │       ├── schema/       abc_schema.py           요청·응답 Pydantic 모델(API 계약)
│   │       └── view_model/   abc_view_model.py       [클린] 화면·응답용 모델
│   └── outbound/             나가는 쪽(피주도 어댑터)
│       ├── mappers/          abc_mapper.py           저장 형식 ↔ 도메인 변환
│       ├── orm/              abc_orm.py              저장소 행 모델
│       └── repositories/     supabase_abc_repository.py  저장소 포트 구현
├── domain/                   [DDD] 도메인 모델: 프레임워크·저장소를 모른다
│   ├── constants/            도메인 상수
│   ├── entities/             abc_entity.py           엔티티
│   ├── strategies/           교체 가능한 도메인 정책·알고리즘
│   └── vos/                  값 객체
└── use_cases/                [클린] 애플리케이션 레이어
    ├── dtos/                 abc_input_dto.py, abc_output_dto.py      경계 데이터
    ├── interactors/          abc_interactor.py                        유스케이스 실행
    └── ports/                abc_input_port.py, abc_output_port.py, abc_repository_port.py  [헥사고날] 포트
```

- 대상 폴더를 포함한 모든 폴더에 빈 `__init__.py`를 만든다.
- 파일에는 파일명을 파스칼 케이스로 바꾼 기본 클래스를 넣는다. 예: `abc_input_dto.py` → `class AbcInputDto:`와 `pass`만 있는 `__init__`.
- `.claude/rules/naming-convention.md`에 따라 `*_controller.py`는 빈 파일로 둔다.
- 생성 단계는 이미 있는 파일을 절대 수정하지 않고 `SKIPPED`로 보고한다.
- `data/`와 `tests/`는 기본 구조에 넣지 않는다. 생성 단계와 리팩토링 단계 모두 필요할 때만 대상 폴더 바로 아래에 만든다.
  - `data/`: 기능이 쓰는 데이터셋(CSV·XLSX·JSON 등) 파일이 있을 때만 만든다. 데이터셋이 없으면 만들지 않는다.
  - `tests/`: 실제로 작성할 테스트 코드가 있을 때만 만든다. 테스트할 것이 없으면 만들지 않는다.
  - 빈 `data/`·`tests/` 폴더나 `__init__.py`만 있는 자리 표시용 폴더는 만들지 않는다.
- 이미 있는 `data/`·`tests/`는 구조 점검에서 제외하고, 옮기거나 지우지 않고 그대로 둔다.

## 규칙

- 기본 클래스 외의 메서드·import·로직은 사용자가 승인한 경우에만 작성한다. 리팩토링에서 import 경로와 바뀐 클래스명을 고치는 것은 승인된 계획의 일부다.
- `backend/` 밖은 만들거나 바꾸거나 지우지 않는다. 다만 옮긴 파일을 쓰는 import는 `backend/` 안에서만 고친다.
- API 경로와 요청·응답 필드명은 바꾸지 않는다. 프론트엔드 계약이 깨지면 안 된다.
- `main.py` 라우터 등록은 새로 추가하지 않는다. 옮긴 라우터의 import 경로만 고친다.
- 리팩토링 중 실패한 단계를 성공으로 보고하지 않는다.
