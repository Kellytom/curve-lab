# The theory: from a catalogue curve to a quintic, and then to cubics

Rewritten 2026-11-30 after the operator's corrections. This file states the
method; it does not ask which method to use. Terms follow the standard ones, with
the project's word in brackets.

## The statement

A catalogue curve is a point moving from one end to the other, with a sideways
speed and an upward speed. The degree counts the moments a speed is zero, a flat
one twice.

Thirty of the forty station picks are symmetric about their middle. **Cutting in
half is exact**: describe one half, mirror it, and the other half is exact — no
deviation, half the work. The half cut does not lower the degree (a piece of a
degree-9 curve is still degree 9), because the shortened formula lives in the
squared distance from the middle and carries a square root.

**A quarter is not a symmetry cut for these curves.** A second exact cut needs a
second line of symmetry; the test is exact and none of the 40 passes it. A
quarter is a shorter span, and a span cut divides the deviation by `2^(2d)`.

A quintic is six points, exact for a curve of degree 5 or less — six of the
forty. Above that the half is fitted per span, the deviation falling by `2^d` per
halving. Inkscape's cubics are never exact — a cubic's third derivative is
constant — and are bounded and counted: 18 to 22 per pick.

The family steps is the other tool: adding or removing a mirrored pair, or
stepping the middle's flatness, moves the degree by 2 exactly and produces a
different curve.

## 0. Words

| standard term | project word | means |
| --- | --- | --- |
| degree of a polynomial | — | the highest power: cubic 3, quintic 5. |
| speed polynomial | speed | `x'(t)`, `y'(t)`: how fast the point moves sideways and up. |
| stationary point | **station** | a moment when a speed is zero — where the curve turns or goes flat. |
| root of multiplicity 2 | doubled station | the speed touches zero and turns back: a flat spot. |
| control point | — | one of the numbers that defines a Bézier curve. |
| cubic Bézier | cubic | four control points; the only smooth piece Inkscape stores. |
| quintic Bézier | quintic | six control points. |
| deviation | **miss** | the furthest the drawn curve is from the real one. |
| segment | span | one piece of a chain. |

**Degree, always qualified.** The catalogue calls a curve "degree 5" when its
**speed** polynomial has degree 5. The **position** is one degree higher. This
file writes "speed degree" or "position degree", never a bare "degree".

## 1. What a catalogue curve is

A curve is a point moving over `t` from 0 to 1. Its sideways and upward speeds
are polynomials with integer coefficients. The position is their integral.

The speeds are written as a scalar times a product of factors `(t − r)`. Each
`r` is a stationary point. A repeated factor is a flat spot.

**The degree is the sum of those multiplicities.** That is the whole construction:

```
degree (speed) = (number of distinct stationary points) + (repeats)
```

For the symmetric band the stationary points are always:

- a mirrored **pair** `a, 1−a` (the `1of10`, `1of4` in the names), optionally a
  second mirrored pair `b, 1−b`;
- the **centre** `1/2`, with a multiplicity (the `-1`, `-3`, `-4` in the names).

## 2. Steps of two

The construction moves in steps of two, for two independent reasons:

| move | exact? | degree |
| --- | --- | --- |
| add or remove one mirrored pair | yes, same family | ±2 |
| raise or lower the centre multiplicity by one step (1, 3, 5) | yes, same family | ±2 |

The steps are therefore:

| pairs | centre ×1 | ×3 | ×5 |
| --- | ---: | ---: | ---: |
| one pair | 3 | 5 | 7 |
| two pairs | 5 | 7 | **9** |

**It is a grid, not a line.** Degree 5 is either one pair with a tripled centre or
two pairs with a simple centre; degree 7 likewise. Two different curves can carry
the same degree. Climbing the steps means choosing which of the two moves to
make.

Within the centred family every step is odd. The single even degree in the picks
is `c-0055`, centre ×4 — the exception, not a step.

The picks stand at: centre ×1, 15 curves; ×3, 15; ×4, 1. No ×5, so no degree-9
station curve has been picked. A nonic is one exact step away.

**Each move is exact and produces a different shape.** Removing a pair or lowering
the centre is not a simplification of the curve; it is a neighbour in the family.

### Going down from the nonic

The conversion goes one way: **the nonic is the source, and every step is
the nonic seen at a lower degree.** Nothing is built upward.

