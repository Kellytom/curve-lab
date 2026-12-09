# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
"""The named curves found in the septic sandbox, with their exact metrics.

    .venv/bin/python scripts/septic_curves.py

Writes workbench/septic-curves.json, which the sandbox injects as the seed
for its saved-curves row.  A curve is the eight speed numbers; everything
else - bend, pitch, inflection, closest, degree - is computed here.
"""

from __future__ import annotations

import json
from fractions import Fraction
from pathlib import Path

import ph_quintic_metrics as M

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "workbench" / "septic-curves.json"

# The low-pitch form. Scaling all eight speeds by one number leaves bend and
# inflection alone (both are ratios) and scales `closest` with the size, so the
# same shape can be written on a coarser grid. Pitch is the lcm of the
# integrated coefficients' denominators, so the scale that minimises it is a
# question of decimals, not of shape. Candidates are terminating decimals only,
# so every low speed is exactly the number written in the file.
SCALES = [Fraction(1, 10), Fraction(1, 5), Fraction(1, 4), Fraction(1, 2),
          Fraction(1), Fraction(2), Fraction(3), Fraction(4),
          Fraction(5), Fraction(8), Fraction(10), Fraction(20)]

# The heart is a recognised figure, not a raw w: its decimals are the accepted
# statement of it, so it keeps no low-pitch form. (The operator's call.)
LOW_EXEMPT = {"half-heart"}


def low_form(speed_x, speed_y):
    """The same shape at the coarsest pitch among the candidate scales."""
    best = None
    for scale in SCALES:
        tx = [round(float(Fraction(v) * scale), 6) for v in speed_x]
        ty = [round(float(Fraction(v) * scale), 6) for v in speed_y]
        pitch = M.pitch(tx, ty)
        key = (pitch, max(abs(v) for v in tx + ty), abs(float(scale) - 1))
        if best is None or key < best[0]:
            best = (key, tx, ty, pitch)
    _, tx, ty, pitch = best
    return {
        "speedXLow": tx,
        "speedYLow": ty,
        "pitchLow": pitch,
        "closestLow": round(M.closest(tx, ty), 3),
    }

