# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
"""Analyse the operator's ** picks: exact, from the registry, no finder.

A pick is a Note row with chosen=1. A trimmed or tuned plate is its parent seen
at a shorter t-range, so it is counted once, as the parent.

Every count here is exact. Station positions are rational roots of the integer
speeds, found by trial division; irrational stations are counted by a Sturm
sequence, so "three stations, one of them 1/4" is a fact and not an estimate.

Output: workbench/picks-analysis.json, read by app/src/pages/picks.astro.
"""

from __future__ import annotations

import json
import math
import sqlite3
from collections import Counter
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


# ---- exact polynomials, coefficients low to high -------------------------


def trim(poly: list[Fraction]) -> list[Fraction]:
    out = list(poly)
    while out and out[-1] == 0:
        out.pop()
    return out


def degree(poly: list[Fraction]) -> int:
    return len(trim(poly)) - 1


def evaluate(poly: list[Fraction], x: Fraction) -> Fraction:
    value = Fraction(0)
    for coefficient in reversed(poly):
        value = value * x + coefficient
    return value


def derivative(poly: list[Fraction]) -> list[Fraction]:
    return [Fraction(k) * poly[k] for k in range(1, len(poly))]


def divide(a: list[Fraction], b: list[Fraction]) -> tuple[list[Fraction], list[Fraction]]:
    """a = q*b + r, exact."""
    a, b = trim(a), trim(b)
    if not b:
        raise ZeroDivisionError
    quotient: list[Fraction] = [Fraction(0)] * max(len(a) - len(b) + 1, 1)
    remainder = list(a)
    while len(trim(remainder)) >= len(b) and trim(remainder):
        shift = len(trim(remainder)) - len(b)
        factor = trim(remainder)[-1] / b[-1]
        quotient[shift] = factor
        for k, coefficient in enumerate(b):
            remainder[shift + k] -= factor * coefficient
        remainder = trim(remainder)
    return trim(quotient), remainder


def gcd(a: list[Fraction], b: list[Fraction]) -> list[Fraction]:
    a, b = trim(a), trim(b)
    while b:
        _, r = divide(a, b)
        a, b = b, r
    if a:
        a = [c / a[-1] for c in a]  # monic
    return a


def squarefree(poly: list[Fraction]) -> list[Fraction]:
    poly = trim(poly)
    if degree(poly) < 1:
        return poly
    g = gcd(poly, derivative(poly))
    if degree(g) < 1:
        return poly
    quotient, _ = divide(poly, g)
    return quotient


def sturm_signs(poly: list[Fraction], at: str) -> list[int]:
    """Signs of the Sturm sequence at -inf or +inf."""
    poly = squarefree(poly)
    if degree(poly) < 1:
        return []
    sequence = [poly, trim(derivative(poly))]
    while True:
        _, remainder = divide(sequence[-2], sequence[-1])
        if not remainder:
            break
        sequence.append([-c for c in remainder])
    signs = []
    for item in sequence:
        leading = item[-1]
        if at == "+":
            sign = 1 if leading > 0 else -1
        else:
            sign = 1 if (leading > 0) == (degree(item) % 2 == 0) else -1
        signs.append(sign)
    return signs


def changes(signs: list[int]) -> int:
    count = 0
    for a, b in zip(signs, signs[1:]):
        if a != b:
            count += 1
    return count


def real_root_count(poly: list[Fraction]) -> int:
    poly = trim(poly)
    if degree(poly) < 1:
        return 0
    left = changes(sturm_signs(poly, "-"))
    right = changes(sturm_signs(poly, "+"))
    return max(left - right, 0)


def rational_roots(poly: list[Fraction]) -> list[Fraction]:
    """Every rational root, each once, with its multiplicity attached elsewhere."""
    coefficients = trim([Fraction(c) for c in poly])
    if degree(coefficients) < 1:
        return []
    found: set[Fraction] = set()
    while coefficients and coefficients[0] == 0:
        found.add(Fraction(0))
        coefficients.pop(0)
    if not coefficients:
        return sorted(found)
    constant, leading = int(coefficients[0]), int(coefficients[-1])
    for p in range(1, abs(constant) + 1):
        if constant % p:
            continue
        for q in range(1, abs(leading) + 1):
            if leading % q:
                continue
            for sign in (1, -1):
                candidate = Fraction(sign * p, q)
                if evaluate(coefficients, candidate) == 0:
                    found.add(candidate)
    return sorted(found)


