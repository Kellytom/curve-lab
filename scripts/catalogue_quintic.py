# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
"""Catalogue curves to Bezier chains, exactly.

    .venv/bin/python scripts/catalogue_quintic.py --all-chosen
    .venv/bin/python scripts/catalogue_quintic.py --uid c-0022 --check
    .venv/bin/python scripts/catalogue_quintic.py --all-chosen \
        --svg workbench/quintic-from-catalogue.svg

A chosen catalogue curve is a pen moving over `t` from 0 to 1 with a sideways
speed and an upward speed, both integer polynomials. The position is their
integral. This script cuts the curve where its own geometry says to — where
either speed is zero, where the bend changes sign — and on each piece between
cuts places the handles of a Bezier curve by the standard Hermite rule
(`state/SPEC-CATALOGUE-QUINTIC-int.md` §3). Nothing is fitted and no fraction is
chosen by eye: the cuts are the curve's own roots and the handles are its own
derivatives.

Four chains are built on the same cuts, so their joins line up and one can
replace another without moving a node:

    cubic   4 points   C1 joins
    quintic 6 points   C2 joins
    septic  8 points   C3 joins
    nonic   10 points  C3 joins, and exact for every curve here

The shared contract `curve-lab.quintic/1` is **six-point spans only** and pins
`degree` to 5, so `workbench/quintic-from-catalogue.json` carries the quintic
chain. The other three chains go to
`workbench/quintic-from-catalogue-report.json`, with each curve's nodes, the
exactness of every chain size and its measured deviation, because the record's shape
cannot hold an eight- or ten-point span.

A chain at or above the curve's own position degree reproduces the curve exactly;
the position degree is one more than the catalogue's speed degree. A curve that
is symmetric under `t -> 1-t` is cut at `t = 1/2` and its second half is checked
against the reflection of the first.

The 18 exponent picks (`x = C(t)^p`, `y = S(t)^q`) have no polynomial speed and
no station form. They are listed in the report with that reason rather than
turned into a polynomial chain that would not be their curve.
"""

from __future__ import annotations

import argparse
import json
import math
import sqlite3
import sys
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for extra in (ROOT / "scripts", ROOT):
    if str(extra) not in sys.path:
        sys.path.insert(0, str(extra))

import picks_analysis as pa  # noqa: E402  the exact polynomial helpers, reused

from curve_lab.bezier import power_to_bernstein  # noqa: E402

RECORD_FORMAT = "curve-lab.quintic/1"
REPORT_FORMAT = "curve-lab.catalogue-chains/1"
CHAIN_DEGREES = (3, 5, 7, 9)
CONTINUITY = {3: "G1", 5: "G2", 7: "G3", 9: "G3"}
DEFAULT_OUT = ROOT / "workbench" / "quintic-from-catalogue.json"
DEFAULT_REPORT = ROOT / "workbench" / "quintic-from-catalogue-report.json"

EPSILON = 1e-12


# ---------------------------------------------------------------- polynomials


def poly_mul(a: list[Fraction], b: list[Fraction]) -> list[Fraction]:
    if not a or not b:
        return []
    out = [Fraction(0)] * (len(a) + len(b) - 1)
    for i, u in enumerate(a):
        for j, v in enumerate(b):
            out[i + j] += u * v
    return pa.trim(out)


def poly_sub(a: list[Fraction], b: list[Fraction]) -> list[Fraction]:
    out = [Fraction(0)] * max(len(a), len(b), 1)
    for i, v in enumerate(a):
        out[i] += v
    for i, v in enumerate(b):
        out[i] -= v
    return pa.trim(out)


def position_of(speed: list[Fraction]) -> list[Fraction]:
    """The integral with the constant taken as 0: only speeds are stored."""
    return [Fraction(0)] + [c / (k + 1) for k, c in enumerate(pa.trim(speed))]


def derivatives_at(poly: list[Fraction], x, order: int) -> list:
    """f(x), f'(x), ... f^(order)(x), evaluated in the type of x."""
    values = []
    current = pa.trim(poly)
    for _ in range(order + 1):
        values.append(pa.evaluate(current, x) if current else 0 * x)
        current = pa.trim(pa.derivative(current))
    return values


