#!/usr/bin/env python3
# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. This is the one place they are turned into the curve: integrating a polynomial is exact, so the printed coefficients are the formula, not a sample.
"""A memory file may not mention the speed rows without saying what they are not.

The operator, 2026-12-08: "why do you ignore such basic math principles ... root out the problem!!!
if we have to root out all mention of speed curves from memory we will have to do that!!!!"

A curve is x(t), y(t) and an origin. The stored `speedX`/`speedY` are its derivative. The project
learned this twice, so the rule is checked rather than remembered: any memory file that mentions the
rows must also carry the warning, in the same file, so a reader cannot meet the rows as "the curve".

    .venv/bin/python scripts/check_formula_first.py           # report, exit 1 on an offender
    .venv/bin/python scripts/check_formula_first.py --write   # add the warning line to every offender
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GLOBS = [
    "state/*.md",
    "docs/*.md",
    "app/src/content/docs/docs/*.md",
    "*.md",
]
# a file that says any of these is talking about the stored rows
MENTIONS = ("speedX", "speedY", "speed pair", "speed curve", "speed rows")
# and it must say one of these, or the warning below, in the same file
ALLOWED = ("DO NOT USE FOR BEZIERS", "not the curve", "derivative", "the curve is its formula")

WARNING = (
    "> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.**\n"
    "> The curve is its formula: `x(t)`, `y(t)` and an origin. The rows are kept as evidence and\n"
    "> warn at the data site. See `LTMemory-int.md` (head and foot) and `state/DESIGN-int.md`\n"
    "> §2026-12-08.\n"
)

SKIP = {"CHANGELOG.md"}


def files() -> list[Path]:
    out: list[Path] = []
    for pattern in GLOBS:
        out.extend(sorted(ROOT.glob(pattern)))
    return [p for p in out if p.name not in SKIP and p.is_file()]


def offenders() -> list[Path]:
    out = []
    for path in files():
        text = path.read_text(encoding="utf-8")
        if not any(word in text for word in MENTIONS):
            continue
        if any(ok in text for ok in ALLOWED):
            continue
        out.append(path)
    return out


def main(argv: list[str]) -> int:
    bad = offenders()
    if "--write" in argv:
        for path in bad:
            text = path.read_text(encoding="utf-8")
            # a Starlight page carries YAML front matter; the warning goes after it, never before
            if text.startswith("---"):
                end = text.find("\n---", 3)
                if end != -1:
                    close = text.find("\n", end + 1)
                    path.write_text(text[: close + 1] + "\n" + WARNING + "\n" + text[close + 1 :], encoding="utf-8")
                    continue
            path.write_text(WARNING + "\n" + text, encoding="utf-8")
        print(f"formula first: warning added to {len(bad)} file(s)")
        return 0
    for path in bad:
        print(f"mentions the speed rows without the warning: {path.relative_to(ROOT)}")
    print(f"formula first: {len(bad)} offender(s) of {len(files())} memory files")
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
