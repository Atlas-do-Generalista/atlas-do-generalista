#!/usr/bin/env python3
"""Fail-closed selector for explicitly approved real, non-clinical source files."""
import argparse
import json
from pathlib import Path, PurePosixPath

DEFAULT_ALLOWLIST = ".atlas-autonomous/discovery-allowlist.json"
MAX_CONFIGURED_FILES = 5
REQUIRED_TOP_LEVEL_KEYS = {"version", "max_files", "files"}
REQUIRED_ENTRY_KEYS = {"path", "category", "risk", "rationale"}


def is_safe_relative_path(raw_path):
    if not isinstance(raw_path, str) or not raw_path or "\\" in raw_path:
        return False
    path = PurePosixPath(raw_path)
    if not path.parts or path.is_absolute() or any(part in {"", ".", ".."} for part in path.parts):
        return False
    return path.as_posix() == raw_path


def load_allowlist(config_path=DEFAULT_ALLOWLIST):
    config = json.loads(Path(config_path).read_text(encoding="utf-8"))
    if not isinstance(config, dict) or set(config) != REQUIRED_TOP_LEVEL_KEYS:
        raise ValueError("Allowlist must contain exactly version, max_files and files.")
    if type(config["version"]) is not int or config["version"] != 1:
        raise ValueError("Unsupported allowlist version.")
    entries = config["files"]
    limit = config["max_files"]
    if not isinstance(entries, list) or not entries:
        raise ValueError("Allowlist must contain at least one file.")
    if not isinstance(limit, int) or isinstance(limit, bool) or not 1 <= limit <= MAX_CONFIGURED_FILES:
        raise ValueError("max_files must be between 1 and 5.")
    if len(entries) > limit:
        raise ValueError("Allowlist exceeds its configured max_files.")
    seen = set()
    for entry in entries:
        if not isinstance(entry, dict) or set(entry) != REQUIRED_ENTRY_KEYS:
            raise ValueError("Each allowlist entry must contain exactly path, category, risk and rationale.")
        path = entry["path"]
        if not is_safe_relative_path(path):
            raise ValueError(f"Unsafe allowlist path: {path!r}")
        if path in seen:
            raise ValueError(f"Duplicate allowlist path: {path}")
        if not all(isinstance(entry[key], str) and entry[key].strip() for key in ("category", "risk", "rationale")):
            raise ValueError(f"Invalid metadata for allowlist path: {path}")
        seen.add(path)
    return entries


def validate_candidates(entries, repo_root="."):
    root = Path(repo_root).resolve(strict=True)
    selected = []
    for entry in entries:
        relative = Path(*PurePosixPath(entry["path"]).parts)
        candidate = root / relative
        # Reject symlinks in every path component, not only the final file.
        current = root
        for part in relative.parts:
            current = current / part
            if current.is_symlink():
                raise ValueError(f"Symlink in approved path: {entry['path']}")
        if not candidate.is_file():
            raise ValueError(f"Approved file is missing or not a regular file: {entry['path']}")
        resolved = candidate.resolve(strict=True)
        if not resolved.is_relative_to(root):
            raise ValueError(f"Approved path escapes repository root: {entry['path']}")
        selected.append(entry["path"])
    return selected


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--allowlist", default=DEFAULT_ALLOWLIST)
    parser.add_argument("--output", required=True)
    parser.add_argument("--github-output")
    args = parser.parse_args()

    entries = load_allowlist(args.allowlist)
    selected = validate_candidates(entries)
    Path(args.output).write_text("".join(f"{path}\n" for path in selected), encoding="utf-8")
    if args.github_output:
        with open(args.github_output, "a", encoding="utf-8") as output:
            output.write(f"has_candidates={'true' if selected else 'false'}\n")
    print("Selected explicitly allowlisted real source files:")
    print("\n".join(selected))


if __name__ == "__main__":
    main()