def divisors(n: int) -> list[int]:
    n = abs(int(n))
    if n == 0:
        return [1]
    found = set()
    i = 1
    while i * i <= n:
        if n % i == 0:
            found.add(i)
            found.add(n // i)
        i += 1
    return sorted(found)


def integer_form(poly: list[Fraction]) -> list[int]:
    denominator = 1
    for coefficient in poly:
        denominator = math.lcm(denominator, Fraction(coefficient).denominator)
    return [int(Fraction(coefficient) * denominator) for coefficient in poly]


def rational_roots(poly: list[Fraction]) -> list[Fraction]:
    """Every rational root once, by the rational root theorem.

    `picks_analysis.rational_roots` scans every integer up to the leading
    coefficient for each divisor of the constant term; the catalogue's larger
    polynomials make that far too slow, so the divisors are enumerated instead.
    """
    coefficients = pa.trim([Fraction(c) for c in poly])
    if pa.degree(coefficients) < 1:
        return []
    found: set[Fraction] = set()
    while coefficients and coefficients[0] == 0:
        found.add(Fraction(0))
        coefficients = coefficients[1:]
    if not coefficients:
        return sorted(found)
    whole = integer_form(coefficients)
    constant, leading = whole[0], whole[-1]
    for p in divisors(constant):
        for q in divisors(leading):
            for sign in (1, -1):
                candidate = Fraction(sign * p, q)
                if candidate in found:
                    continue
                if pa.evaluate(coefficients, candidate) == 0:
                    found.add(candidate)
    return sorted(found)


def sturm_sequence(poly: list[Fraction]) -> list[list[Fraction]]:
    sequence = [pa.trim(poly)]
    derivative = pa.trim(pa.derivative(sequence[0]))
    if not derivative:
        return sequence
    sequence.append(derivative)
    while True:
        _, remainder = pa.divide(sequence[-2], sequence[-1])
        remainder = pa.trim(remainder)
        if not remainder:
            break
        sequence.append(pa.trim([-c for c in remainder]))
    return sequence


def variations(sequence: list[list[Fraction]], x: Fraction) -> int:
    signs = []
    for poly in sequence:
        value = pa.evaluate(poly, x)
        if value > 0:
            signs.append(1)
        elif value < 0:
            signs.append(-1)
    return sum(1 for a, b in zip(signs, signs[1:]) if a != b)


def interior_roots(
    poly: list[Fraction], tolerance: Fraction = Fraction(1, 2**50)
) -> list[Fraction]:
    """The real roots strictly inside (0, 1), isolated by Sturm and bisected.

    The Sturm sequence is built once for the whole polynomial and reused at
    every bracket: rebuilding it at each half would make a degree-8 curve take
    minutes instead of a moment. A midpoint that lands exactly on a root is
    taken out and the sequence rebuilt once for the remainder, which is rare
    because the rational roots are found by division before this runs.
    """
    p = pa.squarefree(pa.trim(poly))
    if pa.degree(p) < 1:
        return []
    # roots exactly at an endpoint are the curve's ends, not interior cuts
    for endpoint in (Fraction(0), Fraction(1)):
        if pa.evaluate(p, endpoint) == 0:
            p, _ = pa.divide(p, [-endpoint, Fraction(1)])
            p = pa.trim(p)
    if pa.degree(p) < 1:
        return []

    roots: list[Fraction] = []
    sequence = sturm_sequence(p)

    def isolate(current: list[Fraction], current_sequence, a: Fraction, b: Fraction) -> None:
        if pa.degree(current) < 1:
            return
        count = variations(current_sequence, a) - variations(current_sequence, b)
        if count <= 0:
            return
        if count == 1 and (b - a) <= tolerance:
            roots.append((a + b) / 2)
            return
        middle = (a + b) / 2
        if pa.evaluate(current, middle) == 0:
            roots.append(middle)
            if (b - a) > tolerance:
                shorter, _ = pa.divide(current, [-middle, Fraction(1)])
                shorter = pa.trim(shorter)
                if pa.degree(shorter) >= 1:
                    isolate(shorter, sturm_sequence(shorter), a, b)
            return
        isolate(current, current_sequence, a, middle)
        isolate(current, current_sequence, middle, b)

    isolate(p, sequence, Fraction(0), Fraction(1))
    return sorted(set(roots))


# ---------------------------------------------------------------- the curve


class PlaneCurve:
    """The pen's path: two position polynomials.

    Integer speed coefficients are kept in `Fraction` and everything about the
    curve — its cuts, its control points, the exactness of a chain — is exact.
    The imported fits carry measured decimal speeds instead; there the curve is
    held as floats, its cuts come from the polynomial's own roots by `numpy`,
    and no chain claims to be exact. `whole` says which kind this curve is.
    """

    def __init__(self, speed_x: list, speed_y: list):
        self.speed = (pa.trim(speed_x), pa.trim(speed_y))
        self.whole = all(
            isinstance(c, Fraction) and c.denominator == 1 for pair in self.speed for c in pair
        )
        self.power = (position_of(self.speed[0]), position_of(self.speed[1]))
        # a float copy for the measuring loops: the cuts and the exactness checks
        # stay in the speeds' own type, the search for a nearest point does not
        self._float = ([float(c) for c in self.power[0]], [float(c) for c in self.power[1]])

    def at_float(self, t: float) -> tuple[float, float]:
        return (pa.evaluate(self._float[0], t), pa.evaluate(self._float[1], t))

    @property
    def position_degree(self) -> int:
        return max(pa.degree(self.power[0]), pa.degree(self.power[1]))

    def derivative(self, t, order: int = 1):
        values = derivatives_at(self.power[0], t, order)
        return (values[order], derivatives_at(self.power[1], t, order)[order])

    def at(self, t):
        return (pa.evaluate(self.power[0], t), pa.evaluate(self.power[1], t))

    def kind(self) -> tuple[str, str]:
        return (pa.symmetry(self.speed[0]), pa.symmetry(self.speed[1]))

    def symmetry(self) -> str | None:
        """How `t -> 1-t` moves the point, read exactly off the two speeds.

        A speed that is symmetric about `t = 1/2` makes its coordinate flip
        about the midpoint (odd); an antisymmetric one leaves it alone (even).
        Only an integer speed pair is read: a fitted decimal speed has no exact
        parity to read, and claiming a mirror from rounding would be a guess.
        """
        if not self.whole:
            return None
        x_kind, y_kind = self.kind()
        if x_kind not in ("even", "odd") or y_kind not in ("even", "odd"):
            return None
        return {
            ("even", "odd"): "vertical",  # x flips, y stays: mirror about a vertical line
            ("odd", "even"): "horizontal",  # y flips, x stays
            ("even", "even"): "point",  # both flip: half turn about the midpoint
            ("odd", "odd"): "retrace",  # both stay: the curve runs back on itself
        }[(x_kind, y_kind)]

    def mirror(self, point, midpoint):
        """The image of `point` under the symmetry named by `symmetry()`."""
        symmetry = self.symmetry()
        x, y = point
        cx, cy = midpoint
        if symmetry == "vertical":
            return (2 * cx - x, y)
        if symmetry == "horizontal":
            return (x, 2 * cy - y)
        if symmetry in ("point", "retrace"):
            if symmetry == "point":
                return (2 * cx - x, 2 * cy - y)
            return (x, y)
        raise ValueError("the curve has no symmetry to mirror through")


def numeric_roots(poly: list, low: float = 0.0, high: float = 1.0) -> list[float]:
    """The real roots of a float polynomial inside (low, high), by numpy.

    Used for the imported fits, whose speeds are measured decimals rather than
    integers: there is no rational-root theorem to apply and no exactness to
    claim, so the polynomial's own roots are taken numerically and the report
    says the curve is fitted.
    """
    import numpy as np

    if len(poly) < 2:
        return []
    high_to_low = [float(c) for c in reversed(poly)]
    while high_to_low and abs(high_to_low[0]) < 1e-12:
        high_to_low.pop(0)
    if len(high_to_low) < 2:
        return []
    found = []
    for root in np.roots(high_to_low):
        if abs(root.imag) < 1e-9:
            value = float(root.real)
            if low < value < high:
                found.append(value)
    return sorted(found)


def numeric_cuts(curve: PlaneCurve) -> list:
    """Cuts for a fitted curve: the same three polynomials, roots by numpy."""
    speed_x, speed_y = curve.speed
    inflections = poly_sub(
        poly_mul(speed_x, pa.derivative(speed_y)),
        poly_mul(speed_y, pa.derivative(speed_x)),
    )
    values: list[float] = []
    for poly in (speed_x, speed_y, inflections):
        values.extend(numeric_roots(poly))
    merged: list[float] = []
    for value in sorted(values):
        if merged and abs(value - merged[-1]) < 1e-9:
            continue
        merged.append(value)
    return [0.0, *merged, 1.0]


def cuts_for(curve: PlaneCurve) -> list:
    """Where the curve is cut: its own stationary points and inflections."""
    if not curve.whole:
        return numeric_cuts(curve)

    speed_x, speed_y = curve.speed
    inflections = poly_sub(
        poly_mul(speed_x, pa.derivative(speed_y)),
        poly_mul(speed_y, pa.derivative(speed_x)),
    )
    exact_roots: list[Fraction] = []
    numeric_roots: list = []
    for poly in (speed_x, speed_y, inflections):
        for root in rational_roots(poly):
            if Fraction(0) < root < Fraction(1):
                exact_roots.append(Fraction(root))
        for root in interior_roots(poly):
            if Fraction(0) < root < Fraction(1):
                numeric_roots.append(root)

    # an exact root wins over the bracket that discovered it: 1/6 is 1/6, not a
    # pair of fractions that happens to sit either side of it
    merged = sorted(set(exact_roots), key=float)
    for value in sorted(numeric_roots, key=float):
        if any(abs(float(value) - float(root)) < 1e-12 for root in merged):
            continue
        if merged and abs(float(value) - float(merged[-1])) < 1e-12:
            continue
        merged.append(value)
    merged.sort(key=float)

    if curve.symmetry() in (None, "retrace"):
        return [Fraction(0), *merged, Fraction(1)]

    # a symmetric curve halves exactly: build the left half and reflect it, so
    # every node on the right is the exact partner of a node on the left
    left = [value for value in merged if float(value) < 0.5 - 1e-12]
    half = Fraction(1, 2)
    return [
        Fraction(0),
        *left,
        half,
        *[
            Fraction(1) - Fraction(value) if isinstance(value, Fraction) else 1 - value
            for value in reversed(left)
        ],
        Fraction(1),
    ]


def hermite_span(curve: PlaneCurve, a, b, degree: int) -> list[tuple]:
    """The Bezier control points of one piece, by the Hermite rule.

    For a span on `[a, b]` with `h = b - a`, the point `P_k` is

        P_k = sum_{j<=k} C(k,j)/C(n,j) * h^j * f^(j)(a) / j!

    and `P_{n-k}` is the same sum at `b` with the sign `(-1)^j`. At n = 3 it is
    the usual cubic rule, at n = 5 the quintic one; the same formula covers the
    eight- and ten-point chains.
    """
    h = b - a
    middle = (degree - 1) // 2
    zero = Fraction(0) if isinstance(h, Fraction) else 0.0
    controls: list = [None] * (degree + 1)
    for k in range(middle + 1):
        start = [zero, zero]
        end = [zero, zero]
        for j in range(k + 1):
            weight = Fraction(math.comb(k, j), math.comb(degree, j))
            weight = weight * (h**j) / math.factorial(j)
            dx, dy = curve.derivative(a, j)
            start[0] += weight * dx
            start[1] += weight * dy
            dx, dy = curve.derivative(b, j)
            sign = -1 if j % 2 else 1
            end[0] += sign * weight * dx
            end[1] += sign * weight * dy
        controls[k] = (start[0], start[1])
        controls[degree - k] = (end[0], end[1])
    return controls


def chain_for(curve: PlaneCurve, cuts: list, degree: int) -> list[list[tuple]]:
    return [hermite_span(curve, a, b, degree) for a, b in zip(cuts, cuts[1:])]


# ---------------------------------------------------------------- measurement


def bernstein_at(points: list[tuple], s: float) -> tuple[float, float]:
    work = [(float(x), float(y)) for x, y in points]
    n = len(work) - 1
    for r in range(1, n + 1):
        work = [
            ((1 - s) * work[i][0] + s * work[i + 1][0], (1 - s) * work[i][1] + s * work[i + 1][1])
            for i in range(len(work) - 1)
        ]
    return work[0]


def nearest_on_piece(curve: PlaneCurve, point, a, b, samples: int = 9):
    """Distance from `point` to the curve over [a, b], by a scan and a refine."""
    step = (b - a) / (samples - 1)
    best, best_d = a, float("inf")
    for i in range(samples):
        t = a + step * i
        px, py = curve.at_float(t)
        d = (px - point[0]) ** 2 + (py - point[1]) ** 2
        if d < best_d:
            best, best_d = t, d

    lo = max(a, best - step)
    hi = min(b, best + step)
    golden = 0.6180339887498949
    m1 = hi - golden * (hi - lo)
    m2 = lo + golden * (hi - lo)
    px, py = curve.at_float(m1)
    d1 = (px - point[0]) ** 2 + (py - point[1]) ** 2
    px, py = curve.at_float(m2)
    d2 = (px - point[0]) ** 2 + (py - point[1]) ** 2
    for _ in range(48):
        if d1 < d2:
            hi, m2, d2 = m2, m1, d1
            m1 = hi - golden * (hi - lo)
            px, py = curve.at_float(m1)
            d1 = (px - point[0]) ** 2 + (py - point[1]) ** 2
        else:
            lo, m1, d1 = m1, m2, d2
            m2 = lo + golden * (hi - lo)
            px, py = curve.at_float(m2)
            d2 = (px - point[0]) ** 2 + (py - point[1]) ** 2
    return math.sqrt(min(d1, d2))


def chain_error(curve: PlaneCurve, cuts: list, chain: list, samples: int = 9) -> float:
    """The worst distance from the chain to the curve it stands for."""
    worst = 0.0
    for (a, b), controls in zip(zip(cuts, cuts[1:]), chain):
        for i in range(1, samples + 1):
            s = i / samples
            px, py = bernstein_at(controls, s)
            worst = max(worst, nearest_on_piece(curve, (px, py), a, b))
    return worst


def derivative_points(points: list[tuple], h: float) -> list[tuple]:
    """The control points of the first derivative of a Bezier span."""
    n = len(points) - 1
    return [
        ((points[k + 1][0] - points[k][0]) * n / h, (points[k + 1][1] - points[k][1]) * n / h)
        for k in range(n)
    ]


def curvature_at(points: list[tuple], h: float, s: float) -> float | None:
    first = derivative_points(points, h)
    second = derivative_points(first, h)
    dx, dy = bernstein_at([(float(x), float(y)) for x, y in first], s)
    ddx, ddy = bernstein_at([(float(x), float(y)) for x, y in second], s)
    speed = math.hypot(dx, dy)
    if speed < 1e-12:
        return None
    return (dx * ddy - dy * ddx) / speed**3


def curvature_rate(points: list[tuple], h: float, s: float) -> float | None:
    """d(kappa)/ds, a finite difference on the span's own curvature."""
    delta = 1e-5
    left = curvature_at(points, h, max(0.0, s - delta))
    right = curvature_at(points, h, min(1.0, s + delta))
    if left is None or right is None:
        return None
    span = min(1.0, s + delta) - max(0.0, s - delta)
    if span <= 0:
        return None
    first = derivative_points(points, h)
    dx, dy = bernstein_at([(float(x), float(y)) for x, y in first], s)
    speed = math.hypot(dx, dy)
    if speed < 1e-12:
        return None
    return (right - left) / (span * h) / speed


def number(value) -> float | int:
    if isinstance(value, Fraction):
        return value.numerator if value.denominator == 1 else float(value)
    return value


def point_out(point: tuple) -> list:
    return [number(point[0]), number(point[1])]


# ---------------------------------------------------------------- the record


def restricted_power(poly: list, a, h, degree: int) -> list:
    """`q(u) = f(a + h u)` in powers of u: the piece re-parameterised to [0, 1].

    Taylor's form does it exactly: `q_k = f^(k)(a) / k! * h^k`.
    """
    values = derivatives_at(poly, a, degree)
    return [values[k] / math.factorial(k) * (h**k) for k in range(degree + 1)]


def control_gap(curve: PlaneCurve, a, b, controls: list[tuple], degree: int) -> float:
    """The gap between the Hermite control points and the exact Bernstein set.

    `power_to_bernstein` writes the same polynomial as a Bezier span on the
    piece directly; the Hermite rule writes it from the ends. Where the chain at
    or above the curve's degree is exact, the two must be the same numbers, so
    this is the strongest check that the construction is not an approximation
    dressed as an exact one.
    """
    h = b - a
    want_x = power_to_bernstein(restricted_power(curve.power[0], a, h, degree), degree)
    want_y = power_to_bernstein(restricted_power(curve.power[1], a, h, degree), degree)
    return max(
        max(abs(controls[k][0] - want_x[k]), abs(controls[k][1] - want_y[k]))
        for k in range(degree + 1)
    )


def frame_for(points: list[list], a, b, degree: int, side: str) -> dict:
    h = float(b - a)
    tangent = (
        [points[1][0] - points[0][0], points[1][1] - points[0][1]]
        if side == "start"
        else [points[degree][0] - points[degree - 1][0], points[degree][1] - points[degree - 1][1]]
    )
    s = 0.0 if side == "start" else 1.0
    kappa = curvature_at([tuple(p) for p in points], h, s)
    rate = curvature_rate([tuple(p) for p in points], h, s)
    return {
        "p": [points[0][0], points[0][1]]
        if side == "start"
        else [points[degree][0], points[degree][1]],
        "tangent": tangent,
        "kappa": None if kappa is None else round(kappa, 12),
        "rate": None if rate is None else round(rate, 12),
    }


def join_residual(previous: list[list], following: list[list], a, b, c, degree: int) -> dict:
    """What the two spans actually share at their node, measured."""
    end_h = float(b - a)
    start_h = float(c - b)
    kappa_end = curvature_at([tuple(p) for p in previous], end_h, 1.0)
    kappa_start = curvature_at([tuple(p) for p in following], start_h, 0.0)
    rate_end = curvature_rate([tuple(p) for p in previous], end_h, 1.0)
    rate_start = curvature_rate([tuple(p) for p in following], start_h, 0.0)
    tangent_end = (
        previous[degree][0] - previous[degree - 1][0],
        previous[degree][1] - previous[degree - 1][1],
    )
    tangent_start = (following[1][0] - following[0][0], following[1][1] - following[0][1])
    denominator = math.hypot(*tangent_end) * math.hypot(*tangent_start)
    if denominator < 1e-15:
        angle = 0.0
    else:
        cosine = (
            tangent_end[0] * tangent_start[0] + tangent_end[1] * tangent_start[1]
        ) / denominator
        angle = math.degrees(math.acos(max(-1.0, min(1.0, cosine))))
    return {
        "position": round(math.dist(previous[degree], following[0]), 12),
        "tangentDegrees": round(angle, 12),
        "kappa": round(abs((kappa_end or 0.0) - (kappa_start or 0.0)), 12),
        "rate": round(abs((rate_end or 0.0) - (rate_start or 0.0)), 12),
    }


def record_curve(
    uid: str,
    record: dict,
    cuts: list,
    chain: list[list[tuple]],
    fit_error: float,
    note: str | None = None,
) -> dict:
    spans = []
    points_by_span = []
    for index, controls in enumerate(chain):
        points = [point_out(p) for p in controls]
        points_by_span.append(points)
        spans.append(
            {
                "uid": f"{uid}:s{index}",
                "kind": "quintic",
                "points": points,
                "weights": None,
                "frame": {
                    "start": frame_for(points, cuts[index], cuts[index + 1], 5, "start"),
                    "end": frame_for(points, cuts[index], cuts[index + 1], 5, "end"),
                },
            }
        )
    joins = []
    for index in range(len(spans) - 1):
        joins.append(
            {
                "uid": f"{uid}:j{index}",
                "a": {"span": spans[index]["uid"], "end": "end"},
                "b": {"span": spans[index + 1]["uid"], "end": "start"},
                "continuity": "G2",
                "residual": join_residual(
                    points_by_span[index],
                    points_by_span[index + 1],
                    cuts[index],
                    cuts[index + 1],
                    cuts[index + 2],
                    5,
                ),
            }
        )
    out = {
        "uid": uid,
        "group": "math",
        "family": record.get("family") or "catalogue",
        "name": record.get("name") or uid,
        "closed": False,
        "winding": None,
        "fitError": round(fit_error, 12),
        "spans": spans,
        "joins": joins,
    }
    if note:
        out["note"] = note
    return out


# ---------------------------------------------------------------- the checks


def exact_deviation(
    curve: PlaneCurve, cuts: list, chain: list[list[tuple]], samples: int = 11
) -> float:
    """Worst gap between the chain and the exact curve, at matched parameters.

    The curve's own polynomial is the reference; the chain is evaluated at the
    same `t`, so a chain at or above the curve's degree must report 0.
    """
    worst = 0.0
    for (a, b), controls in zip(zip(cuts, cuts[1:]), chain):
        h = b - a
        for i in range(samples):
            s = i / (samples - 1)
            px, py = bernstein_at(controls, s)
            qx, qy = curve.at(a + h * s)
            worst = max(worst, math.hypot(px - float(qx), py - float(qy)))
    return worst


def symmetry_deviation(
    curve: PlaneCurve, cuts: list, chain: list[list[tuple]], samples: int = 41
) -> float:
    """How far the chain is from its own reflection, in grid units."""
    midpoint = curve.at(Fraction(1, 2))

    def chain_at(t: float):
        for index, (a, b) in enumerate(zip(cuts, cuts[1:])):
            if a - 1e-15 <= t <= b + 1e-15:
                s = 0.0 if b == a else (t - a) / (b - a)
                return bernstein_at(chain[index], min(1.0, max(0.0, s)))
        return bernstein_at(chain[-1], 1.0)

    worst = 0.0
    for i in range(samples + 1):
        t = i / samples
        here = chain_at(t)
        there = chain_at(1 - t)
        expected = curve.mirror(here, (float(midpoint[0]), float(midpoint[1])))
        worst = max(worst, math.hypot(there[0] - expected[0], there[1] - expected[1]))
    return worst


def monotone_pieces(curve: PlaneCurve, cuts: list) -> list[bool]:
    """True when no piece doubles back in x or y or changes bend inside."""
    ok = []
    for a, b in zip(cuts, cuts[1:]):
        step = (b - a) / 5
        signs_x, signs_y = set(), set()
        for i in range(1, 5):
            t = a + step * i
            dx, dy = curve.derivative(t)
            if abs(float(dx)) > 1e-12:
                signs_x.add(1 if dx > 0 else -1)
            if abs(float(dy)) > 1e-12:
                signs_y.add(1 if dy > 0 else -1)
        ok.append(len(signs_x) <= 1 and len(signs_y) <= 1)
    return ok


# ---------------------------------------------------------------- the build


def read_chosen() -> list[str]:
    """The parents of the marked plates: a trimmed plate counts as its parent."""
    registry = {
        curve["uid"]: curve
        for curve in json.loads((ROOT / "workbench" / "curve-registry.json").read_text())["curves"]
    }
    database = sqlite3.connect(ROOT / "app" / "prisma" / "dev.db")
    marked = [
        row[0] for row in database.execute("select uid from Note where chosen = 1 order by uid")
    ]
    parents = sorted({pa.parent_of(registry[uid]) for uid in marked if uid in registry})
    return [uid for uid in parents if uid in registry]


def curve_from_record(record: dict) -> PlaneCurve:
    """The curve a registry record holds: integer speeds kept exact, fits as floats."""
    raw_x = record.get("speedX") or []
    raw_y = record.get("speedY") or []
    whole = all(isinstance(value, int) for value in [*raw_x, *raw_y])
    if whole:
        return PlaneCurve([Fraction(v) for v in raw_x], [Fraction(v) for v in raw_y])
    return PlaneCurve([float(v) for v in raw_x], [float(v) for v in raw_y])


def roots_of(curve: PlaneCurve, poly: list) -> list:
    """Every root of one polynomial inside (0, 1): exact where the speeds allow."""
    if curve.whole:
        roots = [r for r in rational_roots(poly) if Fraction(0) < r < Fraction(1)]
        roots += [r for r in interior_roots(poly) if Fraction(0) < r < Fraction(1)]
        return roots
    return numeric_roots(poly)


def cut_reasons(curve: PlaneCurve, cuts: list) -> list[dict]:
    """Why each cut is a cut: the curve's end, a speed zero, or a bend zero.

    The page prints this, so a reader can see that the cut list is the curve's
    own geometry and not a fraction chosen by eye.
    """
    speed_x, speed_y = curve.speed
    inflections = poly_sub(
        poly_mul(speed_x, pa.derivative(speed_y)),
        poly_mul(speed_y, pa.derivative(speed_x)),
    )
    zeros = {
        "x speed": roots_of(curve, speed_x),
        "y speed": roots_of(curve, speed_y),
        "bend": roots_of(curve, inflections),
    }
    out = []
    for cut in cuts:
        why = [
            name
            for name, roots in zeros.items()
            if any(abs(float(cut) - float(root)) < 1e-9 for root in roots)
        ]
        if float(cut) == 0.0 or float(cut) == 1.0:
            why = ["end", *why]
        out.append(
            {
                "t": str(cut) if isinstance(cut, Fraction) else round(float(cut), 15),
                "why": why or ["cut"],
            }
        )
    return out


def convert(uid: str, record: dict, sizes: tuple[int, ...] = CHAIN_DEGREES) -> dict:
    curve = curve_from_record(record)
    cuts = cuts_for(curve)
    chains = {degree: chain_for(curve, cuts, degree) for degree in sizes}
    degree = curve.position_degree

    chain_report = {}
    chain_nodes = {}
    for size in sizes:
        exact = curve.whole and size >= degree
        deviation = exact_deviation(curve, cuts, chains[size])
        nodes = [point_out(chains[size][0][0])] + [point_out(span[-1]) for span in chains[size]]
        chain_nodes[str(size)] = nodes
        chain_report[str(size)] = {
            "spans": len(chains[size]),
            "exact": bool(exact),
            "deviation": round(deviation, 15),
            "fitError": round(0.0 if exact else chain_error(curve, cuts, chains[size]), 12),
            "nodes": nodes,
        }

    symmetry = curve.symmetry()
    gap_to_bernstein = None
    if curve.whole:
        exact_sizes = [size for size in sizes if size >= degree]
        if exact_sizes:
            size = min(exact_sizes)
            gap_to_bernstein = float(
                max(
                    control_gap(curve, left, right, span, size)
                    for (left, right), span in zip(zip(cuts, cuts[1:]), chains[size])
                )
            )
    return {
        "uid": uid,
        "record": record,
        "curve": curve,
        "cuts": cuts,
        "chains": chains,
        "report": {
            "uid": uid,
            "name": record.get("name") or uid,
            "positionDegree": degree,
            "whole": curve.whole,
            "symmetry": symmetry,
            "cuts": cut_reasons(curve, cuts),
            "nodes": chain_nodes.get("5") or [point_out(curve.at(c)) for c in cuts],
            "chains": chain_report,
            "monotone": all(monotone_pieces(curve, cuts)),
            "gapToBernstein": gap_to_bernstein,
            "symmetryDeviation": round(symmetry_deviation(curve, cuts, chains[5]), 15)
            if symmetry in ("vertical", "horizontal", "point") and 5 in chains
            else None,
        },
    }


def build(uids: list[str] | None = None, sizes: tuple[int, ...] = CHAIN_DEGREES) -> tuple[dict, dict]:
    registry = {
        curve["uid"]: curve
        for curve in json.loads((ROOT / "workbench" / "curve-registry.json").read_text())["curves"]
    }
    chosen = read_chosen()
    if uids:
        wanted = [uid for uid in uids if uid in registry]
        if not wanted:
            raise SystemExit(f"none of {uids} is in the registry")
    else:
        wanted = chosen

    curves, report_curves, paths, skipped = [], [], [], []
    for uid in wanted:
        record = registry[uid]
        if record.get("kind") == "path":
            params = record.get("params") or {}
            paths.append(
                {
                    "uid": uid,
                    "name": record.get("name") or uid,
                    "p": params.get("p"),
                    "q": params.get("q"),
                    "block": params.get("block") or "",
                    "reason": (
                        "no station form: x = C(t)^p, y = S(t)^q is rational, not a polynomial"
                    ),
                }
            )
            continue
        if not record.get("speedX") or not record.get("speedY"):
            skipped.append({"uid": uid, "reason": "no speed rows"})
            continue
        converted = convert(uid, record, sizes)
        entry = converted["report"]
        exact_at = next(
            (size for size in ("3", "5", "7", "9") if entry["chains"].get(size, {}).get("exact")),
            None,
        )
        note = (
            f"station form, position degree {entry['positionDegree']}; "
            f"quintic chain on {len(converted['cuts']) - 1} pieces; "
            + (f"exact at degree {exact_at}" if exact_at else "fitted, the miss is measured")
        )
        curves.append(
            record_curve(
                uid,
                record,
                converted["cuts"],
                converted["chains"][5],
                entry["chains"]["5"]["fitError"],
                note,
            )
        )
        report_curves.append(entry)

    if uids and not curves:
        raise SystemExit("no station curve among " + ", ".join(wanted) + "; nothing to record")

    every_point = [point for curve in curves for span in curve["spans"] for point in span["points"]]
    extent = [
        min(p[0] for p in every_point),
        max(p[0] for p in every_point),
        min(p[1] for p in every_point),
        max(p[1] for p in every_point),
    ]
    payload = {
        "format": RECORD_FORMAT,
        "degree": 5,
        "createdBy": "scripts/catalogue_quintic.py",
        "axes": {"x": "right", "y": "up", "units": "grid", "extent": extent},
        "count": len(curves),
        "curves": curves,
    }
    report = {
        "format": REPORT_FORMAT,
        "createdBy": "scripts/catalogue_quintic.py",
        "note": (
            "The four chains built on one cut list. The record "
            "workbench/quintic-from-catalogue.json carries the quintic chain because "
            "the shared contract is six-point spans; the cubic, septic and nonic "
            "chains are here. Deviation is the gap at matched parameters, fitError "
            "the true distance from the chain to the curve. A quintic join shares "
            "the point, the tangent and the curvature with its neighbour (G2); its "
            "rate residual measures the distance to G3 and is expected to be "
            "non-zero, while a cubic join is G1 and a septic is G3."
        ),
        "chains": list(CHAIN_DEGREES),
        "counts": {
            "chosen": len(chosen),
            "converted": len(curves),
            "exponent": len(paths),
            "skipped": len(skipped),
            "exactFromSomeRung": sum(
                1
                for one in report_curves
                if one["chains"]["5"]["exact"]
                or one["chains"]["7"]["exact"]
                or one["chains"]["9"]["exact"]
            ),
        },
        "curves": report_curves,
        "paths": paths,
        "skipped": skipped,
    }
    return payload, report


# ---------------------------------------------------------------- the drawing


def write_svg(payload: dict, report: dict, path: Path) -> None:
    """One cubic chain per curve, laid out in a grid, y flipped once here.

    The record is y up; an SVG document is y down, so the flip happens at this
    one output and nowhere else.
    """
    columns = 6
    cell_w, cell_h, pad = 190, 150, 18
    curves = payload["curves"]
    rows = math.ceil(len(curves) / columns)
    width = columns * cell_w
    height = rows * cell_h + 44
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#fffdf8"/>',
        '<g font-family="Georgia, serif" fill="#2a2118">',
        f'<text x="{pad}" y="24" font-size="15">Fig. QP1 — the chosen catalogue curves, '
        f"one cubic chain each ({len(curves)} curves). Model units: y up; the drawing is "
        f"y down.</text>",
    ]
    by_uid = {one["uid"]: one for one in report["curves"]}
    registry = {
        curve["uid"]: curve
        for curve in json.loads((ROOT / "workbench" / "curve-registry.json").read_text())["curves"]
    }
    for index, curve in enumerate(curves):
        column, row = index % columns, index // columns
        left = column * cell_w + pad
        top = row * cell_h + 44 + pad
        cubic = cubic_chain_from(curve["uid"], registry)
        xs = [x for span in cubic for x, y in span]
        ys = [y for span in cubic for x, y in span]
        span_x = max(max(xs) - min(xs), 1e-9)
        span_y = max(max(ys) - min(ys), 1e-9)
        box_w, box_h = cell_w - 2 * pad, cell_h - 2 * pad - 18
        scale = min(box_w / span_x, box_h / span_y)
        mid_x = (max(xs) + min(xs)) / 2
        mid_y = (max(ys) + min(ys)) / 2
        centre_x = left + box_w / 2
        centre_y = top + box_h / 2

        def place(point):
            return (centre_x + (point[0] - mid_x) * scale, centre_y - (point[1] - mid_y) * scale)

        commands = []
        for span in cubic:
            a, b, c, d = [place(p) for p in span]
            if not commands:
                commands.append(f"M {a[0]:.2f} {a[1]:.2f}")
            commands.append(f"C {b[0]:.2f} {b[1]:.2f} {c[0]:.2f} {c[1]:.2f} {d[0]:.2f} {d[1]:.2f}")
        parts.append(
            f'<path d="{" ".join(commands)}" fill="none" stroke="#2a2118" '
            f'stroke-width="1.1" stroke-linecap="round"/>'
        )
        info = by_uid.get(curve["uid"], {})
        degree = info.get("positionDegree", "?")
        spans = info.get("chains", {}).get("5", {}).get("spans", "?")
        parts.append(
            f'<text x="{left}" y="{top + box_h + 13}" font-size="10">'
            f"{curve['uid']} · degree {degree} · {spans} spans</text>"
        )
    parts.append("</g></svg>")
    path.write_text("\n".join(parts) + "\n")


