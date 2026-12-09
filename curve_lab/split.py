# SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
# A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
# them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
"""The even-odd split: a polynomial curve written at half its degree, exactly.

With `w = 2t − 1` and `u = w²`, every polynomial is

    p(t) = E(u) + w·O(u)

and `deg E ≤ ⌊n/2⌋`, `deg O ≤ ⌊(n−1)/2⌋`. The identity is a change of variable,
so `E` and `O` rebuild `p` coefficient for coefficient. A curve is its own mirror
image about the line `x = c` exactly when `E_x` is constant and `O_y` is zero.

Everything here is a `Fraction`. Nothing samples, and no number is measured.

    python -m curve_lab.split c-0055        # the breakdown for one uid
    python -m curve_lab.split --chosen      # every chosen curve that is mirrored
"""

from __future__ import annotations

import json
import sys
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def split(p: list[Fraction]) -> tuple[list[Fraction], list[Fraction]]:
    """p(t) = E(u) + w·O(u). Returns (E, O) in ascending powers."""
    q = _shift(p, Fraction(1, 2))  # t = s + 1/2, so q holds p in powers of s
    even: list[Fraction] = []
    odd: list[Fraction] = []
    for k, c in enumerate(q):
        if k % 2 == 0:
            even.append(c / Fraction(4) ** (k // 2))  # s^(2j) = u^j / 4^j
        else:
            odd.append(c / Fraction(2) ** k)  # s^(2j+1) = w·u^j / 2^(2j+1)
    return _trim(even), _trim(odd)


def rebuild(even: list[Fraction], odd: list[Fraction]) -> list[Fraction]:
    """The coefficient list of E(u) + w·O(u) in t. The inverse of split()."""
    n = max(2 * (len(even) - 1), 1 + 2 * (len(odd) - 1), 0)
    total = [Fraction(0)] * (n + 1)
    for j, c in enumerate(even):
        total = _add(total, _w_power(c, 2 * j))
    for j, c in enumerate(odd):
        total = _add(total, _w_power(c, 2 * j + 1))
    return _trim(total)


def mirror_axis(x: list[Fraction], y: list[Fraction]) -> Fraction | None:
    """The line x = c when the curve equals its own mirror image, else None."""
    ex, _ = split(x)
    _, oy = split(y)
    if _degree(ex) == 0 and _degree(oy) == -1:
        return ex[0]
    return None


def content_degrees(x: list[Fraction], y: list[Fraction]) -> tuple[int, int, int, int]:
    """The four degrees: E_x, O_x, E_y, O_y."""
    ex, ox = split(x)
    ey, oy = split(y)
    return _degree(ex), _degree(ox), _degree(ey), _degree(oy)


def summary(x: list[Fraction], y: list[Fraction]) -> dict:
    """The curve's own degree, its content degree, and its mirror axis.

    `degree` is the highest power of `t` the curve actually uses. `content` is
    the highest degree of the split parts, so one step of content is two steps
    of degree. The curve is exactly described at every degree at or above its
    own, and at a lower degree only when the higher coefficients vanish — which
    is the condition the plan calls a step down.
    """
    ex, ox = split(x)
    ey, oy = split(y)
    degree = max(_degree(x), _degree(y))
    content = max(_degree(ex), _degree(ox), _degree(ey), _degree(oy))
    axis = mirror_axis(x, y)
    return {
        "degree": degree,
        "content": content,
        "mirror_x": None if axis is None else str(axis),
        "exact_at": f"every degree at or above {degree}",
        "step_down": "the {0} coefficients of E and O are zero".format(
            "u^" + str(content) if content > 0 else "u^0"
        ),
    }


def curve_from_rows(
    speed_x: list[Fraction] | list[int],
    speed_y: list[Fraction] | list[int],
    origin: tuple[Fraction, Fraction] = (Fraction(0), Fraction(0)),
) -> tuple[list[Fraction], list[Fraction]]:
    """The position polynomials, integrated from the stored derivative rows."""

    def integrate(rows) -> list[Fraction]:
        out = [Fraction(0)] * (len(rows) + 1)
        for k, value in enumerate(rows):
            out[k + 1] = Fraction(value) / (k + 1)
        return out

    x = integrate(speed_x)
    y = integrate(speed_y)
    x[0] = Fraction(origin[0])
    y[0] = Fraction(origin[1])
    return _trim(x), _trim(y)


SUPERSCRIPT = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹", "0123456789")


def parse_formula(text: str) -> list[Fraction]:
    """Read a printed formula such as `x(t) = −8t + 48t² − 352/3t³`.

    The printed formula is the curve. The stored coefficient rows are a
    generated copy of its derivative and do not always agree with it, so the
    page reads the formula that is printed and nothing else.
    """
    if "=" in text:
        text = text.split("=", 1)[1]
    text = text.replace("−", "-").translate(SUPERSCRIPT).replace(" ", "")
    text = text.replace("+", " + ").replace("-", " - ")
    terms = text.split()
    coeffs: dict[int, Fraction] = {}
    sign = 1
    for term in terms:
        if term == "+":
            sign = 1
            continue
        if term == "-":
            sign = -1
            continue
        if term.startswith("+"):
            term = term[1:]
        elif term.startswith("-"):
            sign = -sign
            term = term[1:]
        number = ""
        rest = term
        while rest and (rest[0].isdigit() or rest[0] == "/"):
            number += rest[0]
            rest = rest[1:]
        if rest.startswith("*"):
            rest = rest[1:]
        if rest.startswith("t"):
            tail = rest[1:].lstrip("^")
            power = int(tail) if tail else 1
            value = Fraction(number) if number else Fraction(1)
        else:
            power = 0
            value = Fraction(rest or number or "0")
        coeffs[power] = coeffs.get(power, Fraction(0)) + sign * value
        sign = 1
    if not coeffs:
        return [Fraction(0)]
    return _trim([coeffs.get(k, Fraction(0)) for k in range(max(coeffs) + 1)])


def split_formula(printed: str) -> tuple[list[Fraction], list[Fraction]]:
    """The two polynomials of `x(t) = … ;  y(t) = …`."""
    left, _, right = printed.partition(";")
    return parse_formula(left), parse_formula(right)


SUPER = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")


def format_poly(p: list[Fraction], name: str = "p") -> str:
    """`x(t) = 2t − 5/2t² + …`, in the printed form the page uses."""
    terms: list[tuple[Fraction, int]] = [(c, k) for k, c in enumerate(p) if c != 0]
    if not terms:
        return f"{name}(t) = 0"
    parts = []
    for index, (c, k) in enumerate(terms):
        mag = abs(c)
        number = (
            f"{mag.numerator}" if mag.denominator == 1 else f"{mag.numerator}/{mag.denominator}"
        )
        if k == 0:
            body = number
        elif k == 1:
            body = f"{number}t"
        else:
            body = f"{number}t{str(k).translate(SUPER)}"
        if index == 0:
            parts.append(("−" if c < 0 else "") + body)
        else:
            parts.append((" − " if c < 0 else " + ") + body)
    return f"{name}(t) = " + "".join(parts)


def _shift(p: list[Fraction], h: Fraction) -> list[Fraction]:
    """Coefficients of p(t + h), ascending."""
    out = [Fraction(0)] * len(p)
    for j, c in enumerate(p):
        if c == 0:
            continue
        binom = Fraction(1)
        for k in range(j + 1):
            out[k] += c * binom * h ** (j - k)
            binom = binom * (j - k) / (k + 1)
    return out


def _w_power(c: Fraction, k: int) -> list[Fraction]:
    """c·w^k as a polynomial in t, ascending. w = 2t − 1."""
    out = [Fraction(0)] * (k + 1)
    binom = Fraction(1)
    for i in range(k + 1):
        out[i] = c * binom * Fraction(2) ** i * (Fraction(-1) ** (k - i))
        binom = binom * (k - i) / (i + 1)
    return out


def _add(a: list[Fraction], b: list[Fraction]) -> list[Fraction]:
    n = max(len(a), len(b))
    return [(a[i] if i < len(a) else 0) + (b[i] if i < len(b) else 0) for i in range(n)]


def _trim(p: list[Fraction]) -> list[Fraction]:
    while len(p) > 1 and p[-1] == 0:
        p = p[:-1]
    return p


def _degree(p: list[Fraction]) -> int:
    for i in range(len(p) - 1, -1, -1):
        if p[i] != 0:
            return i
    return -1


def breakdown(speed_x, speed_y, origin=(0, 0), name: str = "") -> dict:
    x, y = curve_from_rows(speed_x, speed_y, origin)
    ex, ox = split(x)
    ey, oy = split(y)
    axis = mirror_axis(x, y)
    return {
        "name": name,
        "x": [str(c) for c in x],
        "y": [str(c) for c in y],
        "x_text": format_poly(x, "x"),
        "y_text": format_poly(y, "y"),
        "origin": [str(origin[0]), str(origin[1])],
        "E_x": [str(c) for c in ex],
        "O_x": [str(c) for c in ox],
        "E_y": [str(c) for c in ey],
        "O_y": [str(c) for c in oy],
        "centred_text": curve_text(*centre(x, y)[2:]),
        "mid": [str(centre(x, y)[0]), str(centre(x, y)[1])],
        "E_x_text": format_poly(ex, "E_x"),
        "O_x_text": format_poly(ox, "O_x"),
        "E_y_text": format_poly(ey, "E_y"),
        "O_y_text": format_poly(oy, "O_y"),
        "deg_E_x": _degree(ex),
        "deg_O_x": _degree(ox),
        "deg_E_y": _degree(ey),
        "deg_O_y": _degree(oy),
        "mirror_x": None if axis is None else str(axis),
        "levels": summary(x, y),
    }


def registry_curves() -> dict[str, dict]:
    path = ROOT / "workbench" / "curve-registry.json"
    return {c["uid"]: c for c in json.loads(path.read_text())["curves"]}


def evaluate(poly: list[Fraction], t: Fraction) -> Fraction:
    """Put t in: the sum of cₖ·tᵏ, highest power first."""
    value = Fraction(0)
    for coefficient in reversed(poly):
        value = value * t + coefficient
    return value


def centre(
    x: list[Fraction], y: list[Fraction]
) -> tuple[Fraction, Fraction, list[Fraction], list[Fraction]]:
    """Move the point at t = 1/2 to the origin. Returns (mid_x, mid_y, centred_x, centred_y).

    This is a change of view, not a change of curve: adding the offset back gives the
    printed formula exactly. The offset is the midpoint, and it is recorded beside the
    centred formula so the curve is never left unplaced.
    """
    mid_x = evaluate(x, Fraction(1, 2))
    mid_y = evaluate(y, Fraction(1, 2))
    centred_x = list(x)
    centred_y = list(y)
    centred_x[0] -= mid_x
    centred_y[0] -= mid_y
    return mid_x, mid_y, _trim(centred_x), _trim(centred_y)


def curve_text(x: list[Fraction], y: list[Fraction]) -> str:
    """`x(t) = …;  y(t) = …`, the form the page and the database both print."""
    return f"{format_poly(x, 'x')};  {format_poly(y, 'y')}"


def snapshot(x: list[Fraction], y: list[Fraction], name: str = "") -> dict:
    """The report for two polynomials: the split, the axis, the degrees."""
    ex, ox = split(x)
    ey, oy = split(y)
    axis = mirror_axis(x, y)
    return {
        "name": name,
        "x": [str(c) for c in x],
        "y": [str(c) for c in y],
        "x_text": format_poly(x, "x"),
        "y_text": format_poly(y, "y"),
        "origin": [str(x[0]), str(y[0])],
        "E_x": [str(c) for c in ex],
        "O_x": [str(c) for c in ox],
        "E_y": [str(c) for c in ey],
        "O_y": [str(c) for c in oy],
        "centred_text": curve_text(*centre(x, y)[2:]),
        "mid": [str(centre(x, y)[0]), str(centre(x, y)[1])],
        "E_x_text": format_poly(ex, "E_x"),
        "O_x_text": format_poly(ox, "O_x"),
        "E_y_text": format_poly(ey, "E_y"),
        "O_y_text": format_poly(oy, "O_y"),
        "deg_E_x": _degree(ex),
        "deg_O_x": _degree(ox),
        "deg_E_y": _degree(ey),
        "deg_O_y": _degree(oy),
        "mirror_x": None if axis is None else str(axis),
        "levels": summary(x, y),
    }


def write_page(registry: dict[str, dict]) -> int:
    """The formulae, origin, axis and degrees for every curve the page lists."""
    analysis = json.loads((ROOT / "workbench" / "picks-analysis.json").read_text())
    printed = {row["uid"]: row.get("formula") or "" for row in analysis["rows"]}
    plates = json.loads((ROOT / "data" / "curves.json").read_text())["rows"]
    plate_formula = {row["uid"]: (row.get("formula") or {}).get("plain") or "" for row in plates}

    out = []
    for row in analysis["rows"]:
        uid = row["uid"]
        record = registry.get(uid)
        if not record or record.get("kind") != "rows":
            continue
        printed_formula = plate_formula.get(uid) or printed.get(uid, "")
        if printed_formula:
            x, y = split_formula(printed_formula)
            one = snapshot(x, y, name=record.get("name", uid))
        else:
            one = breakdown(record["speedX"], record["speedY"], name=record.get("name", uid))
        one["uid"] = uid
        one["degree"] = one["levels"]["degree"]
        one["content"] = one["levels"]["content"]
        one["axis"] = one["levels"]["mirror_x"]
        one["printed"] = printed_formula
        one["x_rows"] = record["speedX"]
        one["y_rows"] = record["speedY"]
        out.append(one)
    target = ROOT / "workbench" / "picks-formulae.json"
    target.write_text(
        json.dumps({"format": "curve-lab.picks-formulae/1", "curves": out}, indent=1) + "\n"
    )
    print(f"{len(out)} curves -> {target.relative_to(ROOT)}")
    return 0


def main(argv: list[str]) -> int:
    import argparse

    ap = argparse.ArgumentParser(description="the even-odd split of one curve")
    ap.add_argument("uid", nargs="?")
    ap.add_argument("--chosen", action="store_true", help="every chosen curve that is mirrored")
    ap.add_argument(
        "--write-page",
        action="store_true",
        help="write workbench/picks-formulae.json for the picks page",
    )
    args = ap.parse_args(argv)
    registry = registry_curves()

    if args.write_page:
        return write_page(registry)

    if args.chosen:
        import sqlite3

        db = sqlite3.connect(ROOT / "app" / "prisma" / "dev.db")
        chosen = [r[0] for r in db.execute("select uid from Note where chosen=1 order by uid")]
        for uid in chosen:
            record = registry.get(uid)
            if not record or record.get("kind") != "rows":
                continue
            try:
                one = breakdown(record["speedX"], record["speedY"], name=record.get("name", uid))
            except (TypeError, ValueError):
                continue
            if one["mirror_x"] is not None:
                print(uid, record.get("name", ""), "axis", one["mirror_x"], "levels", one["levels"])
        return 0

    if not args.uid:
        ap.error("give a uid, or --chosen")
    record = registry.get(args.uid)
    if not record:
        print(f"no curve {args.uid}", file=sys.stderr)
        return 1
    one = breakdown(record["speedX"], record["speedY"], name=record.get("name", args.uid))
    print(json.dumps(one, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