| step | degree | what it matches at each end of a span |
| --- | ---: | --- |
| nonic | 9 | value, slope, curvature, rate of curvature change (4) |
| septic | 7 | value, slope, curvature (3) |
| quintic | 5 | value, slope (2) |
| cubic | 3 | value, slope (1) |

Each step is the Hermite interpolant of the nonic on the span, matching that many
derivatives at both ends. The join is smooth to the same order by construction, so
no seam is introduced.

**The deviation falls as `h^(2k+2)`**, `k` the number of derivatives matched: the
cubic by `h⁴`, the quintic by `h⁶`, the septic by `h⁸`. Measured on a nonic built
from `c-0055` by adding the pair at 1/5 (two pairs, centre ×4, position 9), as a
share of the curve's extent:

| spans | cubic | quintic | septic |
| --- | ---: | ---: | ---: |
| 1 | 1.7 | 2.6 | 1.2 |
| 2 | 6.3e−1 | 2.4e−1 | 1.4e−2 |
| 4 | 1.4e−1 | 9.0e−3 | 7.2e−5 |
| 8 | 1.7e−2 | 2.1e−4 | 3.1e−7 |

Once the spans are short enough each halving divides the septic step by about 256,
the quintic by 64, the cubic by 16. The constants are large on the whole curve
because the polynomial's coefficients are large against the curve's size; the
span is what brings them down.

**Each step is taken from the nonic, not from the step above.** A quintic derived
from the septic carries the septic's deviation and adds its own; a quintic derived
from the nonic carries only its own. The steps are four views of one curve, not a
stack.

**A step at or above the curve's own degree is exact.** The septic `c-0055`
reproduces to zero at the septic step — the zero in its table — and that is the
only kind of exact step there is.

## 3. Symmetry: the half cut, and the quarter

Of the 40 station picks, 30 are a **reflection in a vertical line**:

```
x(1−t) = X − x(t)      y(1−t) = y(t)
```

Three are half-turns (`m-arch`, `w-arch`, `lace-1of10-4`); seven have no symmetry
(the imported fits).

For the 30 mirrored curves **cutting in half is exact** and it is the first step of
every conversion:

- **one half determines the other**, so the control points of the right half,
  mirrored, are the left half — exactly, no deviation;
- the **work halves**, because only one half is computed.

The half cut does **not** lower the degree. A piece of a degree-`d` polynomial is
still degree `d`. What does shorten is the formula in the squared variable
`v = (t − 1/2)²`:

```
x = X/2 + u·R(v)        y = y(1/2) + S(v)
```

where `u = ±√v`. `S` is a polynomial in `v` and is short. But `x` carries the
square root of `v`, and no Bézier holds a square root. That is the exact reason a
half cut cannot turn a 9-degree curve into a 5-degree curve.

### The quarter

