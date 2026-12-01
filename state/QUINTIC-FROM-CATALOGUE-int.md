# From a catalogue curve to a quintic and then cubics, for Inkscape

Written 2026-11-30. No code in this file; it is the theory and the plan. The
right-hand half already exists (`inkscape/quintic_math.py`, the C2 chain, the
contract); this closes the left half, catalogue → quintic.

## 0. The words

Some of the project's words are not the standard ones. This file uses the
standard term first and keeps the project's word in brackets, so the two can be
told apart.

| standard term | project word | means |
| --- | --- | --- |
| degree of the polynomial | — | the highest power. A quintic has degree 5, a cubic 3. |
| speed polynomial | speed | `x'(t)`, `y'(t)`: how fast the point moves sideways and up. |
| stationary point | **station** | a moment when a speed is zero — where the curve turns, or goes flat. |
| root of multiplicity 2 | doubled stationary point | the speed touches zero and turns back: a flat spot, not a crossing. |
| cubic Bézier | cubic | four control points; the only smooth piece Inkscape stores. |
| quintic Bézier | quintic | six control points. |
| control point | — | one of the numbers that defines a Bézier curve. |
| deviation (maximum deviation) | **miss** | the furthest the drawn curve is from the real one. |
| segment | span | one piece of a chain. |

**One warning about "degree".** The catalogue calls a curve "degree 5" when its
**speed** polynomial has degree 5. A mathematician would call that curve degree
**6**, because the position is one degree higher than the speed. This file
therefore always writes "speed degree" or "position degree", never a bare
"degree".

## 1. What was blocking it

Three things, none of them missing mathematics — they were missing decisions:

1. **The two degrees were being said with one word.** The catalogue's degree is
   the degree of the **speed** polynomial (`scripts/grade_set.py`: six
   coefficients = degree 5). The quintic record's degree is the degree of the
   **position**. They differ by one: `d_position = d_speed + 1`. "Make the
   quintic" therefore means position degree 5, which comes from **speed degree
   4**, and only 6 of the 40 stationary-point picks are at or below it.
2. **One quintic cannot carry a sextic.** Not an implementation gap: the best
   uniform degree-5 approximation of a degree-d polynomial on a span of length
   `h` is at least `|a_d|·h^d / 2^(2d−1)` away (`a_d` the leading coefficient).
   For the picks that is 14–26% of the curve's extent. A single global quintic
   is not "the curve"; it is a different curve.
3. **The per-span error law had not been written down**, so nobody could say how
   many quintic spans a pick needs. It is `deviation ∝ h^d`, measured below.

## 2. The chain, in four steps

```
stationary-point form ──exact──▶ Bézier of degree d ──exact or fit──▶ quintic spans
      ──bound──▶ cubic chain ──▶ SVG path (y flipped once)
```

### Step A — exact Bézier from the stationary-point form

`x(t), y(t)` are polynomials with rational coefficients (the integral of the
integer speeds). Any polynomial of degree `d` is a Bézier of degree `d` with
control points

```
b_k = Σ_(j≤k) a_j · C(k,j) / C(d,j)
```

exact in `Fraction`. No approximation, no sampling. This is where the stationary-point
list stops being algebra and becomes a record.

### Step B — the quintic

- **position degree ≤ 5**: degree-elevate to 5 (`b'_k = (k/6)b_(k−1) +
  (1−k/6)b_k`). **Exact.** This covers 6 of the 40 stationary-point picks: 3 at position
  3 (the arches) and 3 at position 4 (`amper`, `knot-6`, `wave3`).
- **position degree > 5**: split `[0,1]` into `n` spans and fit each span with a
  degree-5 curve (interpolation at six Chebyshev nodes; the L² projection is the
  alternative and is 2.2× the optimal floor in practice). The floor is the
  Chebyshev bound, so the measured deviation can be checked against it:

| pick | position degree | 1 span | 2 | 4 | 8 | at n spans, deviation/extent |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `c-0022 wave3` | 4 | 0 | 0 | 0 | 0 | exact |
| `c-0028 lace-2-eight-3` | 6 | 1.4e−1 | 2.2e−3 | 3.4e−5 | 5.3e−7 | ∝ h⁶ |
| `c-0060 lace-arch-x-1` | 6 | 2.6e−1 | 4.1e−3 | 6.4e−5 | 1.0e−6 | ∝ h⁶ |
| `c-0072 lace-1of12-2x1of3-1` | 8 | 2.6e−1 | 3.2e−2 | 1.1e−3 | 2.2e−5 | ∝ h⁸ |

The 6→2 span drop is ×64 (2⁶); the 8→2 drop is ×8 at first and approaches 2⁸.
That is the law, not a coincidence.

**Choice of `n`.** For a target deviation `ε` as a fraction of the curve's extent,
`n ≈ (|a_d| / (2^(2d−1)·ε·extent))^(1/d)`, rounded up; then the measured deviation is
reported per span and the check compares it with `3×` the floor.

### Step C — each quintic span to cubics

