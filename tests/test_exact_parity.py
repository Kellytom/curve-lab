"""The Python half of the rational parity check.

A fixture of 200 seeded pairs lives in `tests/fixtures/exact-parity.json`. The
JavaScript test (`tests/js/exact.test.ts`) checks `workbench/exact.js` against it;
this file checks that the fixture itself is what `fractions.Fraction` produces, and
that it has not gone stale against its generator.

Two implementations that must agree is how a drift gets caught. A fixture that
nothing verifies is a wish.
"""

from __future__ import annotations

import json
import subprocess
import sys
import unittest
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / "tests" / "fixtures" / "exact-parity.json"


class ExactParityTest(unittest.TestCase):
    def setUp(self) -> None:
        self.assertTrue(FIXTURE.exists(), "run scripts/make-exact-fixture.py")
        self.data = json.loads(FIXTURE.read_text())

    def test_the_fixture_is_current(self) -> None:
        run = subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "make-exact-fixture.py"), "--check"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(0, run.returncode, run.stdout + run.stderr)

    def test_two_hundred_pairs(self) -> None:
        self.assertEqual(200, self.data["count"])
        self.assertEqual(200, len(self.data["rows"]))

    def test_every_row_is_what_fraction_produces(self) -> None:
        for row in self.data["rows"]:
            a = Fraction(row["a"])
            b = Fraction(row["b"])
            self.assertEqual(row["sum"], f"{(a + b).numerator}/{(a + b).denominator}", f"{row['a']} + {row['b']}")
            self.assertEqual(
                row["difference"],
                f"{(a - b).numerator}/{(a - b).denominator}",
                f"{row['a']} - {row['b']}",
            )
            self.assertEqual(
                row["product"],
                f"{(a * b).numerator}/{(a * b).denominator}",
                f"{row['a']} * {row['b']}",
            )
            self.assertEqual(
                row["quotient"],
                f"{(a / b).numerator}/{(a / b).denominator}",
                f"{row['a']} / {row['b']}",
            )

    def test_the_string_form_round_trips(self) -> None:
        for row in self.data["rows"][:20]:
            a = Fraction(row["a"])
            again = Fraction(f"{a.numerator}/{a.denominator}")
            self.assertEqual(a, again)


if __name__ == "__main__":
    unittest.main()
