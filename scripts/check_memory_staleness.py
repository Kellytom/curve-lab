"""Fail when the memory quietly aged, or a freshness line forgot its clock.

The operator, 2026-11-30: every fault this week had one shape — the data aged and
nothing failed, so the answer was quietly wrong. Two cases are checkable:

1. **The said roll is older than the work.** `data/said.json` is written by
   `scripts/said.py`, not by the app. It sat a week behind on 2026-11-30, and every
   `/think` question asked after that date looked unanswered. `/memory` now
   refreshes it, so a stale roll means the command has not run.
2. **A freshness line has a date but no clock.** A line reading `2026-11-30` when
   the cited file was `2026-11-18 07:36` is the fault recorded in AGENTS.md.

    .venv/bin/python scripts/check_memory_staleness.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ROLLS = (ROOT / "data" / "said.json", ROOT / "data" / "said-deep2.json")
TOLERANCE = timedelta(days=2)

FRESHNESS = re.compile(r"^freshness:.*$", re.M)
CLOCK = re.compile(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}")
PATHS = re.compile(r"`([^`]+)`")


def git(*args: str) -> str:
    run = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return run.stdout.strip()


def newest_commit_day() -> date | None:
    out = git("log", "-1", "--format=%cs")
    return date.fromisoformat(out) if out else None


def roll_age() -> list[str]:
    work = newest_commit_day()
    if work is None:
        return []
    problems = []
    for roll in ROLLS:
        if not roll.exists():
            continue
        try:
            messages = json.loads(roll.read_text(encoding="utf-8")).get("messages", [])
        except json.JSONDecodeError:
            problems.append(f"{roll.name}: not readable JSON; run scripts/said.py --push")
            continue
        if not messages:
            problems.append(f"{roll.name}: holds no messages; run scripts/said.py --push")
            continue
        newest = max(date.fromisoformat(m["at"][:10]) for m in messages)
        if work - newest > TOLERANCE:
            problems.append(
                f"{roll.name}: newest message {newest}, last commit {work} "
                f"— {(work - newest).days} days behind. Run /memory, which refreshes it."
            )
    return problems


def freshness_lines() -> list[tuple[Path, int, str]]:
    found = []
    for path in (
        sorted(ROOT.glob("state/*.md"))
        + sorted(ROOT.glob("mem-refl-think/*.md"))
        + [ROOT / "LTMemory-int.md"]
    ):
        if not path.exists():
            continue
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if FRESHNESS.match(line):
                found.append((path, number, line))
    return found


def clock_problems() -> list[str]:
    problems = []
    for path, number, line in freshness_lines():
        where = f"{path.relative_to(ROOT) if path.is_absolute() else path}:{number}"
        if not CLOCK.search(line):
            problems.append(f"{where}: the freshness line has a date but no clock")
        for token in PATHS.findall(line):
            target = token.split()[0]
            # only a path is checkable here: a bare `features.py` is prose, not a route
            if "/" not in target:
                continue
            if not (ROOT / target).exists():
                problems.append(f"{where}: cites `{target}`, which does not exist")
    return problems


def main() -> int:
    problems = roll_age() + clock_problems()
    if not problems:
        lines = len(freshness_lines())
        print(f"ok: the rolls are current and {lines} freshness lines carry a clock")
        return 0
    for one in problems:
        print(f"staleness: {one}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
