#!/usr/bin/env python3
# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
"""Build ai-news/: the pack another AI reads to get up to speed on this repository.

    .venv/bin/python scripts/ai_news.py

The prose that needs judgement is hand-written in ai-news/ and not touched here:
README.md, 00-start-here.md, 01-map.md, 07-questions.md, 08-glossary.md.
This script regenerates the parts that must not drift from the data:

    02-recent-work.md      the last 40 commits, newest first
    03-data.md             counts, families, stars, measured vs sampled
    04-plots/*.svg         families, shape grid, grids, stars
    05-svgs/*.svg          four representative plates, copied small
    06-code.md             the small number of functions that matter, with file:line
"""
import json
import math
import re
import shutil
import subprocess
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "ai-news"
PLOTS = OUT / "04-plots"
SVGS = OUT / "05-svgs"

INK = "#2b2620"
MUTED = "#7a6a55"
ACCENT = "#b06a1f"
PAPER = "#fffef9"


def read_json(rel):
    return json.loads((ROOT / rel).read_text())


def esc(text):
    return (str(text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def svg_open(w, h):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="0 0 {w} {h}" font-family="ui-sans-serif, system-ui, sans-serif">'
            f'<rect width="{w}" height="{h}" fill="{PAPER}"/>')


def text(x, y, s, size=12, fill=INK, anchor="start", weight="normal"):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" '
            f'text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>')


def bars(rows, title, w=760, row_h=22, label_w=190, value_w=44):
    h = 60 + row_h * len(rows)
    body = [svg_open(w, h), text(16, 26, title, 15, INK, weight="600")]
    top = max(v for _, v in rows) or 1
    for i, (label, value) in enumerate(rows):
        y = 48 + i * row_h
        bar_w = (w - label_w - value_w - 40) * value / top
        body.append(text(16, y + 15, label, 12, SCRIPT_MUTED))
        body.append(f'<rect x="{label_w}" y="{y + 3}" width="{bar_w:.1f}" height="{row_h - 8}" '
                    f'fill="{ACCENT}" opacity="0.75"/>')
        body.append(text(label_w + bar_w + 8, y + 15, str(value), 12, INK))
    body.append("</svg>")
    return "\n".join(body)


SCRIPT_MUTED = MUTED


def heat(cell_counts, x_max, y_max, title, w=760, cell=30):
    left, top = 90, 70
    h = top + (y_max + 1) * cell + 50
    body = [svg_open(w, h), text(16, 26, title, 15, INK, weight="600")]
    for x in range(x_max + 1):
        body.append(text(left + x * cell + cell / 2, top - 10, str(x), 11, MUTED, "middle"))
    body.append(text(left + (x_max + 1) * cell / 2, top - 28, "crossing pairs", 12, MUTED, "middle"))
    for y in range(y_max + 1):
        body.append(text(left - 10, top + (y + 0.7) * cell, str(y), 11, MUTED, "end"))
        for x in range(x_max + 1):
            n = cell_counts.get((x, y), 0)
            alpha = 0 if n == 0 else min(0.9, 0.18 + 0.13 * math.log2(n + 1))
            fill = f'fill="{ACCENT}" fill-opacity="{alpha:.2f}"' if n else f'fill="none" stroke="#e6dccb"'
            body.append(f'<rect x="{left + x * cell + 1}" y="{top + y * cell + 1}" '
                        f'width="{cell - 2}" height="{cell - 2}" {fill}/>')
            if n:
                body.append(text(left + x * cell + cell / 2, top + (y + 0.7) * cell, str(n), 10,
                                 "#fff" if alpha > 0.55 else INK, "middle"))
    body.append(text(left - 10, top + (y_max + 1.4) * cell + 6, "inflections", 12, MUTED, "start"))
    body.append("</svg>")
    return "\n".join(body)


