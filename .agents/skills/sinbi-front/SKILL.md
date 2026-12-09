---
name : sinbi-front
description: Sinbi 프로젝트의 프론트엔드를 5173 포트에서 실행하거나 메인 페이지를 열 때 사용합니다.
disable-model-invocation: true
---

```powershell
cd "C:\Users\kgs39\Documents\U+ project\sinbi\frontend"
npm ci
npm run dev
```

## 필수 규칙 (MUST)

- MUST: Windows PowerShell에서 `C:\Users\kgs39\Documents\U+ project\sinbi\frontend`로 이동한다. 폴더 이동에 실패하면 즉시 중단한다.
- MUST: 프론트엔드 실행과 메인 페이지 열기에는 `http://localhost:5173/`을 사용한다.
- MUST: 실행 전에 5173 포트의 사용 여부를 확인한다. Sinbi 프론트엔드가 이미 실행 중이면 `npm ci`와 `npm run dev`를 생략하고 기존 서버를 사용한다. 다른 프로그램이 사용 중이거나 Sinbi 서버인지 확인할 수 없으면 중단하고 사용자에게 알린다.
- MUST: 서버를 새로 시작할 때는 프론트엔드 폴더에서 `npm ci`를 먼저 실행한다. 설치에 실패하면 개발 서버를 시작하지 않고 오류를 알린다.
- MUST: `package.json`의 `dev` 스크립트가 Vite를 실행한다면 `npm run dev -- --port 5173 --strictPort`를 사용한다. 5173 포트를 사용할 수 없을 때 다른 포트로 자동 전환하지 않도록 한다.
- MUST: `http://localhost:5173/`이 정상 응답하는지 확인한 뒤 실행 완료를 알린다. 사용자가 메인 페이지 열기를 요청했다면 PowerShell에서 `Start-Process 'http://localhost:5173/'`를 실행해 기본 브라우저로 연다.