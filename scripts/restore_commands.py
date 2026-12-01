#!/usr/bin/env python3
"""Keep every custom slash command recoverable.

Two places hold a slash command, and they are not equal:

    .opencode/commands/<name>.md          the project copy, tracked by git
    ~/.config/opencode/commands/<name>.md the global doorway, outside git

The project copy is the source of truth because git keeps every version of it.
The global doorway is a copy: a session that starts outside this repository can
only see the doorway, and a doorway deleted from disk has no history at all.
That is the loss this script exists to prevent.

    scripts/restore_commands.py            rewrite every global doorway
    scripts/restore_commands.py --check    fail when one is missing or differs
    scripts/restore_commands.py --write    regenerate state/COMMANDS-int.md

The register is written, never hand-edited: every command in it is a file that
exists at the moment of writing, so a name in the register always has a body.
"""

from __future__ import annotations

import argparse
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / ".opencode" / "commands"
GLOBAL = Path.home() / ".config" / "opencode" / "commands"
REGISTER = ROOT / "state" / "COMMANDS-int.md"

DESCRIPTION = re.compile(r"^description:\s*(.+)$", re.MULTILINE)


def commands() -> list[Path]:
    return sorted(p for p in PROJECT.glob("*.md") if p.is_file())


def description_of(path: Path) -> str:
    text = path.read_text()
    front = text.split("---", 2)
    match = DESCRIPTION.search(front[1] if len(front) > 2 else text)
    return match.group(1).strip() if match else "(no description)"


def home_of(path: Path) -> str:
    """A dev command has one home; the slash file only makes it reachable."""
    text = path.read_text()
    match = re.search(r"dev/commands/([a-z]+)\.md", text)
    return f"`dev/commands/{match.group(1)}.md`" if match else "this file"


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:12]


def restore() -> int:
    GLOBAL.mkdir(parents=True, exist_ok=True)
    written = 0
    for path in commands():
        target = GLOBAL / path.name
        if target.exists() and target.read_bytes() == path.read_bytes():
            continue
        target.write_bytes(path.read_bytes())
        written += 1
    print(f"{written} doorway(s) written, {len(commands())} command(s) in the project")
    return 0


def check() -> int:
    problems = []
    for path in commands():
        target = GLOBAL / path.name
        if not target.exists():
            problems.append(f"missing doorway: {target}")
        elif target.read_bytes() != path.read_bytes():
            problems.append(f"doorway differs from the project copy: {target}")
    if problems:
        print("\n".join(problems))
        print("run scripts/restore_commands.py to rewrite the doorways")
        return 1
    print(f"ok: {len(commands())} commands, every doorway matches its project copy")
    return 0


def write_register() -> int:
    rows = []
    extra = sorted(p.name for p in GLOBAL.glob("*.md") if not (PROJECT / p.name).exists())
    for path in commands():
        rows.append(
            f"| `/{path.stem}` | {description_of(path)} | `{path.relative_to(ROOT)}` "
            f"| `~/.config/opencode/commands/{path.name}` | {home_of(path)} |"
        )
    text = f"""# COMMANDS — every custom slash command, and how to get it back

Written by `scripts/restore_commands.py --write`; do not hand-edit. It lists a
command only when its file exists, so every row here had a body when the file was
written.

## The rule

A slash command is a markdown file in two places, and they are not equal:

- **`.opencode/commands/<name>.md`** — the project copy, tracked by git. This is
  the truth: every version is in the history, so a bad edit or a deletion can be
  undone with `git checkout`.
- **`~/.config/opencode/commands/<name>.md`** — the global doorway, outside git.
  It exists so a session that starts outside this repository can still run the
  command. It is a byte copy of the project file and has no history of its own.

A doorway deleted from disk is gone; that is the loss this register is for.

## The commands

| command | what it does | project file | global doorway | process lives in |
| --- | --- | --- | --- | --- |
{chr(10).join(rows)}

## Restoring

    python3 scripts/restore_commands.py            # rewrite every doorway from the project
    python3 scripts/restore_commands.py --check    # prove each doorway matches
    python3 scripts/restore_commands.py --write    # regenerate this file

- **A doorway is missing or wrong.** Run the restore above. The project copy is
  the source, so nothing is typed again.
- **A project file is missing.** Recover it from git:
  `git log --diff-filter=D -- '*.opencode/commands/<name>.md'`, then
  `git checkout <commit>^ -- .opencode/commands/<name>.md`. Then restore.
- **A project file was edited wrongly.** `git log -p -- .opencode/commands/<name>.md`.

## What has gone missing, and why

- **2026-11-30.** Four commands (`memory`, `reflect`, `think`, `ltreflect`) were
  moved from `.opencode/commands/` to `dev/commands/` in commit `b209486b`, a
  commit labelled `data: sync`. The sync script ran a plain `git commit`, which
  takes the whole index — including a rename an agent had staged. The sync script
  now commits with `--only` and its named paths (`scripts/sync-data.sh`).
- **2026-11-29.** `/fhandon` was lost and remade. Its file is tracked, so the loss
  was on disk, not in git; the same doorway copy now protects it.

## Global-only commands

{chr(10).join(f"- `/{name[:-3]}` — {GLOBAL / name}" for name in extra) if extra else "- none"}

These have no project copy, so they are the ones with no history. Any that matter
belong in `.opencode/commands/` too.
"""
    REGISTER.write_text(text)
    print(f"wrote {REGISTER.relative_to(ROOT)}: {len(rows)} command(s)")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "--check", action="store_true", help="fail when a doorway is missing or differs"
    )
    ap.add_argument("--write", action="store_true", help="regenerate state/COMMANDS-int.md")
    args = ap.parse_args(argv)
    if args.check:
        return check()
    if args.write:
        return write_register()
    return restore()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