def multiplicities(poly: list[Fraction], roots: list[Fraction]) -> dict[str, int]:
    result = {}
    for root in roots:
        count, current = 0, trim(poly)
        while degree(current) >= 1 and evaluate(current, root) == 0:
            quotient, remainder = divide(current, [Fraction(-root), Fraction(1)])
            if remainder:
                break
            count += 1
            current = quotient
        result[str(root)] = count
    return result


def symmetry(poly: list[Fraction]) -> str:
    """The speed under t -> 1-t, in u = t - 1/2.

    even: p(1-t) = p(t), so p = q(u^2) and v = u^2 halves the degree.
    odd:  p(1-t) = -p(t), so p = u*q(u^2): one u factor, then v halves it.
    neither: not written in v at all.
    constant: degree 0; no reduction to make.
    """
    coefficients = trim(poly)
    n = max(degree(coefficients), 0)
    same, flip = True, True
    for k in range(n + 1):
        # coefficient of t^k in p(1-t) = sum_j c_j (1-t)^j
        value = Fraction(0)
        for j in range(len(coefficients)):
            value += coefficients[j] * math.comb(j, k) * ((-1) ** k)
        own = coefficients[k] if k < len(coefficients) else Fraction(0)
        if value != own:
            same = False
        if value != -own:
            flip = False
    if same and flip:
        return "zero"
    if same:
        return "even"
    if flip:
        return "odd"
    return "neither"


def read_chosen() -> list[tuple[str, int]]:
    database = sqlite3.connect(ROOT / "app" / "prisma" / "dev.db")
    return list(database.execute("select uid, importance from Note where chosen = 1 order by uid"))


def parent_of(curve: dict) -> str:
    params = curve.get("params") or {}
    return params.get("variantOf") or (params.get("cut") or {}).get("of") or curve["uid"]


def rational_text(value: Fraction) -> str:
    return (
        str(value.numerator) if value.denominator == 1 else f"{value.numerator}/{value.denominator}"
    )


def analyse_rows(curve: dict) -> dict:
    speed_x = trim([Fraction(c) for c in curve.get("speedX") or []])
    speed_y = trim([Fraction(c) for c in curve.get("speedY") or []])
    roots_x = rational_roots(speed_x)
    roots_y = rational_roots(speed_y)
    common = gcd(speed_x, speed_y)
    denominators = [r.denominator for r in roots_x + roots_y if r != 0]
    grid = math.lcm(*denominators) if denominators else None
    result = {
        "uid": curve["uid"],
        "name": curve["name"],
        # The project's convention (scripts/grade_set.py): a curve's degree is the
        # degree of its stored speed polynomial, not of the position.
        "degree": max(degree(speed_x), degree(speed_y)),
        "speedDegreeX": degree(speed_x),
        "speedDegreeY": degree(speed_y),
        "scalarX": int(speed_x[-1]) if speed_x else 0,
        "scalarY": int(speed_y[-1]) if speed_y else 0,
        "stationsX": real_root_count(speed_x),
        "stationsY": real_root_count(speed_y),
        "rationalStationsX": [rational_text(r) for r in roots_x],
        "rationalStationsY": [rational_text(r) for r in roots_y],
        "repeated": multiplicities(speed_x, roots_x) | multiplicities(speed_y, roots_y),
        "cusps": real_root_count(common),
        "speedKindX": symmetry(speed_x),
        "speedKindY": symmetry(speed_y),
        "grid": grid,
        "widthPct": curve.get("widthPct") or 0,
        "plus": curve.get("plus") or 0,
        "minus": curve.get("minus") or 0,
        "profile": curve.get("profile") or "default",
        "starred": bool(curve.get("starred")),
    }
    # the construction, read off the stations: an outer mirrored pair, an optional
    # inner pair, and the centre 1/2 with its multiplicity. This is the whole
    # vocabulary of the band; the degree is the sum of the multiplicities.
    centre = result["repeated"].get("1/2", 0)
    positives = sorted({r for r in roots_y if r < Fraction(1, 2)})
    result["centreMultiplicity"] = centre
    result["outer"] = rational_text(positives[0]) if positives else None
    result["inner"] = rational_text(positives[1]) if len(positives) > 1 else None
    result["doubles"] = [t for t, m in result["repeated"].items() if m >= 2]
    result["reducible"] = result["speedKindX"] in ("even", "odd", "constant") and result[
        "speedKindY"
    ] in ("even", "odd", "constant")
    result["graph"] = result["stationsX"] == 0
    return result


