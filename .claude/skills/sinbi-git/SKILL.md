---
name: sinbi-git
description: Sinbi 프로젝트의 Git 업데이트를 수행할 때 사용합니다.
disable-model-invocation: true
---

```powershell
git add .
git commit -m "$message"
git push origin main
```

## 필수 규칙 (MUST)
- MUST: 명령은 Sinbi 프로젝트의 저장소 루트에서 PowerShell로 실행한다.
- MUST: `git add .` 실행 후 `git diff --cached`로 이번 커밋에 포함될 변경 내용을 확인한다. 변경 사항이 없으면 커밋과 푸시를 건너뛴다.
- MUST: 에이전트는 실행할 때마다 확인한 변경 내용을 바탕으로 한국어 커밋 메시지를 한 줄로 자동 생성한다. 사용자에게 메시지 입력을 요청하거나 이전 실행의 메시지를 그대로 재사용하지 않는다.
- MUST: 커밋 메시지만 읽어도 무엇이 달라졌는지 알 수 있도록 변경 대상과 핵심 내용을 적는다. `업데이트`, `코드 수정`처럼 어떤 변경에도 붙일 수 있는 문구는 사용하지 않는다.
- MUST: `git commit`을 실행하기 직전에 생성한 문장을 PowerShell 변수 `$message`에 할당하고, `git commit -m "$message"`로 커밋한다.
- MUST: `git add` 또는 `git commit`이 실패하면 실행을 중단하고 원인을 알린다. 커밋에 성공한 경우에만 `git push origin main`을 실행한다.