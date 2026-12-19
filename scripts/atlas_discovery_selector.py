#!/usr/bin/env python3
"""Fail-closed selector: only exact synthetic sandbox fixtures may reach Aider."""
import argparse
import subprocess
from pathlib import Path, PurePosixPath

ALLOWED_FILES = frozenset({
    "scripts/discovery-fixtures/elapsed-duration.js",
    "scripts/discovery-fixtures/ratio.js",
    "scripts/discovery-fixtures/label-rendering.js",
    "scripts/discovery-fixtures/safe-format.js",
})
MAX_CANDIDATES = 4

def is_allowed_path(raw_path):
    if not isinstance(raw_path, str) or not raw_path or "\\" in raw_path:
        return False
    path = PurePosixPath(raw_path)
    if path.is_absolute() or any(part in {".", ".."} for part in path.parts):
        return False
    return path.as_posix() in ALLOWED_FILES

def is_safe_candidate(raw_path, repo_root="."):
    if not is_allowed_path(raw_path):
        return False
    root = Path(repo_root).resolve()
    candidate = root / raw_path
    return (
        not candidate.is_symlink()
        and candidate.is_file()
        and candidate.resolve() == candidate.absolute()
    )

def select_candidates(changed_paths, limit=MAX_CANDIDATES):
    if limit < 1:
        return []
    selected, seen = [], set()
    for raw_path in changed_paths:
        if is_allowed_path(raw_path) and raw_path not in seen:
            selected.append(raw_path)
            seen.add(raw_path)
            if len(selected) >= min(limit, MAX_CANDIDATES):
                break
    return selected

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    parser.add_argument("--github-output")
    args = parser.parse_args()
    result = subprocess.run(
        ["git", "log", "--since=7 days ago", "-n", "20", "--name-only", "--pretty=format:"],
        check=True, capture_output=True, text=True,
    )
    selected = [
        path for path in select_candidates(result.stdout.splitlines())
        if is_safe_candidate(path)
    ]
    with open(args.output, "w", encoding="utf-8") as output:
        output.writelines(f"{path}\n" for path in selected)
    if args.github_output:
        with open(args.github_output, "a", encoding="utf-8") as output:
            output.write(f"has_candidates={'true' if selected else 'false'}\n")
    print("Selected approved synthetic fixtures:")
    print("\n".join(selected) if selected else "No approved fixture changed in the last 7 days.")

if __name__ == "__main__":
    main()
