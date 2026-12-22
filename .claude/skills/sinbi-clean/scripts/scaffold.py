"""Scaffold the sinbi clean layout (the user's own mix of DDD + clean + hexagonal) into a feature folder.

The target is read relative to backend/; a missing target folder is created with any
missing parents. Creates missing folders,
an __init__.py in every folder, and default class files. Existing files are never modified.
With --plan nothing is written: it reports the mode (create for a missing folder, refactor
for an existing one), folder renames, folders outside the layout and what would be created.
"""

from __future__ import annotations

import argparse
import ast
import sys
from pathlib import Path

# Package folders created under the target, relative to it (sinbi clean layout).
LAYOUT: tuple[str, ...] = (
    "adapter/inbound/agent",
    "adapter/inbound/api/v1/presenter",
    "adapter/inbound/api/v1/router",
    "adapter/inbound/api/v1/schema",
    "adapter/inbound/api/v1/view_model",
    "adapter/outbound/mappers",
    "adapter/outbound/orm",
    "adapter/outbound/repositories",
    "domain/constants",
    "domain/entities",
    "domain/strategies",
    "domain/vos",
    "use_cases/dtos",
    "use_cases/interactors",
    "use_cases/ports",
)

# Feature files, relative to the target. {name} is the target folder name (sinbi clean layout).
FILES: tuple[str, ...] = (
    "adapter/inbound/agent/{name}_agent_controller.py",
    "adapter/inbound/agent/{name}_agent_keywords.py",
    "adapter/inbound/agent/{name}_agent_presenter.py",
    "adapter/inbound/api/v1/presenter/{name}_presenter.py",
    "adapter/inbound/api/v1/router/{name}_router.py",
    "adapter/inbound/api/v1/schema/{name}_schema.py",
    "adapter/inbound/api/v1/view_model/{name}_view_model.py",
    "adapter/outbound/mappers/{name}_mapper.py",
    "adapter/outbound/orm/{name}_orm.py",
    "adapter/outbound/repositories/supabase_{name}_repository.py",
    "domain/entities/{name}_entity.py",
    "use_cases/dtos/{name}_input_dto.py",
    "use_cases/dtos/{name}_output_dto.py",
    "use_cases/interactors/{name}_interactor.py",
    "use_cases/ports/{name}_input_port.py",
    "use_cases/ports/{name}_output_port.py",
    "use_cases/ports/{name}_repository_port.py",
)

SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}

# Folders allowed beside the layout without being reported, created or deleted.
ALLOWED_EXTRA_DIRS = {"data", "tests"}

# Singular, plural or misspelled folder names that map to a layout folder in the same parent.
RENAMES: dict[str, str] = {
    "constant": "constants",
    "dto": "dtos",
    "entity": "entities",
    "interactor": "interactors",
    "mapper": "mappers",
    "mapperes": "mappers",
    "port": "ports",
    "presenters": "presenter",
    "repository": "repositories",
    "routers": "router",
    "schemas": "schema",
    "strategy": "strategies",
    "view_models": "view_model",
    "vo": "vos",
}


def is_link(path: Path) -> bool:
    """Symlinks and Windows junctions are refused so writes never escape the project."""
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    """Walk up from this script to the folder that contains .git."""
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def resolve_target(root: Path, target: str) -> tuple[Path, bool]:
    """Return (target folder, whether it exists).

    The argument is read relative to backend/ ("abc", "spokes/abc"; a leading "/" or "backend/" is ignored).
    If backend/<argument> is missing and the argument is a single name that matches exactly one
    existing folder under backend/, that folder is used. Otherwise backend/<argument> is created,
    together with any missing parent folders.
    """
    backend = (root / "backend").resolve(strict=True)
    raw = target.strip()
    parts = Path(raw).parts
    if Path(raw).is_absolute():
        # Git Bash rewrites "/backend/x" to "C:/Program Files/Git/backend/x"; keep the part after backend.
        if "backend" not in parts:
            raise ValueError(f"Target must be inside backend/: {raw} (drop the leading '/'; Git Bash rewrites it)")
        parts = parts[len(parts) - 1 - parts[::-1].index("backend") + 1:]
    else:
        parts = Path(raw.strip("/\\")).parts
        if parts and parts[0] == "backend":
            parts = parts[1:]
    if not parts:
        raise ValueError("Target folder is empty.")
    if any(part in {".", ".."} for part in parts):
        raise ValueError(f"Target must not contain '.' or '..': {raw}")
    direct = backend.joinpath(*parts)
    if direct.is_dir():
        candidates = [direct]
    elif len(parts) == 1:
        candidates = [
            path
            for path in backend.rglob(parts[0])
            if path.is_dir() and not SKIPPED_DIRS.intersection(path.relative_to(backend).parts)
        ]
    else:
        candidates = []
    if not candidates:
        current = backend
        for part in parts:
            current = current / part
            if is_link(current) or (current.exists() and not current.is_dir()):
                raise ValueError(f"Cannot create target; path conflict at {current.relative_to(root)}")
        return direct, False
    if len(candidates) > 1:
        listed = ", ".join(str(path.relative_to(root)) for path in candidates)
        raise ValueError(f"Target name is ambiguous ({listed}); pass a path relative to backend/.")
    resolved = candidates[0].resolve(strict=True)
    if is_link(candidates[0]) or not resolved.is_relative_to(backend):
        raise ValueError(f"Target must be a real folder inside backend/: {raw}")
    return resolved, True


def to_pascal_case(stem: str) -> str:
    return "".join(part.capitalize() for part in stem.split("_") if part)