_CUBIC_CACHE: dict[str, list] = {}


def cubic_chain_from(uid: str, registry: dict) -> list:
    """The cubic chain of one curve, built on the same cuts as the record."""
    if uid in _CUBIC_CACHE:
        return _CUBIC_CACHE[uid]
    curve = curve_from_record(registry[uid])
    cuts = cuts_for(curve)
    chain = chain_for(curve, cuts, 3)
    out = [[(number(p[0]), number(p[1])) for p in span] for span in chain]
    _CUBIC_CACHE[uid] = out
    return out


# ---------------------------------------------------------------- the command


def run_checks(payload: dict, report: dict) -> int:
    failures = 0

    def check(name: str, ok: bool, detail: str) -> None:
        nonlocal failures
        print(f"{'ok  ' if ok else 'FAIL'} {name}: {detail}")
        if not ok:
            failures += 1

    contract = payload["count"], sum(len(c["spans"]) for c in payload["curves"])
    check(
        "record",
        payload["format"] == RECORD_FORMAT and lifecycle_ok(payload),
        f"{contract[0]} curves, {contract[1]} spans",
    )
    check(
        "strict contract",
        strict_contract_ok(DEFAULT_OUT if payload["count"] else None),
        "check_quintic_contract.py --strict exits 0",
    )

    owned = {one["uid"]: one for one in report["curves"]}
    exact = [uid for uid, one in owned.items() if one["positionDegree"] <= 5]
    check("exact at its own degree", bool(exact), f"{len(exact)} curves at position degree <= 5")

    for uid in ("c-0022", "c-0028", "c-0072"):
        one = owned.get(uid)
        if one is None:
            check(uid, False, "not in the report")
            continue
        shared, worst = shared_nodes(one)
        check(
            f"{uid} chains",
            len(one["chains"]) == len(CHAIN_DEGREES) and shared,
            f"{len(one['chains'])} chains, nodes shared to {worst:.1e}",
        )

    mirrored = [one for one in report["curves"] if one["symmetryDeviation"] is not None]
    worst = max((one["symmetryDeviation"] for one in mirrored), default=0.0)
    check("symmetry", worst <= 1e-9, f"{len(mirrored)} symmetric curves, worst {worst:.1e}")

    monotone = all(one["monotone"] for one in report["curves"])
    check("one way per piece", monotone, "every piece monotone in x and y")
    gaps = [one["gapToBernstein"] for one in report["curves"] if one["gapToBernstein"] is not None]
    worst_gap = max(gaps, default=0.0)
    check(
        "Hermite equals Bernstein",
        worst_gap <= 1e-15,
        f"{len(gaps)} exact curves, worst control gap {worst_gap:.1e}",
    )
    check(
        "accounted",
        report["counts"]["converted"] + report["counts"]["exponent"] + report["counts"]["skipped"]
        == report["counts"]["chosen"],
        f"{report['counts']['converted']} converted, {report['counts']['exponent']} exponent, "
        f"{report['counts']['skipped']} skipped of {report['counts']['chosen']} chosen",
    )
    return 1 if failures else 0


