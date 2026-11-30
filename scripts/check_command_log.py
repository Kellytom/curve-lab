"""Fail when a command changed and its log line did not.

The operator, 2026-11-30: "as you improve think memory and reflect keep a log in the
same folder so nothing lost session to session".

The rule: a commit that changes one of the four commands also touches
`mem-refl-think/LOG.md`. The newest commit that touched the commands must be the
same commit, or no older, than the newest that touched the log.

    .venv/bin/python scripts/check_command_log.py
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMMANDS = ".opencode/commands/"
LOG = "mem-refl-think/LOG.md"


def git(*args: str) -> str:
    run = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return run.stdout.strip()


def newest(pathspec: str) -> tuple[str, str]:
    out = git("log", "-1", "--format=%H %ct", "--", pathspec)
    if not out:
        return "", "0"
    sha, when = out.split()
    return sha, when


def edited_not_committed() -> bool:
    """The log entry may exist in the working tree before it is committed."""
    out = git("status", "--porcelain", "--", LOG)
    return bool(out)


def main() -> int:
    cmd_sha, cmd_when = newest(COMMANDS)
    log_sha, log_when = newest(LOG)
    if not cmd_sha:
        print("ok: no command commits yet")
        return 0
    if edited_not_committed():
        print("ok: the log is edited in the working tree; commit it with the change")
        return 0
    if cmd_sha == log_sha:
        print("ok: the newest command change is logged in the same commit")
        return 0
    if int(log_when) >= int(cmd_when):
        print("ok: the log is at least as new as the commands")
        return 0
    subject = git("log", "-1", "--format=%h %s", cmd_sha)
    print(f"commands changed at {subject} with no line in {LOG}")
    print("add the entry and commit it, or the reason is lost with the session")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
