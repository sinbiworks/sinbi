---
name: sinbi-mvc
description: Sinbi 백엔드에 새 기능 모듈(controller·model·service)을 titanic 구조 그대로 만들고 main.py에 라우터를 등록한다. "새 API 모듈", "MVC 뼈대", "sinbi-mvc 기능이름" 요청에 사용한다.
argument-hint: <기능이름 snake_case> [상위 폴더, 기본 backend]
---

# Sinbi MVC 모듈 생성

`backend/titanic/`과 같은 구조로 FastAPI 기능 모듈을 만든다. 템플릿은 이 스킬 폴더의 `templates/`에 있다.

## 1. 이름 정하기

- 인자에서 기능 이름을 받는다. 없으면 사용자에게 묻고, 임의로 짓지 않는다.
- 이름에서 세 가지 형태를 만든다.

| 자리표시자 | 규칙 | 예: `passenger_list` |
|---|---|---|
| `{{snake_name}}` | 소문자 snake_case (파일·함수 이름) | `passenger_list` |
| `{{PascalName}}` | PascalCase (클래스 이름) | `PassengerList` |
| `{{url_name}}` | kebab-case (URL 경로) | `passenger-list` |

- 상위 폴더는 기본 `backend`다. 사용자가 `launcher`처럼 지정하면 `backend/launcher` 아래에 만든다.
- 만들 위치(`<상위>/{{snake_name}}/`)가 이미 있으면 덮어쓰지 말고 중단해서 사용자에게 알린다.

## 2. 파일 만들기

각 템플릿을 읽어 자리표시자를 바꾼 뒤 아래 경로에 쓴다.

| 템플릿 | 생성 경로 |
|---|---|
| `templates/controller/controller.py.tmpl` | `<상위>/{{snake_name}}/controller/{{snake_name}}_controller.py` |
| `templates/model/model.py.tmpl` | `<상위>/{{snake_name}}/model/{{snake_name}}_model.py` |
| `templates/service/service.py.tmpl` | `<상위>/{{snake_name}}/service/{{snake_name}}_service.py` |
| `templates/model/__init__.py` | `<상위>/{{snake_name}}/model/__init__.py` |
| `templates/service/__init__.py` | `<상위>/{{snake_name}}/service/__init__.py` |

- `__init__.py`도 템플릿 폴더의 파일을 복사해서 만든다. 직접 새로 쓰지 않는다. 다른 템플릿과 똑같이 자리표시자를 바꿔서 쓴다.
- 템플릿 파일이 하나라도 없으면 빈 파일을 만들지 말고 중단해서 사용자에게 알린다.
- 템플릿의 예시 필드(`title`, `item_count`, `name`)와 엔드포인트는 사용자가 원하는 기능에 맞게 바꾼다. 요청이 없으면 템플릿 그대로 둔다.

## 3. main.py에 라우터 등록

`backend/main.py`의 import 블록 두 곳에 모두 추가한다. 하나만 넣으면 로컬 실행이나 Vercel 중 한쪽에서 깨진다.

```python
if __package__:
    from .<상위 패키지 경로>.{{snake_name}}.controller.{{snake_name}}_controller import router as {{snake_name}}_router
else:
    from <상위 패키지 경로>.{{snake_name}}.controller.{{snake_name}}_controller import router as {{snake_name}}_router
```

그리고 기존 `router.include_router(...)` 줄들 아래에 `router.include_router({{snake_name}}_router)`를 추가한다. `/api` 접두사는 `main.py`가 이미 붙이므로 따로 처리하지 않는다.

## 4. 프론트엔드 계약 (프론트에서 쓸 때만)

프론트엔드가 이 API를 호출한다면 `frontend/lib/api-contract.ts`에 함께 추가한다.
- 응답 타입 (`{{PascalName}}Summary` 등, 필드명은 백엔드와 같은 snake_case)
- `ApiRequests` / `ApiResponses`의 경로 항목 (`"/{{url_name}}"`)
- `responseValidators`의 검증 함수

## 규칙

- Controller는 요청 수신, Pydantic 검증, Service 호출, 응답 반환만 한다. 데이터 가공은 Service에서 한다.
- API 키와 필드명은 영어 snake_case를 쓴다. 한글은 메시지에만 쓴다.
- 실패는 `HTTPException`(4xx/5xx)으로 올린다. 실패를 성공 응답으로 감추지 않는다.
- Supabase 접근은 백엔드 Service 안에서만 한다.
- 응답 모델 없는 엔드포인트(`return None`)는 만들지 않는다.

## 5. 검증

1. 프로젝트 루트에서 `python -c "import sys; sys.path.insert(0, 'backend'); import main"`으로 import 오류가 없는지 확인한다.
2. 8080에서 백엔드가 실행 중이면 `GET /api/{{url_name}}`과 `POST /api/{{url_name}}`을 호출해 응답과 422 검증 실패를 확인한다. 서버를 임의로 끄거나 새로 띄우지 않는다.
3. 4단계를 했다면 `frontend`에서 `npx tsc --noEmit`과 `npx eslint . --max-warnings 0`을 실행한다.
4. 만든 파일 목록, main.py 변경, 실행하지 못한 검증을 사용자에게 보고한다.
