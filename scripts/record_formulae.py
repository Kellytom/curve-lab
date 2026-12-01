#!/usr/bin/env python3
"""Record every curve in the database: the printed formula, the centred one, the offset.

The operator, 2026-12-01: "do best practice, record everything, including of course the
old formula and the new formula ... the database is our friend."

So one row per curve carries, as exact fraction text:

    formula  JSON: {format, plain, centred, offset, source}
    originX, originY   x(0), y(0), which places the curve
    midX, midY         x(1/2), y(1/2): the offset that centres the curve

`plain` is the formula printed on /plates; `centred` is the same curve with its middle at
the origin; adding `offset` back to `centred` gives `plain` exactly. Neither replaces the
other, and the origin is never left out.

    python scripts/record_formulae.py            # write the rows, print the count
    python scripts/record_formulae.py --check    # verify the rows against the file
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILE = ROOT / "workbench" / "picks-formulae.json"
DB = ROOT / "app" / "prisma" / "dev.db"


def rows() -> list[dict]:
    data = json.loads(FILE.read_text())
    return [one for one in data["curves"] if one.get("printed")]


def formula_text(one: dict) -> str:
    return json.dumps(
        {
            "format": "curve-lab.formula/1",
            "plain": one["printed"],
            "centred": one["centred_text"],
            "offset": one["mid"],
            "origin": one["origin"],
            "source": "printed on /plates",
        },
        ensure_ascii=False,
    )


def write() -> int:
    db = sqlite3.connect(DB)
    db.execute("PRAGMA foreign_keys = ON")
    count = 0
    skipped = []
    for one in rows():
        uid = one["uid"]
        if not db.execute("select 1 from Curve where uid = ?", (uid,)).fetchone():
            skipped.append(uid)
            continue
        db.execute(
            """
            insert into Note (uid, name, formula, originX, originY, midX, midY, updatedAt)
            values (?, ?, ?, ?, ?, ?, ?, datetime('now'))
            on conflict(uid) do update set
              formula = excluded.formula,
              originX = excluded.originX,
              originY = excluded.originY,
              midX    = excluded.midX,
              midY    = excluded.midY,
              updatedAt = datetime('now')
            """,
            (
                uid,
                one.get("name"),
                formula_text(one),
                one["origin"][0],
                one["origin"][1],
                one["mid"][0],
                one["mid"][1],
            ),
        )
        count += 1
    db.commit()
    print(f"{count} curve(s) recorded")
    if skipped:
        print(f"{len(skipped)} not in the collection: {', '.join(skipped[:6])}")
    return 0


def check() -> int:
    db = sqlite3.connect(DB)
    bad = []
    for one in rows():
        row = db.execute(
            "select formula, midX, midY, originX, originY from Note where uid = ?", (one["uid"],)
        ).fetchone()
        if row is None:
            bad.append(f"{one['uid']}: no Note row")
            continue
        formula, mid_x, mid_y, origin_x, origin_y = row
        if not formula:
            bad.append(f"{one['uid']}: no formula recorded")
            continue
        recorded = json.loads(formula)
        if recorded.get("plain") != one["printed"]:
            bad.append(f"{one['uid']}: plain formula differs from the file")
        if recorded.get("centred") != one["centred_text"]:
            bad.append(f"{one['uid']}: centred formula differs from the file")
        if [mid_x, mid_y] != one["mid"]:
            bad.append(f"{one['uid']}: offset differs: {mid_x},{mid_y} vs {one['mid']}")
        if [origin_x, origin_y] != one["origin"]:
            bad.append(f"{one['uid']}: origin differs: {origin_x},{origin_y} vs {one['origin']}")
    if bad:
        print("\n".join(bad[:20]))
        print(f"{len(bad)} disagreement(s)")
        return 1
    print(
        f"ok: {len(rows())} curve(s) in the database match the file, both formulae and the offset"
    )
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", action="store_true", help="verify the rows against the file")
    args = ap.parse_args(argv)
    return check() if args.check else write()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
