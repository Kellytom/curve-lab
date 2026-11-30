#!/usr/bin/env python3
"""Build the memory-practice page's numbers and its HTML twin.

    .venv/bin/python scripts/memory_practice_doc.py            # write the numbers and the twin
    .venv/bin/python scripts/memory_practice_doc.py --check    # fail when either file is stale

The table between the `memory` markers is computed here from the files and `git log`, so a line
count or a date in the page cannot be typed from memory. The HTML twin is rendered from the
Markdown, so the two cannot drift.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MD = ROOT / "docs" / "MEMORY-PRACTICE.md"
HTML = ROOT / "docs" / "memory-practice.html"
SERVED = ROOT / "app" / "public" / "memory-practice.html"
CHECKER = ROOT / "scripts" / "sc_memory_check.mjs"
TEST = ROOT / "tests" / "js" / "sc-memory.test.ts"
START = "<!-- memory:start -->"
END = "<!-- memory:end -->"

FILES = (
    "next-shandoff-int.md",
    "state/SC-HANDOFF-int.md",
    "state/SCToDo-int.md",
    "state/SCmemory-int.md",
    "scripts/sc_memory_check.mjs",
    "tests/js/sc-memory.test.ts",
)


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def lines(relative: str) -> int:
    return len((ROOT / relative).read_text(encoding="utf-8").rstrip("\n").split("\n"))


def build_table() -> str:
    rows = []
    for relative in FILES:
        changed = git("log", "-1", "--format=%cs", "--", relative) or "uncommitted"
        rows.append(f"| `{relative}` | {lines(relative)} | {changed} |")

    checks = CHECKER.read_text(encoding="utf-8").count("problems.push")
    fixtures = TEST.read_text(encoding="utf-8").count("\ntest(")
    last_code = git("log", "-1", "--format=%cs", "--", ".", ":(exclude)state", ":(exclude)workbench")
    last_s = git("log", "-1", "--format=%cs", "--", "next-shandoff-int.md", "state/SC-HANDOFF-int.md")

    return "\n".join(
        [
            START,
            "",
            "| file | lines | last commit |",
            "|---|---|---|",
            *rows,
            "",
            f"The checker has {checks} places it can fail, and {fixtures} tests make those places "
            f"fail on purpose. The last commit touching code outside `state/` is {last_code}; "
            f"the last commit touching the pointer or the handoff is {last_s or 'none'}.",
            END,
        ]
    )


HTML_TEMPLATE = """<!doctype html>
<html lang="en-GB">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Memory that can fail — Curve Lab</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 17px/1.6 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
    color: #17150f; background: #fffdf7; }
  main { padding: max(12px, 3.125vw); }
  article { max-width: 65ch; margin: 0 auto; }
  h1, h2, h3 { font-family: "Avenir Next", "Helvetica Neue", Arial, sans-serif; line-height: 1.25;
    margin: 2.2rem 0 0.6rem; }
  h1 { font-size: 2rem; margin-top: 0; }
  h2 { font-size: 1.35rem; border-top: 1px solid #e3ddcc; padding-top: 1.4rem; }
  p, li { max-width: 65ch; }
  code, pre { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 0.86em; }
  code { background: #f2eddf; padding: 0.1em 0.3em; border-radius: 3px; }
  pre { background: #f7f2e6; border: 1px solid #e3ddcc; padding: 0.9rem 1rem; overflow-x: auto;
    border-radius: 4px; }
  pre code { background: none; padding: 0; }
  table { border-collapse: collapse; margin: 1rem 0; font-size: 0.92em;
    font-family: "Avenir Next", "Helvetica Neue", Arial, sans-serif; display: block;
    overflow-x: auto; }
  th, td { border-bottom: 1px solid #e3ddcc; padding: 0.4rem 0.7rem; text-align: left;
    white-space: nowrap; }
  th { background: #f7f2e6; font-weight: 600; }
  a { color: #7a3b00; }
  hr { border: 0; border-top: 1px solid #e3ddcc; margin: 2.5rem 0; }
</style>
<main><article>
@@BODY@@
</article></main>
"""


def render(markdown_text: str) -> str:
    import markdown

    body = markdown.markdown(
        markdown_text,
        extensions=["tables", "fenced_code", "toc", "sane_lists"],
        output_format="html5",
    )
    return HTML_TEMPLATE.replace("@@BODY@@", body)


def main(argv: list[str]) -> int:
    check = "--check" in argv
    text = MD.read_text(encoding="utf-8")
    if START not in text or END not in text:
        print(f"missing {START} / {END} in {MD}")
        return 1
    head, rest = text.split(START, 1)
    _, tail = rest.split(END, 1)
    fresh = head + build_table() + tail
    page = render(fresh)

    if check:
        stale = []
        if fresh != text:
            stale.append(str(MD))
        for path in (HTML, SERVED):
            if path.exists() and path.read_text(encoding="utf-8") != page:
                stale.append(str(path))
        if stale:
            print("stale: " + ", ".join(stale) + "\nrun: .venv/bin/python scripts/memory_practice_doc.py")
            return 1
        print("ok: the memory-practice page and its twin match the measured numbers")
        return 0

    MD.write_text(fresh, encoding="utf-8")
    HTML.write_text(page, encoding="utf-8")
    SERVED.parent.mkdir(parents=True, exist_ok=True)
    SERVED.write_text(page, encoding="utf-8")
    for path in (MD, HTML, SERVED):
        print(f"wrote {path.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
