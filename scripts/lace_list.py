#!/usr/bin/env python3
"""Write the list of curves a nonic can hold, for /lace/.

    .venv/bin/python scripts/lace_list.py

A curve is nonic-able when its printed formula's position degree is 9 or less — the
even–odd split decides it exactly (content degree 4 or less). A least-squares fit of a
higher curve into ten points was measured at 31 % distortion and is not offered.

Each row carries what /lace/ shows: the curve's picture route, its degree, the leg distance
between its two ends, and the 1200 tile already made from it, if any.
"""

from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from curve_lab.split import content_degrees, evaluate, split_formula  # noqa: E402

OUT = ROOT / "workbench" / "lace-list.json"


def main() -> int:
    db = sqlite3.connect(ROOT / "app" / "prisma" / "dev.db")
    db.row_factory = sqlite3.Row
    rows = [
        dict(r)
        for r in db.execute(
            "select uid, name, formula, chosen, importance, params from Note where formula is not null"
        )
    ]
    tiles = {}
    for r in db.execute("select uid, name, params from Note where params like '%nonic%'"):
        params = json.loads(r["params"] or "{}")
        parent = (params.get("nonic") or {}).get("parent") or params.get("parent")
        if parent and (r["name"].endswith("-1200") or r["name"].endswith("-500r")):
            entry = {"uid": r["uid"], "name": r["name"], "regular": r["name"].endswith("-500r")}
            # prefer the regularized tile; the /lace/ page still lists the parent curve
            if parent not in tiles or entry["regular"]:
                tiles[parent] = entry

    out = []
    for r in rows:
        if r["name"].endswith("-1200"):
            continue  # a tile is the product, not a curve to tile
        try:
            d = json.loads(r["formula"])
        except (TypeError, ValueError):
            continue
        plain = d.get("plain") or ""
        if ";" not in plain:
            continue
        a, b = plain.split(";")
        try:
            x, y = split_formula(f"{a};{b}")
        except Exception:  # noqa: BLE001 — an unreadable formula is skipped, not guessed
            continue
        ex, ox, ey, oy = content_degrees(x, y)
        top = max(ex, ox, ey, oy)
        degree = 2 * top + 1 if (ox == top or oy == top) else 2 * top
        if degree > 9:
            continue
        try:
            lab = (json.loads(r["params"] or "{}").get("nonic") or {}).get("points") or None
        except (TypeError, ValueError):
            lab = None
        if lab:
            # a lab record's own ten points, in pad pixels; its formula is in store units
            xs = [p[0] / 72_900 for p in lab]
            ys = [p[1] / 72_900 for p in lab]
        else:
            xs = [float(evaluate(x, i / 200)) for i in range(201)]
            ys = [float(evaluate(y, i / 200)) for i in range(201)]
        out.append(
            {
                "uid": r["uid"],
                "name": r["name"],
                "degree": degree,
                "chosen": bool(r["chosen"]),
                "stars": int(r["importance"] or 0),
                "box": [round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3)],
                "legs": round(abs(xs[-1] - xs[0]), 3),
                "tile": tiles.get(r["uid"]),
                "lab": bool(lab),
            }
        )

    out.sort(key=lambda row: (not row["chosen"], -row["stars"], row["uid"]))
    OUT.write_text(
        json.dumps(
            {
                "format": "curve-lab.lace-list/1",
                "note": "curves a nonic can hold exactly (position degree 9 or less), with their 1200 tiles",
                "count": len(out),
                "curves": out,
            },
            indent=1,
        )
        + "\n"
    )
    print(
        f"{len(out)} nonic-able curves · {sum(1 for row in out if row['tile'])} with a 1200 tile · {OUT}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
