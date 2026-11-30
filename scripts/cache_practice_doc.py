#!/usr/bin/env python3
"""Build the cache-practice page's price table and its HTML twin.

    .venv/bin/python scripts/cache_practice_doc.py            # write the table and the twin
    .venv/bin/python scripts/cache_practice_doc.py --check    # fail when either is stale

The table between the `prices` markers is computed from the constants below (DeepSeek's
published list, read 2026-11-25), so the ratios in the page cannot be recalled wrongly.
The HTML twin is rendered from the Markdown, so the two cannot drift.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MD = ROOT / "docs" / "CACHE-PRACTICE.md"
HTML = ROOT / "docs" / "cache-practice.html"
SERVED = ROOT / "app" / "public" / "cache-practice.html"
START = "<!-- prices:start -->"
END = "<!-- prices:end -->"

# USD per 1M tokens, off-peak. Peak is exactly double (published rule).
PRICES = {
    "flash": {"miss": 0.15, "hit": 0.003, "output": 0.60},
    "v4-pro": {"miss": 0.66, "hit": 0.022, "output": 1.98},
}
PEAK_HOURS_PER_WEEK = 7 * 5  # 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday
WEEKLY_HOURS = 24 * 7


def num(value: float) -> str:
    return f"{value:g}"


def build_table() -> str:
    rows = []
    for name, p in PRICES.items():
        rows.append(
            "| `%s` | %s | %s | %s | %s | %s | %s |"
            % (
                name,
                num(p["miss"]),
                num(p["hit"]),
                num(p["output"]),
                num(p["miss"] * 2),
                num(p["hit"] * 2),
                num(p["output"] * 2),
            )
        )
    hit_percent = 100 * PRICES["flash"]["hit"] / PRICES["flash"]["miss"]
    off_peak = 100 * (WEEKLY_HOURS - PEAK_HOURS_PER_WEEK) / WEEKLY_HOURS
    ratio = PRICES["v4-pro"]["miss"] / PRICES["flash"]["miss"]
    note = (
        f"A cache hit on flash costs {hit_percent:.0f}% of a miss, so the "
        f"multiplier between them is {PRICES['flash']['miss'] / PRICES['flash']['hit']:.0f}x. "
        f"{PEAK_HOURS_PER_WEEK} of the week's {WEEKLY_HOURS} hours are peak, so "
        f"{off_peak:.1f}% of the week bills at half. `v4-pro` is {ratio:.1f}x the "
        "uncached input price and 3.3x the output price of `flash`. There is no "
        "cache-write fee and no batch discount."
    )
    return "\n".join(
        [
            START,
            "",
            "| model | miss, off-peak | hit, off-peak | output, off-peak | miss, peak | hit, peak | output, peak |",
            "|---|---|---|---|---|---|---|",
            *rows,
            "",
            note,
            END,
        ]
    )


HTML_TEMPLATE = """<!doctype html>
<html lang="en-GB">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The cache is the bill — Curve Lab</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 17px/1.6 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
    color: #17150f; background: #fffdf7; }
  main { padding: max(12px, 3.125vw); }
  article { max-width: 68ch; margin: 0 auto; }
  h1, h2, h3 { font-family: "Avenir Next", "Helvetica Neue", Arial, sans-serif; line-height: 1.25;
    margin: 2.2rem 0 0.6rem; }
  h1 { font-size: 2rem; margin-top: 0; }
  h2 { font-size: 1.35rem; border-top: 1px solid #e3ddcc; padding-top: 1.4rem; }
  p, li { max-width: 68ch; }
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
            print(
                "stale: "
                + ", ".join(stale)
                + "\nrun: .venv/bin/python scripts/cache_practice_doc.py"
            )
            return 1
        print("ok: the cache-practice page and its twin match the computed prices")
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