A second exact cut needs a second line of symmetry. The test is exact: after the
half cut, write the half in `v = (t − 1/2)²` and ask whether its formula is
unchanged under `v → 1/4 − v` (the mirror of the half's own span).

Checked on all 40 station picks: **none of the band curves passes it.** The one
rational near-hit is `euler-fit`, an imported curve whose axis sits at the
endpoint 0, and it has irrational stationary points, so the test cannot decide
it — and it is not a band curve.

So a quarter is **not a symmetry cut here**. It is a span cut: two halvings, which
divide the deviation by `2^(2d)` (4096 on a degree-6 curve). It is useful and it is
not exact. The half is exact; the quarter is only shorter.

## 4. The quintic

A quintic is six control points, position degree 5.

**Exact when the curve is position degree ≤ 5.** Six of the 40 picks: three at
position 3 (the arches) and three at position 4 (`wave3`, `amper`, `knot-6`). The
conversion is degree elevation, exact in rational arithmetic.

**Fitted otherwise**, with a deviation that cannot be zero: the closest degree-5
curve to a degree-`d` polynomial on a span of length `h` is at least

```
|a_d| · h^d / 2^(2d−1)
```

away, `a_d` the leading coefficient. Cutting into `n` spans of length `h = 1/n`
makes the deviation fall as `n^-d`. Measured on the picks, as a share of the
curve's extent:

| pick | position degree | 1 span | 2 | 4 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `c-0022 wave3` | 4 | **0** | 0 | 0 | 0 |
| `c-0028 lace-2-eight-3` | 6 | 1.4e−1 | 2.2e−3 | 3.4e−5 | 5.3e−7 |
| `c-0060 lace-arch-x-1` | 6 | 2.6e−1 | 4.1e−3 | 6.4e−5 | 1.0e−6 |
| `c-0072 lace-1of12-2x1of3-1` | 8 | 2.6e−1 | 3.2e−2 | 1.1e−3 | 2.2e−5 |

The 1-span column is the whole curve, and the whole curve is never the object: the
half cut comes first, so 2 spans means one half fitted. The law is `n^-d`, so the
count is computable: `n = ⌈(|a_d| / (2^(2d−1)·ε·extent))^(1/d)⌉`.

## 5. The cubics

Inkscape stores cubics only. Two facts settle the cubic step:

1. **A cubic's third derivative is constant.** Two cubics sharing a third
   derivative at a join share it everywhere, so the joined curve is one cubic.
   No chain of cubics is exactly a quintic. This is proved, not assumed.
2. **The deviation has a bound.** A C1 cubic Hermite segment is within
   `h⁴/384 · max|q⁗|` of the quintic per coordinate; the C2 chain the lab draws is
   within `5h⁴/384 · max|q⁗|`. `q⁗` of a quintic is linear, so its maximum is one
   of two endpoint values — exact and cheap.

Span count: `n_c = ⌈(5·max|q⁗| / (384·ε_c))^(1/4)⌉`. At a deviation of 1e−3 of
the extent, measured: `c-0028` with 4 quintic spans → 18 cubics; `c-0060` with 4 →
18; `c-0072` with 6 → 22.

**The cubic step is where exactness ends.** The quintic can be exact; the cubics
never are — except when the quintic is a degree-elevated cubic (a parabola, a
bowl), which the sheet already detects.

## 6. What is proved impossible

- **Exact degree reduction.** A degree-9 curve is not a degree-5 curve, and no
  change of parameter makes it one. The half cut does not change this.
- **Exact cubics.** A cubic chain cannot reproduce a general quintic (constant
  third derivative).
- **Recovery from the drawing.** The six control points are the record; the cubic
  chain is a drawing of them.

## 7. The method (decided)

For converting a catalogue curve to something Inkscape can hold, the order is
fixed:

1. **Cut in half (the half cut).** Take the right half; mirror the control points for
the left. Exact. The quarter is a span cut, not a half cut.
2. **Quintic per span.** Elevate if position degree ≤ 5. Otherwise split the half
   into `n` spans and fit each span with six points; the deviation is bounded by
   the floor in §4 and reported.
3. **Cubic chain per quintic span.** C2 chain, bounded by §5 and reported.
4. **Record.** The contract's curve carries the six control points per span, the
   deviation per span, the chain deviation, and the span counts they were measured
   at. A number without its span count is not recorded.

The family steps (§2) is the design tool, not the conversion: it makes a real
degree-5 or degree-9 curve exactly, and that curve then goes through steps 1–4.

## 8. Implementation plan

**Inputs.** `workbench/curve-registry.json`, a pick's uid, and a target deviation
`ε` as a fraction of the curve's extent.

**Outputs.** `workbench/quintic-from-catalogue.json` in the `curve-lab.quintic/1`
shape: one curve per pick, `spans[]` of six control points, `fitError`,
`chainDeviation`, and the span counts.

**Work order.**
1. Exact power → Bernstein conversion (the formula in §4), beside `fit_chain`
   rather than in a new module.
2. `scripts/catalogue_quintic.py`: half cut, split, fit, ascending span count until
   the deviation is under `ε`.
3. Cubic chain: reuse `curve_lab/bezier.py` (`fit_chain`, `span_error`,
   `path_deviation`). One chain implementation, not two.
4. Write the record; run the contract check.

**Checks, each able to fail.**

| check | command | passes when |
| --- | --- | --- |
| contract | `.venv/bin/python scripts/check_quintic_contract.py workbench/quintic-from-catalogue.json --strict` | exit 0 |
| exact case | `c-0022` against direct elevation | control points equal to 1e−12 |
| deviation floor | `scripts/catalogue_quintic.py --check` | every measured deviation ≤ 3× the floor |
| half cut | re-fit with mirrored control points | max deviation ≤ 1e−9 of extent |
| chain | re-sample the cubic chain | max deviation ≤ recorded + 1e−12 |

Acceptance: `wave3` exact; `lace-2-eight-3` at four spans and
`lace-1of12-2x1of3-1` at six spans each under 1e−3 of extent with ≤ 24 cubics;
endpoints and end tangents equal to the exact curve to 1e−12.