def main():
    OUT.mkdir(exist_ok=True)
    PLOTS.mkdir(exist_ok=True)
    SVGS.mkdir(exist_ok=True)

    registry = read_json("workbench/curve-registry.json")
    curves = registry["curves"]
    rows = read_json("data/curves.json")["rows"]
    by_uid = {row["uid"]: row for row in rows}

    families = Counter((c.get("family") or c.get("family_id") or "(none)") for c in curves)
    measured = [r for r in rows if (r.get("metric") or {}).get("grid") is not None]
    stars = Counter(int((r.get("note") or {}).get("importance") or 0) for r in rows)
    def grid_value(value):
        try:
            return float(value)
        except (TypeError, ValueError):
            match = re.search(r"(\d+)", str(value or ""))
            return float(match.group(1)) if match else None

    grids = [grid_value((r.get("metric") or {}).get("grid")) for r in measured]
    grids = [g for g in grids if g and g > 0]

    # ---- 02 recent work -----------------------------------------------------------------
    log = subprocess.run(
        ["git", "log", "--pretty=format:%h %ad %s", "--date=short", "-40"],
        cwd=ROOT, capture_output=True, text=True, check=False).stdout.strip()
    recent = ["# Recent work — the last 40 commits, newest first", "",
              "Generated by `scripts/ai_news.py`. Each commit is one action; the subject says what",
              "landed. Read `03-data.md` for what the data now is.",
              "", "```text", log, "```", ""]
    (OUT / "02-recent-work.md").write_text("\n".join(recent))

    # ---- 03 data ------------------------------------------------------------------------
    lines = ["# The data, as it stands", "",
             "Generated by `scripts/ai_news.py` from `workbench/curve-registry.json` and",
             "`data/curves.json`.", "",
             "| what | count |", "|---|---|",
             f"| curves in the registry | {len(curves)} |",
             f"| speed-row curves (equation as `u`, `v`) | {sum(1 for c in curves if c.get('speedX'))} |",
             f"| stored paths (sampled outline) | {sum(1 for c in curves if c.get('path'))} |",
             f"| records with several branches stored separately | {sum(1 for c in curves if c.get('branches'))} |",
             f"| curves with an exact measurement | {len(measured)} |",
             f"| curves rated 2/10 or more | {sum(1 for r in rows if int((r.get('note') or {}).get('importance') or 0) >= 2)} |",
             f"| plates on disk (`book/print/*.svg`) | {len(list((ROOT / 'book' / 'print').glob('*.svg')))} |",
             "", "## Families", "",
             "| family | curves |", "|---|---|"]
    for family, count in families.most_common():
        lines.append(f"| {family} | {count} |")
    lines += ["", "## The trap in the data", "",
              "- The registry is the **seed** and holds the geometry; SQLite holds names, notes,",
              "  stars and measurements; `data/*.json` are exports. Editing an export does not",
              "  survive a save.",
              "- `workbench/curve-registry.json` is what the plate writer reads. The database note",
              "  can drift from it (it did, by 45°, for days) — `app/scripts/sync-turns.mjs` fixes that.",
              "- A stored path is sampled, never exact. Only a speed-row curve or a named rational",
              "  curve can claim exactness, and the note must say which.", ""]
    (OUT / "03-data.md").write_text("\n".join(lines))

    # ---- 04 plots -----------------------------------------------------------------------
    (PLOTS / "families.svg").write_text(bars(
        [(f, n) for f, n in families.most_common(24)], f"Curves per family ({len(curves)} curves)"))
    cell_counts = Counter()
    for row in measured:
        metric = row.get("metric") or {}
        cell_counts[(metric.get("crossings") or 0, metric.get("inflections") or 0)] += 1
    x_max = max([x for x, _ in cell_counts] or [0])
    y_max = max([y for _, y in cell_counts] or [0])
    (PLOTS / "shape-grid.svg").write_text(heat(
        cell_counts, x_max, y_max, "Crossing pairs x inflections (measured curves only)"))
    bins = Counter()
    for g in grids:
        power = int(math.log10(g))
        bins[power] = bins.get(power, 0) + 1
    (PLOTS / "grids.svg").write_text(bars(
        [(f"10^{k}", bins[k]) for k in sorted(bins)], "Grids, by power of ten (exact measurements)"))
    (PLOTS / "stars.svg").write_text(bars(
        [(f"{k}/10" if k else "none", stars.get(k, 0)) for k in range(10, -1, -1)],
        "Ratings, 10 down to none"))

    # ---- 05 svgs ------------------------------------------------------------------------
    picks = ["c-0001", "c-0046"]
    copied = []
    for uid in picks:
        src = ROOT / "book" / "print" / f"{uid}.svg"
        if src.exists():
            shutil.copyfile(src, SVGS / f"{uid}.svg")
            copied.append(uid)

    # ---- 06 code ------------------------------------------------------------------------
    def excerpt(rel, start, end, note):
        text_lines = (ROOT / rel).read_text().splitlines()
        start_i = next((i for i, line in enumerate(text_lines) if start in line), None)
        end_i = next((i for i, line in enumerate(text_lines) if end in line), None)
        if start_i is None or end_i is None:
            return f"### {note}\n\n(file moved: `{rel}`)\n"
        block = "\n".join(text_lines[start_i:end_i + 1])
        return (f"### {note}\n\n`{rel}:{start_i + 1}-{end_i + 1}`\n\n"
                f"```js\n{block}\n```\n")

    code = ["# The code that matters, and where it is", "",
            "Short excerpts with exact file and line numbers; read the file around them.",
            "The house rules are in `AGENTS.md` and `senior-dev.md`; the map in `LTMemory-int.md`.",
            ""]
    code.append(excerpt("workbench/plate_math.js", "function curvatureWorstSide", "function integrate",
                        "Which side of a turn folds — the plate's inside/outside rule"))
    code.append(excerpt("workbench/plate_math.js", "function roundSpikes", "const rotate",
                        "Rounding a rail's cusp spike"))
    code.append(excerpt("app/src/lib/glue.ts", "export function controls", "// the derivative",
                        "The glue connector: a cubic whose ends lie on typed slopes"))
    code.append(excerpt("app/src/lib/class-v.js", "export function archPath", "// side curves for a sampled outline",
                        "Class V: the arch as one stroke"))
    code.append(excerpt("scripts/lib/plate-row.mjs", "export function presetWidthPercent", "export function rowFor",
                        "The plate preset: a measured gap, not a fixed width"))
    code.append(excerpt("scripts/jobq.py", "def run(", "def main(",
                        "The workhorse queue: one runner, a lock, one log per job"))
    (OUT / "06-code.md").write_text("\n".join(code))

    # ---- manifest -----------------------------------------------------------------------
    manifest = {
        "format": "curve-lab.ai-news/1",
        "purpose": "A bootstrap pack for another AI: summaries, plots, a few SVGs, code excerpts, "
                   "file references, and the pointer to LTMemory. The files themselves are the record.",
        "reading_order": ["README.md", "00-start-here.md", "01-map.md", "02-recent-work.md",
                          "03-data.md", "07-questions.md", "08-glossary.md", "06-code.md"],
        "plots": sorted(p.name for p in PLOTS.glob("*.svg")),
        "svgs": copied,
        "curves": len(curves),
        "measured": len(measured),
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    print(f"ai-news: {len(list(OUT.rglob('*')))} files, {total // 1024} KB")





# ---- the single-file HTML ---------------------------------------------------------------
#
# The pack must open from the folder itself, with no server. So index.html embeds the prose
# (converted here), the plots (SVG is text) and the two plates (inline SVG). No CDN, no fonts,
# no JavaScript beyond a small table-of-contents highlight.

def inline_md(text):
    import html as html_mod
    out = html_mod.escape(text, quote=False)
    out = re.sub(r"`([^`]+)`", r"<code>\1</code>", out)
    out = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", out)
    out = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<i>\1</i>", out)
    out = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', out)
    return out


def md_to_html(text):
    import html as html_mod
    lines = text.splitlines()
    out = []
    i = 0
    para = []

    def flush():
        if para:
            out.append("<p>" + inline_md(" ".join(para)) + "</p>")
            para.clear()

    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            flush()
            fence = []
            i += 1
            while i < len(lines) and not lines[i].startswith("```"):
                fence.append(html_mod.escape(lines[i]))
                i += 1
            out.append("<pre><code>" + "\n".join(fence) + "</code></pre>")
            i += 1
            continue
        if line.startswith("#"):
            flush()
            level = len(line) - len(line.lstrip("#"))
            out.append(f"<h{level}>{inline_md(line[level:].strip())}</h{level}>")
            i += 1
            continue
        if line.strip().startswith("|") and i + 1 < len(lines) and set(lines[i + 1].strip()) <= set("|-: "):
            flush()
            header = [c.strip() for c in line.strip().strip("|").split("|")]
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            table = ["<table><thead><tr>"]
            table += [f"<th>{inline_md(c)}</th>" for c in header]
            table.append("</tr></thead><tbody>")
            for row in rows:
                table.append("<tr>" + "".join(f"<td>{inline_md(c)}</td>" for c in row) + "</tr>")
            table.append("</tbody></table>")
            out.append("".join(table))
            continue
        if re.match(r"^\s*[-*]\s", line) or re.match(r"^\s*\d+\.\s", line):
            flush()
            ordered = bool(re.match(r"^\s*\d+\.\s", line))
            bullet = r"^\s*\d+\.\s" if ordered else r"^\s*[-*]\s"
            items = []
            while i < len(lines):
                if re.match(bullet, lines[i]):
                    items.append(re.sub(bullet, "", lines[i]))
                    i += 1
                elif lines[i].strip() and items and not lines[i].startswith("#") and not lines[i].strip().startswith("|"):
                    # a wrapped line continues the item above it
                    items[-1] = items[-1].rstrip() + " " + lines[i].strip()
                    i += 1
                else:
                    break
            tag = "ol" if ordered else "ul"
            out.append(f"<{tag}>" + "".join(f"<li>{inline_md(it)}</li>" for it in items) + f"</{tag}>")
            continue
        if line.strip().startswith(">"):
            flush()
            quote = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quote.append(lines[i].strip().lstrip(">").strip())
                i += 1
            out.append("<blockquote>" + inline_md(" ".join(quote)) + "</blockquote>")
            continue
        if not line.strip():
            flush()
            i += 1
            continue
        para.append(line.strip())
        i += 1
    flush()
    return "\n".join(out)


def build_html():
    import html as html_mod
    sections = [
        ("start", "Start here", "00-start-here.md"),
        ("map", "Map", "01-map.md"),
        ("recent", "Recent work", "02-recent-work.md"),
        ("data", "Data", "03-data.md"),
        ("questions", "Open questions", "07-questions.md"),
        ("glossary", "Glossary", "08-glossary.md"),
        ("code", "Code", "06-code.md"),
    ]
    nav = "".join(f'<a href="#{key}">{esc(label)}</a>' for key, label, _ in sections)
    body = []
    for key, label, filename in sections:
        text = (OUT / filename).read_text()
        # the file's own first heading would double the section title
        text = re.sub(r"\A#\s[^\n]*\n", "", text)
        body.append(f'<section id="{key}"><h2>{esc(label)}</h2>{md_to_html(text)}</section>')

    plots = []
    for name, title in (("families.svg", "Curves per family"),
                        ("shape-grid.svg", "Crossing pairs × inflections"),
                        ("grids.svg", "Grids, by power of ten"),
                        ("stars.svg", "Ratings")):
        path = PLOTS / name
        if path.exists():
            svg = re.sub(r'<svg[^>]*width="\d+" height="\d+"', '<svg class="plot"', path.read_text(), count=1)
            plots.append(f'<figure>{svg}<figcaption>{esc(title)}</figcaption></figure>')

    plates = []
    for uid in ("c-0001", "c-0046"):
        path = SVGS / f"{uid}.svg"
        if path.exists():
            svg = re.sub(r'<svg[^>]*width="\d+" height="\d+"', '<svg class="plate"', path.read_text(), count=1)
            plates.append(f'<figure>{svg}<figcaption>{uid} — the plate as the collection draws it today</figcaption></figure>')

    doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ai-news — curve-lab, for a visiting AI</title>
<style>
  :root {{ --ink:#2b2620; --muted:#6b5d49; --paper:#faf6ec; --card:#fffef9; --line:#e6dccb; --gold:#b06a1f; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; background:var(--paper); color:var(--ink);
         font:16px/1.65 ui-sans-serif, system-ui, -apple-system, sans-serif; }}
  header {{ padding:28px 24px 10px; max-width:1180px; margin:0 auto; }}
  h1 {{ margin:0 0 4px; font-size:26px; }}
  .sub {{ color:var(--muted); margin:0 0 14px; }}
  nav {{ display:flex; flex-wrap:wrap; gap:6px 14px; font:13px/1.4 ui-monospace, Menlo, monospace;
         border-top:1px solid var(--line); border-bottom:1px solid var(--line); padding:10px 0; }}
  nav a {{ color:var(--gold); text-decoration:none; }}
  nav a:hover {{ text-decoration:underline; }}
  main {{ max-width:1180px; margin:0 auto; padding:8px 24px 60px; }}
  section {{ margin:26px 0 40px; scroll-margin-top:12px; }}
  h2 {{ font-size:20px; margin:0 0 10px; border-bottom:1px solid var(--line); padding-bottom:6px; }}
  h3 {{ font-size:16px; margin:18px 0 6px; }}
  p, li {{ max-width:78ch; }}
  code {{ font:13px/1.5 ui-monospace, Menlo, monospace; background:#f3ecdd; padding:1px 4px; }}
  pre {{ background:#f6f0e2; padding:12px 14px; overflow-x:auto; border:1px solid var(--line); }}
  pre code {{ background:none; padding:0; font-size:13px; }}
  table {{ border-collapse:collapse; margin:10px 0 16px; font:13px/1.5 ui-monospace, Menlo, monospace; }}
  th, td {{ border-bottom:1px solid var(--line); padding:4px 14px 4px 0; text-align:left; vertical-align:top; }}
  th {{ color:var(--muted); }}
  blockquote {{ margin:10px 0; padding:8px 14px; border-left:3px solid var(--line); color:var(--muted); }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(360px,1fr)); gap:16px; }}
  figure {{ margin:0; background:var(--card); border:1px solid var(--line); padding:10px; }}
  figure svg {{ display:block; width:100%; height:auto; }}
  figcaption {{ font:12px/1.4 ui-monospace, Menlo, monospace; color:var(--muted); padding-top:6px; }}
  .plate {{ max-height:420px; object-fit:contain; }}
  .note {{ background:var(--card); border:1px solid var(--line); padding:10px 14px; max-width:78ch; }}
</style></head><body>
<header>
  <h1>ai-news</h1>
  <p class="sub">curve-lab, for a visiting AI. This one file carries the pack: prose, plots, two
  plates and the code that matters. The repository is the record; this is the way in.</p>
  <nav>{nav}<a href="#plots">Plots</a><a href="#plates">Plates</a></nav>
</header>
<main>
  {''.join(body)}
  <section id="plots"><h2>Plots</h2><div class="grid">{''.join(plots)}</div></section>
  <section id="plates"><h2>Plates</h2><div class="grid">{''.join(plates)}</div></section>
</main>
</body></html>"""
    (OUT / "index.html").write_text(doc)
    return (OUT / "index.html").stat().st_size


# keep the html current whenever the pack is generated
_original_main = main


def main_and_html():
    _original_main()
    size = build_html()
    print(f"ai-news/index.html  {size // 1024} KB")


if __name__ == "__main__":
    main_and_html()
