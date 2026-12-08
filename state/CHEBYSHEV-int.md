# CHEBYSHEV-int — Chebyshev curves: the object, the legs, the joins, and the open question

Written 2026-12-07 while building `/chebyshev/`, on the operator's instruction:
"write the necessary information in the reading list so you dont have to find it
again..either in an existing file or a new one. we are investigating how modified
cheb curves might be the basis for all the curves we have found..."

This file is the one home for that knowledge. If a fact here disagrees with the
code, the code wins and this file is wrong.

## 1 · The object

A **Chebyshev curve** is two Chebyshev polynomials used as the coordinates:

    C_ab(t) = ( T_a(t), T_b(t) ),   t ∈ [−1, 1]

where `T_n` is the Chebyshev polynomial of the first kind, `T_n(cos θ) = cos nθ`.
So the pair is a Lissajous figure with whole-number frequencies, written exactly.
Every coefficient is a whole number:

    T1 = t
    T2 = 2t² − 1
    T3 = 4t³ − 3t
    T4 = 8t⁴ − 8t² + 1
    T5 = 16t⁵ − 20t³ + 5t
    T6 = 32t⁶ − 48t⁴ + 18t² − 1
    T7 = 64t⁷ − 112t⁵ + 56t³ − 7t
    T8 = 128t⁸ − 256t⁶ + 160t⁴ − 32t² + 1

A station at a rational `t` is an exact rational point (the rows are integers, so
`C(p/q)` has denominator dividing `q^deg`). The drawn path between stations is a
cubic chain and is approximate; the rows are the curve.

## 2 · The legs are exact

The two ends are corners of the square `[−1,1]²`, and the tangent at each end is a
whole-number vector:

    C_ab(1)   = (1, 1)
    C_ab(−1)  = ((−1)^a, (−1)^b)
    C_ab'(1)  = (a², b²)
    C_ab'(−1) = ((−1)^(a−1)·a², (−1)^(b−1)·b²)

That is the whole reason joins work without fitting: **a leg direction is an
integer pair**, so two legs can be made to meet at a chosen point and the angle
between them is computed from integers. The angle itself is irrational in general
(`atan2` of a cross and a dot), so it is printed as a measured number in degrees,
beside the exact pair.

The parity of `a` and `b` decides where the legs sit:

| parities | ends | shape of the curve |
|---|---|---|
| odd, even | (−1,1) and (1,1) — both on the top side | an arch hanging from two legs |
| even, odd | (1,−1) and (1,1) — both on the right side | an arch standing on its side |
| odd, odd | (−1,−1) and (1,1) — opposite corners | a diagonal sweep |
| even, even | both at (1,1) | the curve is traced twice (it is a polynomial in t²) |

Two exact facts that cost real time to find:

- **No Chebyshev leg is ever a p-triple direction.** A leg is `(a², b²)`, so a
  rational unit normal would need `a⁴ + b⁴` to be a square, and Fermat's theorem
  says it never is. Consequence: a circle with a rational centre and radius is
  never tangent to a Chebyshev leg. A circle terminal on a leg is a fitted join,
  labelled, never exact. A straight line is tangent exactly (any direction).
- **A 45° turn on whole numbers is one matrix, and it enlarges by √2.**
  `[[1,−1],[1,1]]` has determinant 2: it turns by 45° and scales by √2. There is
  no whole-number 45° rotation at scale 1, because `cos 45° = √2/2`. `[[1,−1],[1,1]]`
  applied twice is `2 · rot90`; applied eight times it is `16 · identity`.

## 3 · The joins (what the page draws)

All of these are integer matrices and integer translations on the rows, so every
piece is still one whole-number polynomial.

- **Cross of four.** One copy per quarter turn, with its `t = 1` leg at the
  centre. The four legs at the centre are `(a²,b²)` turned 90° at a time, so
  consecutive legs are **exactly 90°** apart. The arms themselves run along the
  four sides (for an even/odd pair) or the four corners.
- **Eye of two.** The curve and its reflection in its own chord line, sharing
  both leg points; one arch below the chord and one above — "one on top of the
  other". Both joins have the same angle for a symmetric pair: `T1,T2` gives
  **28.1°** at each point, from the tangents `(1,4)` arriving and `(−1,4)`
  leaving.
