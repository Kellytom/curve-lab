"""Both formulae are recorded, and they are the same curve.

The operator, 2026-12-01: "do best practice, record everything, including of course
the old formula and the new formula ... the database is our friend."

The centring is a change of view: the centred formula plus the offset is the printed
formula, coefficient for coefficient. These tests check that identity in exact
fractions, and check that the database row and the generated file agree.
"""

from __future__ import annotations

import json
import subprocess
import sys
import unittest
from fractions import Fraction as F
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from curve_lab.split import parse_formula, split_formula  # noqa: E402

FILE = ROOT / "workbench" / "picks-formulae.json"


def curves() -> list[dict]:
    return json.loads(FILE.read_text())["curves"]


class FormulaRecordTest(unittest.TestCase):
    def test_every_curve_records_both_formulae_and_the_offset(self):
        for one in curves():
            self.assertTrue(one.get("printed"), f"{one['uid']} has no printed formula")
            self.assertTrue(one.get("centred_text"), f"{one['uid']} has no centred formula")
            self.assertEqual(len(one.get("mid") or []), 2, f"{one['uid']} has no offset")
            self.assertEqual(len(one.get("origin") or []), 2, f"{one['uid']} has no origin")

    def test_the_centred_formula_plus_the_offset_is_the_printed_formula(self):
        for one in curves():
            plain_x, plain_y = split_formula(one["printed"])
            centred_x, centred_y = split_formula(one["centred_text"])
            offset_x = parse_formula(one["mid"][0])
            offset_y = parse_formula(one["mid"][1])
            shifted_x = list(centred_x)
            shifted_y = list(centred_y)
            shifted_x[0] += offset_x[0]
            shifted_y[0] += offset_y[0]
            self.assertEqual(shifted_x, plain_x, f"{one['uid']} x")
            self.assertEqual(shifted_y, plain_y, f"{one['uid']} y")

    def test_the_offset_is_the_midpoint(self):
        from curve_lab.split import evaluate

        for one in curves():
            x, y = split_formula(one["printed"])
            self.assertEqual(evaluate(x, F(1, 2)), parse_formula(one["mid"][0])[0])
            self.assertEqual(evaluate(y, F(1, 2)), parse_formula(one["mid"][1])[0])

    def test_the_database_matches_the_file(self):
        result = subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "record_formulae.py"), "--check"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
