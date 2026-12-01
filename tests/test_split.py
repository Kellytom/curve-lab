"""The even–odd split: a symmetric curve is written in half the variable.

The operator, 2026-12-01: "only logic, no number crunching"; "find the
algorithmic solution, not data points"; "i assume it is better to use nonics
because we can divide them exactly in half".

The claim these tests guard, in exact fractions:

    every polynomial p(t) is  p = E(u) + w·O(u)   with  w = 2t − 1,  u = w²,

and `E` and `odd` have at most half the degree of `p`. A curve mirrored about the
vertical line `x = c` has `E_x` constant and `O_y` zero. Dropping one degree of
`E` (or `odd`) drops two degrees of `p`, which is why the steps go 9 → 7 → 5 → 3.

Nothing here samples a curve: every number is a Fraction and every check is an
equality of coefficients.
"""

from __future__ import annotations

import unittest
from fractions import Fraction as F

# c-0022 wave3, from its printed formula on /plates:
#   x(t) = t
#   y(t) = −5t + 23t² − 36t³ + 18t⁴
WAVE_X = [F(0), F(1)]
WAVE_Y = [F(0), F(-5), F(23), F(-36), F(18)]

# c-0010 m-arch, a curve that is NOT mirrored about a vertical line:
#   x(t) = −8t + 48t² − 352/3t³ + 128t⁴ − 256/5t⁵
#   y(t) = 6t − 16t² + 32/3t³
MARCH_X = [F(0), F(-8), F(48), F(-352, 3), F(128), F(-256, 5)]
MARCH_Y = [F(0), F(6), F(-16), F(32, 3)]


def shift(p: list[F], h: F) -> list[F]:
    """Coefficients of p(t + h), ascending."""
    n = len(p)
    out = [F(0)] * n
    for j, c in enumerate(p):
        if c == 0:
            continue
        # c·(t+h)^j = c·Σ_k C(j,k) t^k h^(j−k)
        binom = F(1)
        for k in range(j + 1):
            out[k] += c * binom * h ** (j - k)
            binom = binom * (j - k) / (k + 1)
    return out


def split(p: list[F]) -> tuple[list[F], list[F]]:
    """p(t) = E(u) + w·O(u) with w = 2t−1, u = w². Returns (E, O)."""
    q = shift(p, F(1, 2))  # t = s + 1/2, so q holds p in powers of s
    even = []
    odd = []
    for k, c in enumerate(q):
        if k % 2 == 0:
            even.append(c / F(4) ** (k // 2))  # s^(2j) = (w/2)^(2j) = u^j/4^j
        else:
            odd.append(c / F(2) ** k)  # s^(2j+1) = w·u^j/2^(2j+1)
    return even, odd


def rebuild(even: list[F], odd: list[F]) -> list[F]:
    """The coefficient list of the even part plus w times the odd part, in t."""
    n = max(2 * (len(even) - 1), 1 + 2 * (len(odd) - 1), 0)
    total = [F(0)] * (n + 1)
    for j, c in enumerate(even):
        total = add(total, shift_power(c, 2 * j))
    for j, c in enumerate(odd):
        total = add(total, shift_power(c, 2 * j + 1))
    return total


def shift_power(c: F, k: int) -> list[F]:
    """c·w^k as a polynomial in t, ascending."""
    out = [F(0)] * (k + 1)
    binom = F(1)
    for i in range(k + 1):
        # w^k = (2t − 1)^k = Σ C(k,i) (2t)^i (−1)^(k−i)
        out[i] = c * binom * F(2) ** i * (F(-1) ** (k - i))
        binom = binom * (k - i) / (i + 1)
    return out


def add(a: list[F], b: list[F]) -> list[F]:
    n = max(len(a), len(b))
    out = [F(0)] * n
    for i in range(n):
        out[i] = (a[i] if i < len(a) else F(0)) + (b[i] if i < len(b) else F(0))
    return out


def mirror_axis(x: list[F], y: list[F]) -> F | None:
    """The line x = c when the curve equals its own mirror image, else None.

    A vertical mirror means x is odd about c (E_x constant) and y is even
    (O_y zero). The two conditions are separate, and a curve can meet one
    without the other: c-0010 has E_x constant and O_y of degree 1.
    """
    ex, _ = split(x)
    _, oy = split(y)
    if degree(ex) == 0 and degree(oy) == -1:
        return ex[0]
    return None


def degree(p: list[F]) -> int:
    for i in range(len(p) - 1, -1, -1):
        if p[i] != 0:
            return i
    return -1


class SplitTest(unittest.TestCase):
    def test_every_polynomial_splits_into_even_and_odd_parts(self):
        for p in (WAVE_X, WAVE_Y, MARCH_X, MARCH_Y):
            E, odd = split(p)
            self.assertEqual(rebuild(E, odd), p)

    def test_the_split_halves_the_degree(self):
        E, odd = split(WAVE_Y)
        self.assertEqual(degree(E), 2)
        self.assertLessEqual(degree(odd), 0)
        self.assertLessEqual(2 * degree(E), degree(WAVE_Y))

    def test_wave3_is_mirrored_about_x_equals_one_half(self):
        """E_x is constant and O_y is zero: the curve is its own mirror image."""
        ex, ox = split(WAVE_X)
        ey, oy = split(WAVE_Y)
        self.assertEqual(degree(ex), 0)
        self.assertEqual(ex, [F(1, 2)])
        self.assertEqual(ox, [F(1, 2)])
        self.assertEqual(degree(oy), -1)
        self.assertEqual(ey, [F(-1, 8), F(-1), F(9, 8)])

    def test_a_curve_that_is_not_mirrored_reports_it(self):
        """c-0010 m-arch must fail the mirror test, so the test can fail."""
        self.assertIsNone(mirror_axis(MARCH_X, MARCH_Y))
        self.assertEqual(mirror_axis(WAVE_X, WAVE_Y), F(1, 2))

    def test_one_step_down_is_one_folded_coefficient_vanishing(self):
        """A curve whose split parts reach degree 3 is a septic AND a nonic."""
        E = [F(1), F(2), F(3), F(4)]
        odd = [F(5), F(6), F(7), F(8)]
        p = rebuild(E, odd)
        self.assertEqual(degree(p), 7)
        pe, po = split(p)
        self.assertEqual((pe, po), (E, odd))


if __name__ == "__main__":
    unittest.main()
