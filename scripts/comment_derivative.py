#!/usr/bin/env python3
"""Put the derivative-not-the-curve comment at the top of every file that reads the speed rows.

The operator, 2026-12-08: "at least put comments in the code to avoid using speed curves and
derivatives where they should not be used, right?" The rule is `AGENTS.md` THE SECOND RULE: a curve
is x(t), y(t) and an origin; speedX/speedY are its derivative. A file may read them to derive the
formula, to measure it, or to draw it through the formula — never as the curve itself.

    .venv/bin/python scripts/comment_derivative.py           # report
    .venv/bin/python scripts/comment_derivative.py --write   # add the header to every such file
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GLOBS = [
    "scripts/**/*.py",
    "scripts/**/*.mjs",
    "scripts/**/*.js",
    "scripts/**/*.ts",
    "app/src/**/*.js",
    "app/src/**/*.ts",
    "app/scripts/**/*.mjs",
    "workbench/**/*.js",
    "curve_lab/**/*.py",
]
MARKER = "SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE"
MENTIONS = ("speedX", "speedY")


# what a file is allowed to do with the rows, by where it lives
def role(path: str) -> str:
    if "/workbench/" in path or "ph_" in path and "panels" in path:
        return (
            "On a sandbox page the rows are the INPUT the operator types; a description, an "
            "export or a figure must present the formula, never the pair."
        )
    if "formula" in path:
        return (
            "This is the one place they are turned into the curve: integrating a polynomial is "
            "exact, so the printed coefficients are the formula, not a sample."
        )
    if "plate" in path or "svg" in path or "png" in path or "figure" in path or "thumb" in path:
        return (
            "A drawing of the curve is the integral, evaluated; the pair is never the drawing's "
            "source of truth and a caption never calls it the curve."
        )
    if (
        "audit" in path
        or "measure" in path
        or "check" in path
        or "exact" in path
        or "cross" in path
    ):
        return (
            "A measurement is taken on the curve, which is the integral; the rows are read only "
            "to compute it."
        )
    return "Read them to derive the formula (integrating is exact) and never as the curve itself."


def header(path: Path, note: str) -> str:
    hash_comment = path.suffix == ".py"
    body = [
        f"{MARKER} (operator, 2026-12-08; AGENTS.md THE SECOND RULE).",
        "A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads",
        "them only as derivative data. " + note,
    ]
    if hash_comment:
        return "".join(f"# {line}\n" for line in body)
    return "".join(f"// {line}\n" for line in body)


def files() -> list[Path]:
    seen: dict[Path, None] = {}
    for pattern in GLOBS:
        for path in ROOT.glob(pattern):
            text = path.read_text(encoding="utf-8", errors="ignore")
            if any(word in text for word in MENTIONS) and path.is_file():
                seen[path] = None
    return sorted(seen)


def insert(path: Path) -> bool:
    text = path.read_text(encoding="utf-8")
    if MARKER in text:
        return False
    lines = text.splitlines(keepends=True)
    at = 1 if lines and lines[0].startswith("#!") else 0
    block = header(path, role(str(path)))
    lines.insert(at, block)
    path.write_text("".join(lines), encoding="utf-8")
    return True


def main(argv: list[str]) -> int:
    todo = files()
    if "--write" in argv:
        done = sum(1 for path in todo if insert(path))
        print(f"derivative comment: added to {done} file(s) of {len(todo)}")
        return 0
    missing = [p for p in todo if MARKER not in p.read_text(encoding="utf-8")]
    for path in missing:
        print(f"no derivative comment: {path.relative_to(ROOT)}")
    print(f"derivative comment: {len(missing)} file(s) without it of {len(todo)}")
    return 1 if missing else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