A quintic is not a cubic and no chain of cubics is exact (the third derivative
of a cubic is constant; the page's C3 section already proves this). The chain is
an interpolation with a bound:

- **C1 cubic Hermite** per span (position and tangent at both ends): error
  `≤ h⁴/384 · max|q⁗|` per coordinate.
- **C2 chain** (what the lab and the extension draw): `≤ 5h⁴/384 · max|q⁗|`.

`q⁗` of a quintic is linear, so `max|q⁗|` is the larger of its two endpoint
values — exact and cheap. Span count `n_c = ⌈(5·max|q⁗| / (384·ε_c))^(1/4)⌉`.

At `ε_c = 10⁻³` of the extent, the measured chain sizes are:

| pick | quintic spans | cubic segments |
| --- | ---: | ---: |
| `c-0028` | 4 | 18 |
| `c-0060` | 4 | 18 |
| `c-0072` | 6 | 22 |

So one pick is 18–22 cubics for a 0.1% deviation. That is a normal Inkscape path.

## 3. What cannot be done, stated once

- **Exactness above position degree 5.** A sextic is not a quintic; the floor in
  step B is a theorem. The record must carry the deviation.
- **Exactness of the cubic chain.** The C3 argument already in
  `docs/QUINTIC-EXPLAINED.md` is final: two cubics with a shared third
  derivative are one cubic.
- **Recovery from the drawing.** The six points are the record; the chain is a
  drawing of them. Never reconstruct the quintic from the SVG.

## 4. Rules the builder must keep

1. **One flip.** The model is y up; the SVG is y down. Flip once, at output.
2. **The six points are control points**, not samples on the curve. The contract
   already says `frame.start.tangent = P1 − P0`.
3. **Symmetry survives.** The 30 vertical-mirror picks are mirrored in the
   stationary-point form; splitting at symmetric nodes (`t_i = 1 − t_(n−i)`) and fitting
   each span keeps the mirror to rounding. Check it on every curve.
4. **Endpoints and end tangents are exact** in step A and preserved by elevation;
   the fit may move them, so the fit is done per span with the endpoints pinned
   (Hermite at the ends, interpolation inside).
5. **The record carries the numbers**: `fitError` per span (quintic deviation), the
   chain deviation, the span count it was measured at. The contract's open question —
   `worstApproximationError` without a span count — is answered by writing both.

## 5. Implementation plan (one action, no code yet)

**Inputs.** `workbench/curve-registry.json` (speed polynomials), the pick's uid,
a target deviation `ε` as a fraction of extent, and the output dpi scale for the
final px number.

**Outputs.**
- `workbench/quintic-from-catalogue.json` in the contract shape
  (`curve-lab.quintic/1`), one curve per pick, `spans[]` of six control points,
  `fitError`, `chainMiss`, `spans` count.
- an SVG path string per curve (`M … C …`), written at 300 dpi units.

**Order of work.**
1. Step A: exact power → Bernstein conversion (the formula in §2). It is not in
   `curve_lab/bezier.py`, which starts from samples and tangents; it is small and
   belongs beside `fit_chain`.
2. Step B as `scripts/catalogue_quintic.py`, with the Chebyshev floor printed
   beside every deviation.
3. Step C: reuse `curve_lab/bezier.py` (`fit_chain`, `span_error`,
   `path_deviation`) — it already fits cubic spans to a callable with a
   tolerance. Do not write a second chain.
4. Write the record; run the contract check.

**Checks, each able to fail.**

| check | command | passes when |
| --- | --- | --- |
| contract | `.venv/bin/python scripts/check_quintic_contract.py workbench/quintic-from-catalogue.json --strict` | exit 0 |
| exact case | compare `c-0022` quintic with elevation | control points equal to 1e−12 |
| deviation floor | `scripts/catalogue_quintic.py --check` | every measured deviation ≤ 3× the Chebyshev floor |
| symmetry | the script re-fits with mirrored nodes | max deviation ≤ 1e−9 of extent |
| chain | re-sample the cubic chain | max deviation ≤ the stated `chainMiss` + 1e−12 |
| render | open the SVG in Inkscape, select a node | six-point spans remain editable cubics |

**Acceptance numbers.** One exact pick (`wave3`), one sextic (`lace-2-eight-3`,
4 spans, deviation ≤ 1e−4 of extent), one octic (`lace-1of12-2x1of3-1`, 6 spans,
deviation ≤ 1e−3), each chain ≤ 24 cubics, endpoints and tangents exact to 1e−12.

## 6. The only open question for the operator

Does the record want **one quintic per pick** (a visible few-percent deviation, one
record, six numbers) or **a chain of quintic spans** (a deviation under 0.1%, 4–6
records per pick)? The contract's `spans[]` allows either; the numbers say the
second is the honest one, and the first is only acceptable if the deviation is
printed on the curve.

## 7. The DeepSeek Max handoff, if it is taken

```
Action: build the left half only — scripts/catalogue_quintic.py, exact Bernstein
from the stationary-point form, per-span quintic fit, then reuse inkscape/quintic_math.py
for the chain. Write workbench/quintic-from-catalogue.json in the contract shape.
Proves: c-0022 is exact (elevation, 0 deviation); c-0028 at 4 spans and
c-0072 at 6 spans each deviation ≤ 1e-3 of extent and each chain ≤ 24 cubics;
endpoints and end tangents equal the exact curve to 1e-12; the contract check
passes with --strict; the symmetry check passes at 1e-9.
Fence: commit only scripts/catalogue_quintic.py, the exact-conversion helper,
the JSON it writes, and its test. Do not touch curve_lab/bezier.py's existing
functions, the extension, the schema, or the chain maths.
```