def default_source(path: Path) -> str:
    """Default class per .claude/rules/naming-convention.md; *_controller.py stays empty."""
    if path.name.endswith("_controller.py"):
        return ""
    return f"class {to_pascal_case(path.stem)}:\n    def __init__(self):\n        pass\n"


def layout_directories() -> set[Path]:
    """Every folder of the layout relative to the target, including intermediate ones."""
    directories: set[Path] = set()
    for relative in LAYOUT:
        parts = Path(relative).parts
        for depth in range(1, len(parts) + 1):
            directories.add(Path(*parts[:depth]))
    return directories


def inspect(target: Path) -> tuple[list[Path], list[Path], list[tuple[Path, Path]], list[Path]]:
    """Read-only check: (missing folders, missing files, folder renames, folders outside the layout)."""
    expected = layout_directories()
    missing_dirs = sorted(relative for relative in expected if not (target / relative).is_dir())
    missing_files = [
        Path(relative.format(name=target.name))
        for relative in FILES
        if not (target / relative.format(name=target.name)).exists()
    ]
    missing_files += sorted(
        relative / "__init__.py"
        for relative in [Path(), *expected]
        if not (target / relative / "__init__.py").exists()
    )
    renames: list[tuple[Path, Path]] = []
    extras: list[Path] = []

    def walk(relative: Path) -> None:
        for child in sorted((target / relative).iterdir()):
            if not child.is_dir() or child.name in SKIPPED_DIRS:
                continue
            child_relative = relative / child.name
            if child_relative in expected:
                walk(child_relative)
            elif child.name in RENAMES and relative / RENAMES[child.name] in expected:
                renames.append((child_relative, relative / RENAMES[child.name]))
            elif not (relative == Path() and child.name in ALLOWED_EXTRA_DIRS):
                extras.append(child_relative)

    if target.is_dir():
        walk(Path())
    return missing_dirs, missing_files, renames, extras


def print_plan(root: Path, target: Path, exists: bool) -> None:
    """MODE create: the target folder is missing and is built from the layout.
    MODE refactor: the target folder exists and is brought into the layout."""
    missing_dirs, missing_files, renames, extras = inspect(target)
    print(f"Target: {target.relative_to(root)}")
    print(f"MODE: {'refactor' if exists else 'create'}")
    if not exists:
        print("CREATE   ./")
    for old, new in renames:
        conflict = " (target exists: merge needed)" if (target / new).exists() else ""
        print(f"RENAME   {old.as_posix()} -> {new.as_posix()}{conflict}")
    deletes = 0
    for relative in extras:
        files = [
            path for path in (target / relative).rglob("*")
            if path.is_file() and "__pycache__" not in path.parts and path.name != "__init__.py"
        ]
        if files:
            print(f"EXTRA    {relative.as_posix()} ({len(files)} files)")
        else:
            deletes += 1
            print(f"DELETE   {relative.as_posix()} (only __init__.py or __pycache__ left)")
    for relative in missing_dirs:
        print(f"CREATE   {relative.as_posix()}/")
    for relative in missing_files:
        print(f"CREATE   {relative.as_posix()}")
    print(
        f"Plan: {len(renames)} rename, {len(extras) - deletes} extra, {deletes} delete, "
        f"{len(missing_dirs)} folders and {len(missing_files)} files to create."
    )


def scaffold(target: Path) -> tuple[list[Path], list[Path]]:
    name = target.name
    if not (name.isidentifier() and name == name.lower()):
        raise ValueError(f"Feature folder name must be snake_case: {name}")

    created: list[Path] = []
    skipped: list[Path] = []

    # Missing parents of the target are created as packages too, outermost first.
    directories: list[Path] = []
    parent = target.parent
    while not parent.exists():
        directories.insert(0, parent)
        parent = parent.parent
    # Every folder from the target down to each leaf becomes a package, parents first.
    directories.append(target)
    for relative in LAYOUT:
        current = target
        for part in Path(relative).parts:
            current = current / part
            if current not in directories:
                directories.append(current)
    plan: dict[Path, str] = {directory / "__init__.py": "" for directory in directories}
    for relative in FILES:
        path = target / relative.format(name=name)
        plan[path] = default_source(path)

    # Validate everything before touching the filesystem.
    for directory in directories:
        if is_link(directory) or (directory.exists() and not directory.is_dir()):
            raise ValueError(f"Directory conflict: {directory}")
    for path, source in plan.items():
        if is_link(path) or (path.exists() and not path.is_file()):
            raise ValueError(f"File conflict: {path}")
        ast.parse(source, filename=str(path))

    for directory in directories:
        directory.mkdir(parents=True, exist_ok=True)
    for path, source in plan.items():
        if path.exists():
            skipped.append(path)
            continue
        # Exclusive creation: never truncate an existing file.
        try:
            with path.open("x", encoding="utf-8", newline="\n") as handle:
                handle.write(source)
            created.append(path)
        except FileExistsError:
            if is_link(path) or not path.is_file():
                raise ValueError(f"File conflict: {path}")
            skipped.append(path)
    return created, skipped


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Folder path relative to backend/, or a folder name unique under backend/")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    parser.add_argument("--plan", action="store_true", help="Only report what differs from the layout; write nothing")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not root.is_dir():
            raise ValueError("Project root must be a directory.")
        target, exists = resolve_target(root, args.target)
        if args.plan:
            print_plan(root, target, exists)
            return 0
        created, skipped = scaffold(target)
        print(f"Target: {target.relative_to(root)}")
        for path in created:
            print(f"CREATED  {path.relative_to(root)}")
        for path in skipped:
            print(f"SKIPPED  {path.relative_to(root)} (existing file preserved)")
        print(f"Done: {len(created)} created, {len(skipped)} preserved.")
        return 0
    except (ValueError, OSError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