- **The turned cross.** The whole cross through `[[1,−1],[1,1]]`: the same figure
  at 45°, **√2 larger**. Drawn over the unturned cross at one scale, the growth
  is visible and the page says `×√2`.
- **Eight arms at 45°.** Each quarter turn is free; each 45° step between them is
  the expand, so the eight arms alternate size `2` and `2√2` (×1 and ×√2, four of
  each). The ring is exact and its points are at two distances.
- **Two different curves at one leg.** Every Chebyshev curve ends at `(1,1)`, so
  any two share that corner. `T1,T2` (leg `(1,4)`) joined to `T2,T3` (leg `(4,9)`)
  there is a **9.9°** corner; `T2,T3` to `T4,T5` is 8.7°.
- **Eye of two different curves.** Pairs in the same parity class share their chord,
  so one curve can be the top half and another the bottom. Measured joins (the same at
  both ends for these three pairs):
  `T1,T2` with `T3,T4` **43.4°**; `T1,T2` with `T5,T6` **48.8°**; `T4,T7` with
  `T6,T7` **125.6°** (a re-entrant corner). The legs' directions differ by less
  (15.3°, 20.7°, 18.2°); the mirror is what widens the join, and the two numbers are
  not the same number.
- **Chains.** Eyes can share a leg point and repeat along the chord — a lace strip
  from one rule — and a second cross four units along meets the first at a tip,
  because a mixed pair's tips sit on the axes at distance 2.


## 3a · Counterbalance — the pull to the centre (2026-12-07)

The operator: "use the idea of counterbalance to define the t curves; either pull or push to the
center... visually make an explaining vector or pull point.... or two curves that combine to
counterbalance".

- **The pull is `(C·C′)/|C|`**: the rate at which the distance to the centre changes. Negative is
  a pull in, positive a push out. The pull reverses exactly where `C·C′ = 0` — the nearest and
  farthest stations. `C·C′` is a whole-number polynomial, so the condition is exact.
- **It is two pulls added.** The horizontal pull `−x` (toward the y-axis) and the vertical pull
  `−y` (toward the x-axis) sum to the pull to the centre. At `(1/2, −1/2)` on T1,T2 both are
  `1/2`.
