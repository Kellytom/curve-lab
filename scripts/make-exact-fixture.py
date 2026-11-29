"""Build the cross-language rational fixture, and prove it with Python's Fraction.

    .venv/bin/python scripts/make-exact-fixture.py          # write the fixture
    .venv/bin/python scripts/make-exact-fixture.py --check  # verify it is current

Two implementations of the same rational arithmetic exist on purpose: `fractions.
Fraction` in Python and `workbench/exact.js` in JavaScript. They must agree, or one
of them is wrong and nobody notices. This file writes a fixed, seeded table of sums,
products and quotients; `tests/js/exact.test.ts` checks the JavaScript against the
same table, and `tests/test_exact_parity.py` checks that the table itself is what
Fraction produces.

A fixture is used rather than a shared random seed because JavaScript and Python do
not share a random number generator, and a test that cannot be reproduced is not a
test.
"""

from __future__ import annotations

import json
import random
import sys
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tests" / "fixtures" / "exact-parity.json"
COUNT = 200


def build() -> list[dict[str, str]]:
    rng = random.Random(20261128)
    rows: list[dict[str, str]] = []
    for _ in range(COUNT):
        a = Fraction(rng.randint(-999, 999), rng.randint(1, 999))
        b = Fraction(rng.randint(-999, 999), rng.randint(1, 999))
        if b == 0:
            b = Fraction(1, 7)
        rows.append(
            {
                "a": f"{a.numerator}/{a.denominator}",
                "b": f"{b.numerator}/{b.denominator}",
                "sum": f"{(a + b).numerator}/{(a + b).denominator}",
                "difference": f"{(a - b).numerator}/{(a - b).denominator}",
                "product": f"{(a * b).numerator}/{(a * b).denominator}",
                "quotient": f"{(a / b).numerator}/{(a / b).denominator}",
            }
        )
    return rows


def main(argv: list[str]) -> int:
    rows = build()
    text = json.dumps({"seed": 20261128, "count": COUNT, "rows": rows}, indent=1) + "\n"
    if "--check" in argv:
        if not OUT.exists():
            print(f"missing {OUT}; run without --check")
            return 1
        if OUT.read_text() != text:
            print("the fixture is stale; run without --check")
            return 1
        print(f"fixture is current: {COUNT} rows")
        return 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text)
    print(f"wrote {OUT} ({COUNT} rows)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
