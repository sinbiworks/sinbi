# 파일·클래스 이름 규칙

백엔드에 새 Python 파일을 만들 때 적용한다.

## 1. 파일 생성 시 기본 클래스

- `*_controller.py`와 `__init__.py`를 제외한 모든 새 파일은 생성과 동시에 아래 기본 클래스를 넣는다.
- 클래스명은 스네이크 케이스 파일명을 파스칼 케이스로 바꾼 이름이다.
- `__init__`은 `pass`만 둔다.

```python
# allocation_builder.py
class AllocationBuilder:
    def __init__(self):
        pass
```

| 파일명 | 클래스명 |
|---|---|
| `allocation_builder.py` | `AllocationBuilder` |
| `integer_programming_strategy.py` | `IntegerProgrammingStrategy` |
| `seoul_model.py` | `SeoulModel` |

## 2. 자동 실행

- VS Code에서 폴더를 열면 `.vscode/tasks.json`이 `.vscode/class_stub_watcher.py`를 실행한다.
- 이 스크립트는 `backend/` 아래에 새로 생긴 빈 `.py` 파일에 1초 안에 기본 클래스를 넣는다. 감시 시작 전부터 있던 파일과 `data`, `__pycache__` 폴더는 건드리지 않는다.
- Claude가 파일을 만들 때도 같은 기본 클래스를 넣는다.
- 이 규칙에 따른 기본 클래스 작업은 사용자에게 묻지 않고 바로 실행한다. 예: 비어 있는 기존 파일에 기본 클래스를 넣을지, 새로 만든 파일에 기본 클래스를 넣을지. 실행한 뒤 어떤 파일에 어떤 클래스를 넣었는지 보고한다.

## 3. 추가 코딩은 승인 후에만

- 기본 클래스 외의 메서드, 속성, import, 로직은 사용자가 승인한 경우에만 작성한다.