# name, speed x (four), speed y (four)
#
# The first four were shaped by hand in panel B.  The rest are promoted from
# gallery D (`workbench/septic-samples.json`), one per measured signature, so
# the gallery has a stable name to click instead of eight numbers to retype:
#
#   small-loop     the smallest speeds in the gallery that close a loop
#   tight-loop     the tightest self-approach in the gallery (closest 0.197)
#   shallow-turn   the smallest bend in the gallery (1.498), a 180 degree turn
#   narrow-arch    heading +90 to -90 with x returning to its start: an arch
#   vertical-s     heading -90 to +90: the S read as a vertical stroke
#   tight-hook     the largest bend in the gallery (2.575)
#   straight-start x'(t) = (1, 0, 0, 0), so x is exactly t, then y dives
#   long-sweep     the widest reach in the gallery (4.35 by 5.00)
#
# Every promoted curve keeps its gallery speed numbers unchanged; the test
# `test_the_promoted_curves_keep_their_gallery_numbers` holds that.
CURVES = [
    ("half-heart", (1.95, 4.85, 6.45, -16), (2.0, -4.95, 5.05, 5.25)),
    ("flourish-a", (1.95, 4.4, 6.45, -16), (2.0, -8.0, 4.95, 5.2)),
    ("flourish-b", (2.05, 4.4, 5.75, -16), (1.75, -7.85, 5.15, 8.5)),
    ("lazy-s-2", (2, -3, 3, 0.5), (2, -12, 12, -0.5)),
    ("small-loop", (1, -1, 0, 0), (0, -1, 1, 1)),
    ("tight-loop", (1, -1, -1, 1), (0, -1, 1, 1)),
    ("shallow-turn", (1, 0, -1, 0), (0, -1, 1, 1)),
    ("narrow-arch", (1, -2, 2, 0), (1, -1, 2, -3)),
    ("vertical-s", (1, 0, 2, 0), (-1, -1, 3, 2)),
    ("tight-hook", (1, -2, 2, 1), (1, 0, -2, 0)),
    ("straight-start", (1, 0, 0, 0), (0, 1, -2, -2)),
    ("long-sweep", (3, -1, 1, -1), (2, 0, -3, -3)),
    # the classic: all eight speeds integers, and the position controls are
    # integers at 105 (170.333 -> 17885, 0.571 -> 60). bend 3.011, pitch 105.
    ("integer-105", (2, -5, 6, 0), (4, -20, 20, -2)),
    # its sibling: integer speeds, integer controls at 70, bend 1.290 (the
    # shallowest S in the set). 1.143 -> 80 at 70.
    ("integer-70", (2, -3, 3, 3), (2, -12, 12, 1)),
    # the double loop: two self-crossings, measured by segment test at 1200
    # samples, at (-0.07, 0.21) and (-2.71, -1.68). bend 3.446, pitch 210.
    ("double-loop", (2, -5, 6, 1), (3, -26, 23, 5)),
    # the operator's classic, cleaned to integers: one crossing at (-0.56, 0.93),
    # bend 4.163, controls integer at 105.
    ("loop-105", (2, -5, 6, 1), (4, -22, 22, -2)),
    # H: the operator's name. Two crossings at (-0.80, 1.35) and (-1.20, 0.79),
    # the double-loop family; bend 4.501, controls integer at 420.
    ("H", (2.5, -5, 5, 1), (5, -28, 22, 6)),
    # G: the operator's name. One crossing at (-5.90, 3.96), the widest reach in
    # the set (13.3 by 12.6); bend 4.585, controls integer at 420.
    ("G", (2.5, -8, 15, 1), (10, -55, 51, 2)),
    # G-clef: the quintic lift at openness 0.35. One crossing at (-0.55, 0.91),
    # bend 2.855, controls integer at 105, x of degree 6.
    ("G-clef", (2, -5, 6, 1), (4, -22, 22, -1)),
    # drop: the operator's name. Nearly closed (open 0.070), so bend 14.24, the
    # second highest in the set; no crossing; controls integer at 420.
    ("drop", (2, -5, 8, 0.5), (2, -25, 28, 0)),
    # Cap-C: the operator's name (was C, which collided with panel C). A wide
    # open sweep, no crossing, no inflection; bend 1.692, pitch 7 (the smallest
    # in the set); x starts at speed 0.
    ("Cap-C", (0, -30, 30, -30), (30, -30, 30, -30)),
    # drop-2: the operator's name. Nearly closed without crossing itself
    # (open 0.0056, arc 574, chord 3.2), so the highest bend in the set, 177.4.
    ("drop-2", (0, -30, 25, -30), (30, -40, 28, -40)),
    # double-knot: the operator's name. Two crossings at (0.11, 0.56) and
    # (0.06, 0.59) - a knot, not a loop; the speed path comes within 0.696 of
    # the origin, so the curve is tight (0.38 by 0.73); pitch 280.
    ("double-knot", (2, -6, 3, 0.25), (2, -12, 12, 0.25)),
    # heart-2: the operator's name. One tall open sweep, no crossing (6.97 by
    # 10.07), inflection 0.376, controls integer at 210; the sibling of the
    # hand-shaped half-heart, not a copy of it.
    ("heart-2", (2, 5, 6, -15), (2, -5, 5, 5)),
    # fish-1: the operator's name. One crossing at (-307.9, 160.6); a big sweep
    # (700 by 496, arc 1721) on a small pitch, 21.
    ("fish-1", (15, -50, 15, -50), (50, -50, 15, -50)),
    # cap-T: the operator's name. One crossing at (61.6, 1199.1); the tallest
    # extent in the set (1040 by 1468, arc 2786); the inflection is exactly at
    # t = 0, so the curve leaves the origin straight; pitch 21.
    ("cap-T", (50, -50, 50, -50), (50, -50, 0, -100)),
    # lower-pitch-h2: the operator's name. The sibling of H at a tenth of its
    # pitch (42 against 420); two crossings at (-0.51, 0.90) and (-1.35, 0.17).
    ("lower-pitch-h2", (2, -5, 5, 0.5), (4, -25, 25, -0.5)),
]


def record(name, speed_x, speed_y):
    metrics = M.metrics(speed_x, speed_y)
    x, y = M.curve_polynomials(speed_x, speed_y)
    degree_x = max((k for k, c in enumerate(x) if c), default=0)
    degree_y = max((k for k, c in enumerate(y) if c), default=0)
    return {
        "name": name,
        "speedX": list(speed_x),
        "speedY": list(speed_y),
        "bend": round(metrics["bend"], 3),
        "pitch": metrics["pitch"],
        "inflection": None if metrics["inflection"] is None else round(metrics["inflection"], 3),
        "closest": round(metrics["closest"], 3),
        "degree": [degree_x, degree_y],
        **({} if name in LOW_EXEMPT else low_form(speed_x, speed_y)),
    }


def build():
    return {"format": "curve-lab.septic-curves/1",
            "title": "named curves from the septic sandbox",
            "curves": [record(*curve) for curve in CURVES]}


def main():
    document = build()
    OUT.write_text(json.dumps(document, indent=2) + "\n")
    for curve in document["curves"]:
        low = f"  low pitch {curve['pitchLow']:,}" if "pitchLow" in curve else "  no low form"
        print(f"{curve['name']:16s} bend {curve['bend']:.3f}  pitch {curve['pitch']:,}"
              f"{low}  degree {curve['degree']}")


if __name__ == "__main__":
    main()
