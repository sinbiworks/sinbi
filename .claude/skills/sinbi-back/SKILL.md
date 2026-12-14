---
name: sinbi-back
description: Sinbi 프로젝트의 백엔드 서버를 실행합니다.
disable-model-invocation: true
---

# Sinbi 백엔드 실행

프로젝트 루트에서 아래 명령을 실행합니다. 의존성이 이미 설치되어 있으면 설치 명령은 생략합니다.

```powershell
cd "C:\Users\kgs39\Documents\U+ project\sinbi"
python -m pip install -r backend/requirements.txt
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8080 --reload
```
8080에서 Sinbi 백엔드가 이미 실행 중이면 해당 서버를 사용합니다. Swagger는 http://127.0.0.1:8080/docs 에서 엽니다.

## 필수 규칙 (MUST)

- MUST: Windows PowerShell에서 `Set-Location -LiteralPath 'C:\Users\kgs39\Documents\U+ project\sinbi' -ErrorAction Stop`으로 프로젝트 루트에 이동한 뒤 작업한다.
- MUST: 의존성을 설치하거나 서버를 시작하기 전에 8080 포트를 확인한다. 해당 포트에서 Sinbi 백엔드가 이미 실행 중이면 설치와 실행을 생략하고 기존 서버를 사용한다.
- MUST: 8080 포트를 다른 프로그램이 사용 중이거나 실행 중인 서버가 Sinbi 백엔드인지 확인할 수 없으면 중단하고 사용자에게 알린다. 기존 프로세스를 임의로 종료하거나 다른 포트로 전환하지 않는다.
- MUST: 서버를 새로 시작할 때는 프로젝트에서 사용하는 Python 환경을 사용한다. 해당 환경에 필요한 의존성이 이미 설치되어 있으면 설치를 생략한다. 설치가 필요하면 `python -m pip install -r backend/requirements.txt`를 실행하고, 실패하면 서버 실행을 중단한다.
- MUST: 프로젝트 루트에서 `python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8080 --reload`로 백엔드를 실행한다. 새로 시작한 서버는 작업이 끝난 뒤에도 계속 실행되도록 한다.