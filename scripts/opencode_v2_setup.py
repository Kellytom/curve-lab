#!/usr/bin/env python3
"""Build the HTML twin of docs/OPENCODE-V2-SETUP.md.

    .venv/bin/python scripts/opencode_v2_setup.py            # write the twin
    .venv/bin/python scripts/opencode_v2_setup.py --check    # fail when it is stale

The Markdown is the record and is written by hand; the HTML is generated from it,
so the two cannot drift. The page carries the half-inch margin as a viewport
fraction (`max(12px, 3.125vw)`, AGENTS.md rule 1) so the type can grow and the
margin stays put; it declares no other margin.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MD = ROOT / "docs" / "OPENCODE-V2-SETUP.md"
HTML = ROOT / "docs" / "opencode-v2-setup.html"
SERVED = ROOT / "app" / "public" / "opencode-v2-setup.html"

TEMPLATE = """<!doctype html>
<html lang="en-GB">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenCode V2 — setup and cost — Curve Lab</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fffdf7; color: #17150f;
    font: 17px/1.6 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif; }
  main { max-width: 46rem; margin-inline: auto; padding: max(12px, 3.125vw); }
  h1, h2, h3 { font-family: "Avenir Next", "Helvetica Neue", Arial, sans-serif;
    line-height: 1.25; margin: 2.2rem 0 0.6rem; }
  h1 { font-size: 2rem; margin-top: 0; }
  h2 { font-size: 1.35rem; border-top: 1px solid #e3ddcc; padding-top: 1.4rem; }
  h3 { font-size: 1.05rem; }
  p, li { max-width: 65ch; }
  code, pre { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 0.86em; }
  code { background: #f2eddf; padding: 0.1em 0.3em; border-radius: 3px; }
  pre { background: #f7f2e6; border: 1px solid #e3ddcc; padding: 0.9rem 1rem;
    overflow-x: auto; border-radius: 4px; }
  pre code { background: none; padding: 0; }
  table { border-collapse: collapse; margin: 1rem 0; font-size: 0.88em;
    font-family: "Avenir Next", "Helvetica Neue", Arial, sans-serif;
    width: 100%; table-layout: fixed; }
  th, td { border-bottom: 1px solid #e3ddcc; padding: 0.4rem 0.6rem;
    text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  th:nth-child(1), td:nth-child(1) { width: 34%; }
  th:nth-child(2), td:nth-child(2) { width: 38%; }
  th { background: #f7f2e6; font-weight: 600; }
  blockquote { margin: 1rem 0; padding: 0.2rem 1rem; border-left: 3px solid #c9b98a;
    color: #4a4335; }
  a { color: #7a3b00; }
  hr { border: 0; border-top: 1px solid #e3ddcc; margin: 2.5rem 0; }
</style>
<main>
{{body}}
</main>
"""


def render(markdown_text: str) -> str:
    import markdown

    body = markdown.markdown(
        markdown_text,
        extensions=["tables", "fenced_code", "sane_lists"],
        output_format="html5",
    )
    return TEMPLATE.replace("{{body}}", body)


def main(argv: list[str]) -> int:
    if not MD.exists():
        print(f"missing {MD.relative_to(ROOT)}")
        return 1
    page = render(MD.read_text())

    if "--check" in argv:
        stale = [str(p.relative_to(ROOT)) for p in (HTML, SERVED)
                 if p.exists() and p.read_text() != page]
        missing = [str(p.relative_to(ROOT)) for p in (HTML, SERVED) if not p.exists()]
        if stale or missing:
            print("stale: " + ", ".join(stale + missing)
                  + "\nrun: .venv/bin/python scripts/opencode_v2_setup.py")
            return 1
        print("ok: the twin matches the Markdown")
        return 0

    HTML.write_text(page)
    SERVED.parent.mkdir(parents=True, exist_ok=True)
    SERVED.write_text(page)
    print(f"wrote {HTML.relative_to(ROOT)}")
    print(f"wrote {SERVED.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
