# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
"""Pick ten catalogued curves for the operator to grade — the saved list, not the finder.

Operator, 2026-11-30: "i dont care about the curve finder as it is set. i care about the
many high rated curve we laboriously catalogued over weeks; those are often 5,7,9 degree."

So the source is `workbench/operator-list.json` — the 179 curves saved through `/names`
over weeks — not `ph_finder.py`. A curve's degree here is the degree of its stored speed
polynomial: 6 coefficients means degree 5, 8 means 7, 10 means 9.

Ten curves: four of degree 5, five of degree 7, one of degree 9 (only one is catalogued).
Within a degree the cusped ones come first, because that is the operator's own definition
of interesting: most loops, most cusps, tight beside easy.

    .venv/bin/python scripts/grade_set.py
    .venv/bin/python scripts/grade_set.py --per-degree 3
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from curve_lab.features import features  # noqa: E402

SOURCE = ROOT / "workbench" / "operator-list.json"
OUT = ROOT / "workbench" / "grade-set.json"
WANTED = {5: 4, 7: 5, 9: 1}  # degree -> how many, ten in total


def integrate(poly: list[float]) -> list[float]:
    """A speed polynomial becomes a position polynomial; the constant is dropped."""
    return [0.0] + [float(c) / (i + 1) for i, c in enumerate(poly)]


def path_d(x: list[float], y: list[float], steps: int = 120) -> str:
    """A smooth path: Catmull-Rom through the stations, written as cubic Béziers."""
    pts = []
    for i in range(steps + 1):
        t = i / steps
        px = sum(c * t**k for k, c in enumerate(x))
        py = sum(c * t**k for k, c in enumerate(y))
        pts.append((px, py))
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, y0 = min(xs), min(ys)
    span = max(max(xs) - x0, max(ys) - y0) or 1.0
    scale = 100.0 / span
    pts = [((px - x0) * scale, (py - y0) * scale) for px, py in pts]
    d = [f"M {pts[0][0]:.2f} {pts[0][1]:.2f}"]
    for i in range(len(pts) - 1):
        p0 = pts[i - 1] if i > 0 else pts[i]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[i + 2] if i + 2 < len(pts) else pts[i + 1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d.append(f"C {c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {p2[0]:.2f} {p2[1]:.2f}")
    return " ".join(d)


def measure(row: dict) -> dict | None:
    sx, sy = row.get("speedX"), row.get("speedY")
    if not isinstance(sx, list) or not isinstance(sy, list) or not sx or not sy:
        return None
    if len(sx) != len(sy):
        return None
    x, y = integrate(sx), integrate(sy)
    f = features(x, y)
    return {
        "name": row.get("name") or "unnamed",
        "degree": len(sx) - 1,
        "cusps": len(f["cusps"]),
        "loops": f["crossing_pairs"],
        "inflections": f["inflections"],
        "grid": f["grid"],
        "symmetric": f["symmetric"],
        "bend": f["bend"],
        "d": path_d(x, y),
    }


def main(argv: list[str]) -> int:
    per_degree = int(argv[argv.index("--per-degree") + 1]) if "--per-degree" in argv else None
    wanted = {
        degree: (per_degree if per_degree is not None else count)
        for degree, count in WANTED.items()
    }
    saved = json.loads(SOURCE.read_text(encoding="utf-8"))["saved"]
    by_degree: dict[int, list[dict]] = {}
    for row in saved:
        measured = measure(row)
        if measured is None:
            continue
        by_degree.setdefault(measured["degree"], []).append(measured)
    chosen = []
    for degree, count in wanted.items():
        group = sorted(
            by_degree.get(degree, []), key=lambda r: (-r["cusps"], -r["loops"], r["grid"])
        )
        chosen.extend(group[:count])
    OUT.write_text(
        json.dumps(
            {
                "format": "curve-lab.grade-set/1",
                "note": "Ten catalogued curves from workbench/operator-list.json, "
                "degrees 5, 7 and 9, cusps first within each degree. "
                "Measured with curve_lab/features.py.",
                "curves": chosen,
            },
            indent=1,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )
    for row in chosen:
        print(
            f"deg {row['degree']}  cusps {row['cusps']:2}  loops {row['loops']:2}  "
            f"grid {row['grid']:5}  {row['name'][:44]}"
        )
    print(f"wrote {OUT.relative_to(ROOT)} with {len(chosen)} curves")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