def analyse_path(curve: dict) -> dict:
    params = curve.get("params") or {}
    return {
        "uid": curve["uid"],
        "name": curve["name"],
        "p": params.get("p"),
        "q": params.get("q"),
        "use": params.get("use") or "radius",
        "block": params.get("block") or "",
        "cuts": len(params.get("cuts") or []),
        "crossings": params.get("crossings") or 0,
        "points": len(curve.get("path") or []),
        "plain": (curve.get("formula") or {}).get("plain") or "",
        "note": curve.get("note") or "",
    }


def main() -> None:
    registry = {
        curve["uid"]: curve
        for curve in json.loads((ROOT / "workbench" / "curve-registry.json").read_text())["curves"]
    }
    marked = read_chosen()
    seen: dict[str, int] = {}
    folded: dict[str, str] = {}
    for uid, importance in marked:
        if uid not in registry:
            continue
        root = parent_of(registry[uid])
        seen[root] = max(seen.get(root, 0), importance)
        if uid != root:
            folded[uid] = root

    rows, paths = [], []
    for uid in sorted(seen):
        curve = registry[uid]
        if curve.get("kind") == "path":
            paths.append(analyse_path(curve))
        else:
            rows.append(analyse_rows(curve))

    degrees = Counter(one["degree"] for one in rows)
    cusp_curves = [one for one in rows if one["cusps"] > 0]
    profiles = Counter(one["profile"] for one in rows)
    grid_counts = Counter(one["grid"] for one in rows)
    pairs = Counter(f"p={one['p']}, q={one['q']}" for one in paths)

    summary = {
        "marked": len(marked),
        "distinct": len(seen),
        "folded": folded,
        "rows": len(rows),
        "paths": len(paths),
        "importance10": sum(1 for value in seen.values() if value == 10),
        "degrees": {str(k): v for k, v in sorted(degrees.items())},
        "cusped": [one["uid"] for one in cusp_curves],
        "speedKinds": dict(
            Counter(f"x {one['speedKindX']} / y {one['speedKindY']}" for one in rows)
        ),
        "reducible": sum(1 for one in rows if one["reducible"]),
        "centre": dict(Counter(one["centreMultiplicity"] for one in rows)),
        "outer": dict(Counter(one["outer"] for one in rows)),
        "inner": dict(Counter(one["inner"] for one in rows)),
        "doubled": dict(Counter(t for one in rows for t in one["doubles"])),
        "graphs": sum(1 for one in rows if one["graph"]),
        "profiles": dict(profiles),
        "grids": {str(k): v for k, v in sorted(grid_counts.items(), key=lambda kv: str(kv[0]))},
        "pairs": dict(pairs),
        "stationCounts": dict(Counter(f"{one['stationsX']}+{one['stationsY']}" for one in rows)),
    }

    # the grammar of the station sets: every rational denominator that appears
    denominators = Counter()
    for one in rows:
        for text in one["rationalStationsX"] + one["rationalStationsY"]:
            value = Fraction(text)
            if value != 0:
                denominators[value.denominator] += 1

    payload = {
        "format": "picks-analysis/1",
        "note": (
            "The operator's ** picks, exact from the registry. "
            "A trimmed plate counts as its parent."
        ),
        "summary": summary,
        "stationDenominators": {str(k): v for k, v in sorted(denominators.items())},
        "rows": rows,
        "paths": paths,
    }
    out = ROOT / "workbench" / "picks-analysis.json"
    out.write_text(json.dumps(payload, indent=1) + "\n")
    print(
        f"{summary['marked']} marks, {summary['distinct']} curves: "
        f"{summary['rows']} rows, {summary['paths']} paths · degrees {summary['degrees']}"
    )
    print(
        f"cusps: {len(cusp_curves)} curves {summary['cusped']} · "
        f"reducible {summary['reducible']}"
    )
    print(f"denominators: {payload['stationDenominators']}")


if __name__ == "__main__":
    main()
