"""backend 폴더에 새로 생긴 빈 .py 파일에 기본 클래스를 넣는다.

규칙: .claude/rules/naming-convention.md
VS Code가 폴더를 열 때 .vscode/tasks.json으로 자동 실행된다.
"""

import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
SKIP_DIRS = {"__pycache__", ".venv", "venv", "node_modules", "data"}
POLL_SECONDS = 1


def is_target(path: Path) -> bool:
    return (
        path.name != "__init__.py"
        and not path.name.endswith("_controller.py")
        and path.stem.isidentifier()
    )


def list_py_files() -> set[Path]:
    return {
        path
        for path in BACKEND_DIR.rglob("*.py")
        if not SKIP_DIRS.intersection(path.relative_to(BACKEND_DIR).parts)
    }


def to_pascal_case(stem: str) -> str:
    return "".join(part.capitalize() for part in stem.split("_") if part)


def write_stub(path: Path) -> None:
    class_name = to_pascal_case(path.stem)
    path.write_text(f"class {class_name}:\n    def __init__(self):\n        pass\n", encoding="utf-8")
    print(f"기본 클래스 추가: {path.relative_to(BACKEND_DIR)} -> {class_name}", flush=True)


def main() -> None:
    # 감시를 시작하기 전부터 있던 파일은 건드리지 않고, 새로 생긴 빈 파일만 채운다.
    known_files = list_py_files()
    print(f"감시 시작: {BACKEND_DIR}", flush=True)
    while True:
        time.sleep(POLL_SECONDS)
        current_files = list_py_files()
        for path in current_files - known_files:
            try:
                if is_target(path) and path.stat().st_size == 0:
                    write_stub(path)
            except OSError:
                continue
        known_files = current_files


if __name__ == "__main__":
    main()
