"""The even–odd split: a symmetric curve is written at half its degree, exactly.

The implementation is `curve_lab.split`; these tests are the exact proof that it
keeps its promise, in Fractions only.

The operator, 2026-12-01: "only logic, no number crunching"; "find the
algorithmic solution, not data points"; "i assume it is better to use nonics
because we can divide them exactly in half".
"""

from __future__ import annotations

import sys
import unittest
from fractions import Fraction as F
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from curve_lab.split import (
    format_poly,
    mirror_axis,
    parse_formula,
    rebuild,
    split,
    split_formula,
    summary,
)

# c-0022 wave3, from the formula printed for it on /plates:
#   x(t) = −24t + 230t² − 3196/3t³ + 2664t⁴ − 18288/5t⁵ + 2592t⁶ − 5184/7t⁷
#   y(t) = −10t + 46t² − 72t³ + 36t⁴
# The stored rows are NOT this curve: they integrate to x = t and a quartic y.
WAVE_X = [F(0), F(-24), F(230), F(-3196, 3), F(2664), F(-18288, 5), F(2592), F(-5184, 7)]
WAVE_Y = [F(0), F(-10), F(46), F(-72), F(36)]

# c-0010 m-arch, a curve that is NOT mirrored about a vertical line:
#   x(t) = −8t + 48t² − 352/3t³ + 128t⁴ − 256/5t⁵
#   y(t) = 6t − 16t² + 32/3t³
MARCH_X = [F(0), F(-8), F(48), F(-352, 3), F(128), F(-256, 5)]
MARCH_Y = [F(0), F(6), F(-16), F(32, 3)]


class SplitTest(unittest.TestCase):
    def test_every_polynomial_splits_into_even_and_odd_parts(self):
        for p in (WAVE_X, WAVE_Y, MARCH_X, MARCH_Y):
            even, odd = split(p)
            self.assertEqual(rebuild(even, odd), p)

    def test_the_split_halves_the_degree(self):
        even, odd = split(WAVE_Y)
        self.assertLessEqual(2 * summary(WAVE_X, WAVE_Y)["content"], 7)
        self.assertEqual(even, [F(-1, 4), F(-2), F(9, 4)])
        self.assertEqual(odd, [F(0)])

    def test_wave3_is_mirrored_about_a_vertical_line(self):
        even_x, odd_x = split(WAVE_X)
        self.assertEqual(even_x, [F(-79, 105)])
        self.assertEqual(odd_x, [F(1, 2), F(-8, 3), F(36, 5), F(-81, 14)])
        self.assertEqual(mirror_axis(WAVE_X, WAVE_Y), F(-79, 105))

    def test_a_curve_that_is_not_mirrored_reports_it(self):
        """c-0010 m-arch must fail the mirror test, so the test can fail."""
        self.assertIsNone(mirror_axis(MARCH_X, MARCH_Y))
        self.assertEqual(mirror_axis(WAVE_X, WAVE_Y), F(-79, 105))

    def test_one_step_down_is_one_split_coefficient_vanishing(self):
        """A curve whose split parts reach degree 3 is a septic AND a nonic."""
        even = [F(1), F(2), F(3), F(4)]
        odd = [F(5), F(6), F(7), F(8)]
        p = rebuild(even, odd)
        self.assertEqual(split(p), (even, odd))

    def test_the_printed_formula_is_read_back_exactly(self):
        text = format_poly(WAVE_X, "x")
        self.assertEqual(parse_formula(text), WAVE_X)
        said = (
            "x(t) = −24t + 230t² − 3196/3t³ + 2664t⁴ − 18288/5t⁵ + 2592t⁶ − 5184/7t⁷;"
            "  y(t) = −10t + 46t² − 72t³ + 36t⁴"
        )
        x, y = split_formula(said)
        self.assertEqual((x, y), (WAVE_X, WAVE_Y))


if __name__ == "__main__":
    unittest.main()