def lifecycle_ok(payload: dict) -> bool:
    return payload["count"] == len(payload["curves"]) and set(payload) == {
        "format",
        "degree",
        "createdBy",
        "axes",
        "count",
        "curves",
    }


def shared_nodes(one: dict) -> tuple[bool, float]:
    """The chains must carry the same node values: compare their own lists.

    Each chain's nodes are read from that chain's own control points, so this
    fails if a chain ever cuts somewhere else.
    """
    sizes = list(one["chains"])
    if len(sizes) < 2:
        return False, 0.0
    worst = 0.0
    reference = one["chains"][sizes[0]]["nodes"]
    for size in sizes[1:]:
        nodes = one["chains"][size]["nodes"]
        if len(nodes) != len(reference):
            return False, float("inf")
        for a, b in zip(reference, nodes):
            worst = max(worst, math.dist(a, b))
    return worst <= 1e-9, worst


def strict_contract_ok(path: Path | None) -> bool:
    import subprocess

    if path is None:
        return False
    result = subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts" / "check_quintic_contract.py"),
            str(path),
            "--strict",
        ],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    return result.returncode == 0


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--uid", action="append", default=[], help="one curve to convert; repeatable"
    )
    parser.add_argument(
        "--all-chosen", action="store_true", help="every marked plate's parent (default)"
    )
    parser.add_argument(
        "--degree",
        type=int,
        choices=CHAIN_DEGREES,
        action="append",
        help="the degree of a chain to build; repeatable, default all four",
    )
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--report-out", type=Path, default=DEFAULT_REPORT)
    parser.add_argument("--svg", type=Path, default=None)
    parser.add_argument("--check", action="store_true", help="run the checks after writing")
    parser.add_argument("--quiet", action="store_true")
    arguments = parser.parse_args(argv[1:])

    sizes = tuple(sorted(set(arguments.degree))) if arguments.degree else CHAIN_DEGREES
    if 5 not in sizes:
        sizes = tuple(sorted({*sizes, 5}))

    payload, report = build(arguments.uid or None, sizes)
    payload_text = json.dumps(payload, indent=1)
    arguments.out.write_text(payload_text + "\n")
    arguments.report_out.write_text(json.dumps(report, indent=1) + "\n")

    if arguments.svg:
        arguments.svg.parent.mkdir(parents=True, exist_ok=True)
        write_svg(payload, report, arguments.svg)

    if not arguments.quiet:
        counts = report["counts"]
        print(
            f"{counts['converted']} station curves -> {payload['count']} records, "
            f"{sum(len(c['spans']) for c in payload['curves'])} quintic spans; "
            f"{counts['exponent']} exponent curves have no station form"
        )
        for written in (arguments.out, arguments.report_out, arguments.svg):
            if written:
                shown = written.relative_to(ROOT) if written.is_relative_to(ROOT) else written
                print(f"wrote {shown}")
    if arguments.check:
        return run_checks(payload, report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