- **The counterbalancing pair.** `C_ab` and `C_ba` are each other's mirror in `y = x` (swapping
  the pair swaps the coordinates). Their sum stays on the diagonal, and
  `x + y = T_a + T_b = 2·cos((a+b)θ/2)·cos((a−b)θ/2)` — a product of two oscillations.
  Same parity: exactly `2·T_(a+b)/2·T_|a−b|/2`. Mixed parity: `(1 + t)·P`, the squared half-angle
  (the leg's own factor). The curve is on a diagonal wherever either factor vanishes.
- Checked: `tests/js/chebyshev-balance.test.ts` (the pull polynomial and its sign, the three
  reversals of T1,T2 at `0, ±√(3/8)`, the two factorisations exactly, the five zeros of T3+T5 as
  `2·T4·T1`, and the mirror pair).
- The page: `/chebyshev/` §11, `app/src/lib/chebyshev-balance.ts`, `app/src/components/ChebStrip.astro`.


## 3b · The speeds, and the integration rules (2026-12-07)

The operator: "are the speed curves something we could use on the chebyshev curves? ... how many
integration rules are there? only 2?"

- **A Chebyshev curve is the integral of its own speed pair.** `C_ab′ = (a·U_{a−1}, b·U_{b−1})`
  (`U` is the second-kind Chebyshev; `T_n′ = n·U_{n−1}`), so `C_ab = ∫(aU, bU)`. Our curves are the
  integral of `(u² − v², 2uv)`. The speed pairs are the same kind of object; the integration rule
  differs.
- **One family of rules, not two.** The natural rules are the integer powers of the complex speed,
  `σ = (u + iv)^k`, expanded by the binomial (exact in whole numbers). `k = 0` is a line; `k = 1` is
  the direct rule (the Chebyshev's own); **`k = 2` is the PH rule**, the only power whose length is a
  polynomial, `u² + v²`, hence the only exact arc length; `k ≥ 3` gives exact coordinates but the
  speed is `(u²+v²)^{k/2}`, not a polynomial. Ten named rules (identity, square, conjugate square,
  cube, fourth, coordinate squares, quarter-turned square, sum of squares, square+speed, difference)
  are implemented in `RULES` and drawn on one speed pair (T4, T7) as Figs 46–55 of `/chebyshev/`.
- **No Chebyshev curve is PH.** At the leg its speed squared is `a⁴ + b⁴` — 17, 706, 2657 for
  T1,T2 / T3,T5 / T4,T7 — and `a⁴ + b⁴` is never a perfect square (Fermat, the same fact as the
  no-tangent-circle result). So it has no polynomial speed and no speed pair reproduces it exactly.
- **Using its speeds anyway.** Feed `(aU, bU)` through the PH rule: an exact PH curve whose speed is
  `(aU)² + (bU)² = |C_cheb′|²`, i.e. the square of the Chebyshev's speed. T4,T7 gives x degree 13,
  y degree 10 (Fig. 57).
- **A t modifier on the speed stays PH.** Bend `v` with `g = (t + t³/2)/(1+1/2)` and integrate with
  the square rule: exact and still PH, because the rule acts on the speed, not on the clock. That
  curve is a V with a loop (Fig. 56).
- **The classification of the catalogue's 220 speed pairs** (all exact): **220/220 are PH**
  (`x′² + y′² = (u²+v²)²`); 90 have both speeds a scalar times rational linear factors (station
  form), 112 factor only one, 12 have no rational root (found/fitted), 6 are decimal. Code:
  `classifyCatalogue`; guard: `tests/js/chebyshev-catalogue.test.ts`.


## 3c · The seven attempts (2026-12-07) — results

On `/chebyshev-search/`, each avenue tried once, drawn, with a verdict. Numbers are measured by the
page's own code.

| avenue | result |
|---|---|
| higher degrees 15–21 | **works, gets denser**: speeds of degree 7–10 give position degrees 15, 17, 19, 21, all exact PH; crossings rise with degree |
| the cube rule | **a new family, not a better one**: long sweeps with loops at one end; crossing counts not above the square's; not PH, so no polynomial arc or offset |
| the t-modifier on our speeds | **keeps PH at every strength**: `u = 1, v = 4g`, g = (t + c t³)/(1+c), c = 0…2; the loop opens and the legs splay; the cheapest way to vary a stem |
| mixed pairs | **exact and legal, not a new species**: combinations of the two families, PH by the square rule |
| the join as a selection rule | **G3 joins exist and are rare**: T4,T7 with T6,T7 solves at t₁ = −0.7639, t₂ = −0.7598 (Δκ 3.7×10⁻⁸, Δrate 5.6×10⁻⁸); T1,T2 with T3,T4 and T2,T3 with T4,T5 have no solution in the box |
| stations under a rational map | **disagree**: the cross-ratio of the four critical points nearest 0 is 1.3678 for c-0001's x and 1.2897 for T7, so no rational reparametrisation carries one set to the other |
| placing, not finding | **a real space, one dial**: the ring at radius R has gap √2·(R − 2) for T4,T7; it closes exactly at R = 2 (legs at the four corners) and spreads like black squares above it |

Code: `app/src/pages/chebyshev-search.astro`; the maths: `solveG3`, `ringAt`,
`speedFromRoots`, `symmetricStations` in `app/src/lib/chebyshev-joins.ts`.


## 3d · The Bézier form — the same polynomials (2026-12-08)

The operator: "is there any relationship between our found curves and high degree beziers? ...
right now all i see is they are both polynomials."

- **The relationship is identity, not analogy.** A polynomial of degree n is exactly a Bézier of
  degree n: `P = Σ a_k t^k = Σ b_k C(n,k) t^k (1−t)^{n−k}`, and the change of basis is exact in
  whole-number fractions (`app/src/lib/bezier-form.ts`: `powerToBezier`, `bezierToPower`, `elevate`,
  `split`). So every catalogue curve and every Chebyshev curve already *is* a high-degree Bézier of
  its own degree. "Both polynomials" is the whole relationship, and it is total.
- **Fig. 14's exact controls.** The mixed pair (station cubic on x, 7·U6 on y) is degree 13 in x and
  10 in y; its 14 + 11 control points are exact fractions in `out/chebyshev/fig14.json`. The furthest
  handle sits many times the curve's size from its middle, which is why a drawing program cannot use
  the high-degree form directly: one handle pulls on the whole length.
- **What the export is.** `scripts/export_chebyshev_fig14.ts` writes `out/chebyshev/fig14.svg` (48
  four-point cubic spans, analytic tangents at every station, +y up through one flip group, 100 mm
  long side) and `fig14.json` (the spans, the exact Bézier controls, the formula, the measured
  deviation **0.010% of the size**). The chain is the drawing; the rows are the record.
- **Chebyshev curves convert the same way.** `T_n` is a degree-n Bézier like anything else; the
  Chebyshev basis is the better one for truncation (the tail bound is Σ|c_k|), the Bernstein basis for
  handles and subdivision. Two chairs, one curve.
- **The page:** `/chebyshev-search/` §4a, Fig. 15 (the curve and its control polygon).
- **Guards:** `tests/js/bezier-form.test.ts` (both directions exact, elevation, the de Casteljau
  split at ½, the export's 14 + 11 controls and its deviation).


## 3e · The export pipeline — keep both, approximate only the last step (2026-12-08)

The operator: "we need to keep track of both; there is no sense in converting all the beziers to
chebs or all the chebs to beziers; however, while keeping both we need to convert the chebs to
beziers, then divide and conquer to bring the high degree beziers down to cubic ... and then bring
over to inkscape".

- **Keep both forms.** The exact rows are the record; the exact Bernstein controls are the same curve
  in the drawing basis; neither replaces the other. No sweeping conversion of the catalogue either way.
- **The pipeline.** `scripts/export_cubic_chain.ts`: exact rows → exact Bernstein (and degree elevation
  so both coordinates share one degree) → de Casteljau partition, first even in θ → each span matched by
  the Hermite cubic through its ends and end tangents → a span whose measured error exceeds the
  tolerance is cut in half, until every span is inside → SVG (cubic `C` commands) + JSON.
- **Only the last step is approximate.** Splitting and elevation are exact; the cubic per span is the
  approximation. The acceptance test is the **control-net bound**: raise the cubic to the span's degree
  (exact) and take the largest distance between their control points — a Bézier lies inside the box of
  its controls, so that distance bounds the curve's own error. Algebra, not a sample; the sampled
  error is kept as a check. The contract is the tolerance: `TOL = 0.001` (0.1% of the size).
- **The 45° idea was measured, and it does not hold on these curves.** Splitting so each span turns at
  most 45° gives t47 1.63%, t35 0.81%, mixed14 4.23%; at 90° it is 3.84 / 2.79 / 4.33%. The turn alone
  is not enough because the error depends on the span's *length* as well as its turning, and a turn
  rule packs long spans where the curve is gentle. Halving on the control bound gives t47 24 spans at
  0.071%, t35 16 at 0.057%, mixed14 13 at 0.076% — inside the tolerance with fewer spans than the 30°
  rule needed. (Searched the record 2026-12-08: the 45° entries are the integer rotation and the plate
  preset, not a cubic-span rule.)
- **Measured 2026-12-08:** T4,T7 on its own box — **26 spans, 0.076%**; T3,T5 — **16 spans, 0.096%**;
  the mixed pair of Fig. 14 — **14 spans, 0.083%**. The count is driven by the curve's fourth
  derivative, which is why the Chebyshev curves need more spans than the gentle mixed pair.
- **One bug found and fixed:** the Hermite control offset was written `3/n` instead of `n/3`, which
  under-scaled the tangents and inflated the chains to ~960 spans. With the correct `n/3`, the same
  curves take 14–26. The fault is worth remembering: a cubic span is reproduced exactly only when its
  degree is 3, and the factor is the one that makes that true.
- **Where the cuts are.** Each span's parameter interval is recorded (`chain.splits` in the JSON). The
  first division is even in θ (the Chebyshev clock, `u = (1 + cos θ)/2`), so the cuts are dense where
  the curve moves fastest and sparse where it is a long leg; halving adds a cut inside a piece only
  when the control bound says it must. Every cut is one point shared by two cubics, so the chain is
  continuous by construction. `out/chebyshev/mixed14-splits.svg` draws the 14 cuts on the curve.
- **Fig. 14 is 43:1 elongated — that is why it looked tricky.** Measured 2026-12-08: its own box is
  95.78 wide by 2.23 high (aspect 43.0), with all its structure compressed at the t = 0 end. The
  nearest-distance error of the drawn chains is 0.0018% of the long side (48 spans) and 0.0102%
  (14 spans); against the **short** side those are 0.077% and 0.44%. So the tolerance must be judged
  against the short side or the local feature, never the long side alone, or an elongated curve passes
  a test and prints with a visible vertical wiggle.
- **Files:** `out/chebyshev/t47.{svg,json}`, `t35.{svg,json}`, `mixed14.{svg,json}`,
  `mixed14-splits.svg` (each JSON holds the exact controls, the chain, the split parameters and the
  worst error); the earlier `fig14.{svg,json}` uses the station-based chain at 0.010% with 48 spans.
- **Page:** `/chebyshev-search/` §4a.

## 4 · The measured family (this is the evidence table)

Counted with the one crossing counter (`crossings`, the `/exp/` routine) on
`t ∈ [−1,1]`; loops from `loopRuns`. Simplest first, by the larger degree then by
the two added:

| curve | degree | crossing pairs | loops | leg at (1,1) | note |
|---|---:|---:|---:|---|---|
| T1,T1 | 1 | 0 | 0 | (1,1) | the line y = x |
| T1,T2 | 2 | 0 | 0 | (1,4) | the parabola y = 2x² − 1 |
| T1,T3 | 3 | 0 | 0 | (1,9) | an S, no crossing |
| T2,T3 | 3 | 1 | 1 | (4,9) | **the one exact loop** (below) |
| T1,T4 | 4 | 0 | 0 | (1,16) | a W |
| T3,T4 | 4 | 3 | 1 | (9,16) | one big turn |
| T2,T5 | 5 | 2 | 1 | (4,25) | the loop turns the other way |
| T4,T5 | 5 | 6 | 1 | (16,25) | |
| T5,T6 | 6 | 10 | 1 | (25,36) | |
| T4,T7 | 7 | **9** | **3** | (16,49) | the balanced three-loop pair |
| T6,T7 | 7 | **15** | 1 | (36,49) | |
| T7,T8 | 8 | **19** | 1 | (49,64) | |

The three bold counts reproduce the record already in `LTMemory-int.md` §What
drives a curve's character (9, 15, 19), so the same counter serves both pages.

**The one exact loop.** For `T2,T3`, `2x − 1 = 4t² − 3` and `y = t·(2x − 1)`.
Both coordinates carry the factor `4t² − 3`, which vanishes at `t = ±√3/2`, so the
curve crosses itself exactly at **(1/2, 0)**, and the loop is the run between those
two parameters. The crossing point is rational even though the parameters are not.

## 5 · Where the code is

| what | where |
|---|---|
| `T_n` rows (integers, ascending) | `app/src/lib/exp-family.ts` → `chebyshevRows(n)` |
| the composed/bent family `x = T_a(g(t)), y = T_b(t)` | `app/src/lib/exp-family.ts` → `composedCurve` |
| power ↔ Chebyshev conversion and the truncation bound | `app/src/lib/reduction/chebyshev.ts` (pinned by `app/tests/chebyshev.test.mjs`) |
| legs, matrices, assemblies, drawing, the family table | `app/src/lib/chebyshev-joins.ts` |
| the page | `app/src/pages/chebyshev.astro` |
| the page's clean description and its faults | `state/SPEC-chebyshev-int.md`, `state/PROBLEMS-chebyshev-int.md` |
| the figure component | `app/src/components/ChebFigure.astro` |
| the guards | `tests/js/chebyshev-joins.test.ts` |
| the existing display of Chebyshev pairs | `app/src/pages/exp.astro`, section "From other formulae" |
| the 64-member composed scan | `exp/composed.ts`, `exp/COMPOSED.md`, `exp/composed-results.json` |
| the catalogue's exact form | `state/DESIGN-int.md` §2026-11-30 "the closed form" |

## 6 · The open question — are our curves modified Chebyshev?

The operator's frame, 2026-12-07: "we are investigating how modified cheb curves
might be the basis for all the curves we have found". This section is the question
and the way to test it, so a session starts from it and not from a search.

**What is already known.**

- Every catalogue row curve is written exactly as
  `A·(1−2t)^{2m}·∏(t − c)` for its stations `c` (DESIGN, 2026-11-30) — a product
  of **rational** linear factors, with a power of `(1−2t)` for the extra degree.
- A Chebyshev coordinate has only terms of one parity and its roots are
  `cos((2k−1)π/2n)`, which are **irrational** except for special `n`. So an exact
  match between a catalogue coordinate and a plain `T_n` is unlikely on its face:
  the catalogue's stations are rational, `T_n`'s are not.
- The plausible modification is therefore not "the same roots": it is (i) an
  **affine change** of the parameter and the coordinate, or (ii) a **bend**
  `g(t) = (t + c t³)/(1 + c)` inside the Chebyshev, which is exactly the family
  `/exp/` already measures (composed pairs reached 82% turn concentration and
  four even loops with `x = T5(g), y = T7`).

**The exact test (run 2026-12-07).**

A polynomial `P` of degree `n` is an affine image of `T_n` iff there are real
`α, β, γ, δ` with

    P(t) = α·T_n(β·t + γ) + δ.

Solve it without searching and without square roots:

1. Shift `t` by `h = −p_{n−1} / (n·p_n)` so the `t^{n−1}` coefficient vanishes
   (`T_n` has no `t^{n−1}` term; every `T_n` uses one parity only).
2. In the shifted polynomial the top two terms fix `β²` in closed form.
3. Predict every coefficient as `(L/T_n[n])·T_n[k] / β^{n−k}`, which is rational
   because `k ≡ n` (mod 2); compare in whole-number fractions. Residual 0 is exact.

The bent test is the same idea with `P(t) = α·T_m(u·t + v·t³) + δ`, only possible at
degree `3m`. With `a = α·v^m`, `r = u/v` and `w = v²`, every predicted coefficient is
rational in `r` and `w`, so it is also exact and never takes a square root. (Degrees 2
and 3 are not evidence: every quadratic is an affine `T_2` and every cubic an affine
`T_3`.)

**The result, 2026-12-07.** Controls first, because a zero means nothing otherwise:
the Chebyshev coordinates come back `affine` at residual 0, and the composed curves of
`/exp/` come back `bent` at residual 0. (T6 is both, because `T6 = T2(T3)` and `T3` is
itself of the form `u·t + v·t³` — a real composition.)

Then the catalogue: of the **419** coordinate polynomials of degree ≥ 4 in
`data/curves.json`, **0 are affine Chebyshev and 0 are bent Chebyshev**. The closest
miss is 8.1×10⁻⁷ (relative), on a degree-15 wave curve — a real miss, not a rounding of
a hit. The stored speed rows (the object the plates draw) give the same answer: 0 of 440.


**The algebraic difference, in one coefficient (2026-12-07).** T_n's coefficient of
`t^{n−2}` is fixed by its degree: `−n·2^{n−3}`. A modification that keeps the degree is an
affine change of t, so it can only shift the parameter (killing the `t^{n−1}` term) and
scale the value (setting the leading coefficient to `2^{n−1}`). The `t^{n−2}` coefficient
must then still be that number, which is the exact condition

    4·c / p_n = −n

with `c` the shifted coefficient and `p_n` the leading one — both fractions, no measurement.
T_n satisfies it for every n; the catalogue does not: **0 of 316** coordinates of degree 7
to 13 satisfy it, and the exact difference is printed per coordinate (c-0001's x:
`4c/p_7 = −212408/135` against `−7`). The mismatch is at the first coefficient a shift
cannot touch, so no affine t repairs it; only a change of degree (the cubic bend) can, and
that is a different polynomial, already tested. Algebraically: a Chebyshev polynomial has
no rational root except `t = 0` when n is odd; a catalogue coordinate's stations are
rational and named. The test: `coefficientTest` in `app/src/lib/chebyshev-catalogue.ts`,
pinned by `tests/js/chebyshev-catalogue.test.ts`.

**What it means.** "The catalogue is modified Chebyshev" is false as stated. The two
families share a shape language, not an equation: a catalogue coordinate is a product of
**rational** stations, while `T_n`'s stations are `cos(kπ/n)`, irrational for every
`n > 2`. The honest weaker claim is the one the evidence supports: Chebyshev pairs
supply the ornament and exact, integer-legged pieces; they do not supply the coordinates.

**The next test** (open): the stations. Are the catalogue's rational stations the
extrema of a Chebyshev after a **rational** reparametrisation, rather than an affine one?
That is the question this result hands on.

**The report and its twin:** `state/CHEBYSHEV-ANALYSIS-int.md` and
`app/public/chebyshev-analysis.html`, both written by `scripts/chebyshev_analysis.ts`
from the same calculation as Part II of `/chebyshev/`; `--check` fails when either is
stale. Nothing above is a claim that the catalogue *is* Chebyshev.
