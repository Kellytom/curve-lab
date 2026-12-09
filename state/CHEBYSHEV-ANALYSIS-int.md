> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.**
> The curve is its formula: `x(t)`, `y(t)` and an origin. The rows are kept as evidence and
> warn at the data site. See `LTMemory-int.md` (head and foot) and `state/DESIGN-int.md`
> §2026-12-08.

# Are the found curves modified Chebyshev? — the analysis

Written 2026-12-07 · stamp: 2026-12-08 15:05

The operator's question: **"we are investigating how modified cheb curves might be the
basis for all the curves we have found."** This is the test, and its answer.

## What was tested

Every catalogue curve is written as two coordinate polynomials, x(t) and y(t), so the
question is asked one coordinate at a time. Two shapes of answer are allowed:

- **affine** — P(t) = α·T_n(β·t + γ) + δ. The same Chebyshev shape, shifted and scaled
  in the parameter, shifted and scaled in the value. Four numbers.
- **bent** — P(t) = α·T_m(u·t + v·t³) + δ. The same, with the cubic bend that /exp/
  measures inside the Chebyshev. This can only happen when the degree is 3m.

Anything else is **neither**. A polynomial is not "modified Chebyshev" just because it
is smooth, so the test has to be able to say no — and it must first be shown saying yes.

## How the test works

T_n has no t^(n−1) term. So the parameter is shifted by h = −p[n−1] / (n·p[n]), which
removes that term from P. The two highest remaining coefficients then fix β² in closed
form, and every other coefficient is compared with α·T_n(βt) in exact fractions. There is
no search and no fit: a hit has residual exactly 0, a miss carries its relative
coefficient error. The bent test does the same with the two coefficients of the bend and
never takes a square root: with a = α·v^m, r = u/v and w = v², every predicted
coefficient is rational.

Degrees 2 and 3 are not evidence: every quadratic is an affine T2 and every cubic an
affine T3, by construction. Only degree 4 and above can fail.

## The controls: the test says yes first

All controls pass. A Chebyshev coordinate must come back affine; a composed curve of /exp/ must come back
bent. Both do, at residual 0.

| control | must say | affine test | bent test |
|---|---|---|---|
| x = T4 | affine | affine · 0 | neither · 1.00 |
| y = T7 | affine | affine · 0 | neither · 1.00 |
| x = T6 | affine | affine · 0 | bent · 0 |
| y = T7 | affine | affine · 0 | neither · 1.00 |
| x = T7 | affine | affine · 0 | neither · 1.00 |
| y = T8 | affine | affine · 0 | neither · 1.00 |
| T2(g), g = (t + 1/2 t³)/(1 + 1/2) | bent | neither · 1.00 | bent · 0 |
| T3(g), g = (t + 1/2 t³)/(1 + 1/2) | bent | neither · 1.00 | bent · 0 |
| T4(g), g = (t + 1/3 t³)/(1 + 1/3) | bent | neither · 1.00 | bent · 0 |

## The result

The catalogue file holds 441 rows. 213 are polynomial formula
pairs and were tested; 228 are polylines or sampled paths and are not polynomials, so the test does
not apply to them and they are counted as such. Of the tested coordinates, 419 have degree 4 or
more and can fail the test; 7 are of degree 2 or 3 and are not evidence either way.

**0 of 419 coordinates are an affine Chebyshev; 0 are a bent Chebyshev.**

| degree | coordinates | affine | bent |
|---:|---:|---:|---:|
| 4 | 4 | 0 | 0 |
| 5 | 5 | 0 | 0 |
| 6 | 6 | 0 | 0 |
| 7 | 41 | 0 | 0 |
| 8 | 57 | 0 | 0 |
| 9 | 62 | 0 | 0 |
| 10 | 64 | 0 | 0 |
| 11 | 64 | 0 | 0 |
| 12 | 1 | 0 | 0 |
| 13 | 27 | 0 | 0 |
| 14 | 2 | 0 | 0 |
| 15 | 83 | 0 | 0 |
| 17 | 1 | 0 | 0 |
| 19 | 1 | 0 | 0 |
| 23 | 1 | 0 | 0 |
| **all** | **419** | **0** | **0** |

The test was run a second time on the other object: the curve built from each row's
stored speed pair, which is what the plates draw. Across 220 curves and 440 coordinates it
also finds **0 affine and 0 bent**. The two objects are known to disagree for the 40
polynomial curves (the open R7 question), but they agree on this answer.

The nearest misses are not near. Closest coordinates to an affine Chebyshev:

| curve | coordinate | degree | residual |
|---|---|---:|---:|
| c-0243 wave-2x2of5-3 | x(t) | 15 | 8.13e-7 |
| c-0160 wave-2of5-5 | x(t) | 15 | 8.24e-7 |
| c-0247 wave-5of12-5 | x(t) | 15 | 9.47e-7 |
| c-0240 wave-3of8-5 | x(t) | 15 | 2.02e-6 |
| c-0193 wave-2of5-4 | x(t) | 13 | 2.07e-6 |
| c-0238 lace-1of3-3of8-3 | x(t) | 15 | 2.88e-6 |

## The difference, algebraically

T_n's coefficient of t^(n−2) is fixed by the degree: **−n·2^(n−3)**. A modification that keeps the
degree is an affine change of t, so it can only shift the parameter (killing the t^(n−1) term) and
scale the value (setting the leading coefficient to 2^(n−1)). The t^(n−2) coefficient must then
still be that number, which is the exact condition

    4·c / p_n = −n

with c the shifted coefficient and p_n the leading one. Both sides are fractions, so the answer is
an exact difference, not a measurement.

| curve | n | 4·c / p_n | must be | difference |
|---|---|---:|---:|---:|
| c-0001 amper · x(t) | 7 | -212408/135 | -7 | -211463/135 |
| c-0001 amper · y(t) | 7 | -1183/3 | -7 | -1162/3 |
| c-0001a amper-thin · x(t) | 7 | -212408/135 | -7 | -211463/135 |
| c-0001a amper-thin · y(t) | 7 | -1183/3 | -7 | -1162/3 |
| c-0002 euler-hook · x(t) | 9 | -73/4 | -9 | -37/4 |
| c-0002 euler-hook · y(t) | 11 | 44/45 | -11 | 539/45 |
| c-0003 swan · x(t) | 9 | -2439/112 | -9 | -1431/112 |
| c-0003 swan · y(t) | 11 | -176/45 | -11 | 319/45 |

**0 of 316** coordinates of degree 7 to 13 satisfy it. The
mismatch is at t^(n−2), the first coefficient a shift cannot touch, so no affine change of t repairs
it; the only modifier that can changes the degree — the cubic bend, a polynomial of degree 3n — and
the bent test already covers that. A Chebyshev polynomial has no rational root except t = 0, when n
is odd; a catalogue coordinate's stations are rational and named.

## What kind of polynomial they are

Every polynomial of degree n is exactly a sum of Chebyshev polynomials on its box:
P(t) = Σ c_k·T_k(u) with u = 2t − 1. That is a change of basis in whole-number fractions, no
trigonometry and no approximation. In that basis a Chebyshev curve is **one term**: T_n(2t − 1) is
c_n = 1 and nothing else. Our coordinates are full sums — every term present, the largest only about
one to two times the next, and keeping the first four terms provably changes the curve by a large
share of the largest term.

| formula | degree | terms present | largest | next | ratio | exact cost of keeping 4 |
|---|---:|---|---|---|---|---:|
| c-0001 amper · x(t) | 7 | 8 of 8 | c2 = 2631/4096 | c1 = 4345/8192 | 5262/4345 | 54983/430080 |
| c-0002 euler-hook · x(t) | 9 | 10 of 10 | c1 = 1580623/655360 | c2 = 2333969/1638400 | 65315/38578 | 8145841/65536000 |
| c-0003 swan · x(t) | 9 | 10 of 10 | c3 = 20675/4096 | c1 = -44525/16384 | -3308/1781 | 6338365/8257536 |
| T7(2t − 1): a Chebyshev curve on the same box | 7 | 1 of 8 | c7 = 1 | — | — | 1 |

A catalogue coordinate written out (c-0001's x(t)):

    x = -34789/215040·T0 + 4345/8192·T1 + 2631/4096·T2 + 2259/8192·T3 + 405/2048·T4 − 4931/40960·T5 + 91/12288·T6 − 3/57344·T7

So the classification is about density, not shape: a Chebyshev curve is one term in this basis, a
catalogue coordinate is a dense sum. A short Chebyshev formula cannot stand in for one of our curves,
because the dropped terms are not small. The exact simplifications that do not change the curve are
the station factorisation of the speed pair and the even–odd split into halves of degree about n/2.

## The best classification: exact PH curves

The row curves are classified by one identity, not by their drawings. The position is built as
x = ∫(u² − v²), y = ∫2uv, so **x′² + y′² = (u² + v²)²** — a perfect square. A curve whose velocity
has a length that is the square of a polynomial is a Pythagorean-hodograph (PH) curve. A random pair
of polynomials would not meet it; all **220 of 220** stored
speed pairs do.

| class | curves | what it is | example |
|---|---:|---|---|
| PH, all of them | 220 | x′² + y′² = (u² + v²)² | every row |
| station form, complete | 90 | both speeds a scalar times rational linear factors | c-0008 u-bowl |
| station form, partial | 112 | one speed factors, the other has no rational root | c-0057 lace (v: 1/12, 1/3, 1/2, 2/3, 11/12) |
| found or fitted | 12 | no rational root at all | c-0001 amper |
| decimal coefficients | 6 | a fit stored as decimals | c-0002 euler-hook |

So they are not random. Every one is a PH curve by an identity; 90 are
additionally a product of rational linear factors with the stations in their names;
12 are found polynomials, still PH, whose coefficients are whatever the search
produced. What is random is the choosing of those, not the algebra of any of them.

The two kinds of curve meet at the speed. A Chebyshev curve is the integral of its own speed pair,
C = ∫(a·U_{a−1}, b·U_{b−1}); our curves are the integral of (u² − v², 2uv). The speed curves are the
same kind of object, integrated by a different rule. And no Chebyshev curve is PH: at its leg the
speed is √(a⁴ + b⁴), and a⁴ + b⁴ is never a perfect square. Feeding its own speed components through
the PH rule still works: T4, T7 gives an exact PH curve of degree 13 × 10 whose speed is the square of
the Chebyshev's.

## The integration rules

A speed pair is not yet a curve: it must be integrated into a velocity. The natural family is the
integer powers of the complex speed, σ = (u + iv)^k, expanded by the binomial (exact in whole numbers).
k = 0 is a line; k = 1 is the direct rule, the Chebyshev's own; **k = 2 is the PH rule**, the only
power whose length is a polynomial (u² + v²) and so the only exact arc length; k ≥ 3 gives exact
coordinates but the speed is (u² + v²)^(k/2), not a polynomial.

Ten named rules are implemented (`RULES` in app/src/lib/chebyshev-joins.ts) and drawn on one speed
pair, T4, T7's, as Figures 46–55 of /chebyshev/: identity (the direct rule), square (PH), conjugate
square, cube, fourth power, coordinate squares, quarter-turned square, sum of squares, square plus the
speed, and the difference. The cube (Fig. 49) is a long sweep with two loops at one end; the bent PH
curve (Fig. 56) is a V with a loop, from the same square rule applied to a speed bent in t.

So there are not two rules; there is one family, and the two that matter are its ends.

## The seven attempts

All seven avenues were tried on 2026-12-07 and drawn on /chebyshev-search/. Measured numbers:

| avenue | result |
|---|---|
| higher degrees 15–21 | exact PH curves; crossings rise with the degree |
| the cube rule | a new family (sweeps with loops), not a denser one; not PH |
| the t-modifier on our speeds | PH at every bend strength (c = 0…2); a shape dial |
| mixed pairs | exact and PH; combinations, not a new species |
| the join as a selection rule | G3 inside T4,T7 with T6,T7 at t = −0.7639 / −0.7598 (Δκ 3.7×10⁻⁸); no solution for T1,T2 with T3,T4 or T2,T3 with T4,T5 |
| stations under a rational map | cross-ratio 1.3678 (c-0001's x) against 1.2897 (T7): no rational map |
| placing: the ring | gap √2·(R − 2); closes at R = 2, spreads like black squares above |

The page computes each number; this table is the reading copy of it.

## The Bézier form: the same polynomials

A polynomial of degree n is exactly a Bézier of degree n — the power and Bernstein bases span the same
space, and the change is exact in fractions (app/src/lib/bezier-form.ts). So our curves are not like
high-degree Béziers; they are high-degree Béziers of their own degree. Fig. 14 (station cubic on x,
7·U6 on y) is degree 13 in x and 10 in y; its control points are exact fractions in
out/chebyshev/fig14.json.

The high-degree form is unusable as handles — the furthest control point sits many times the curve's
size from its middle — so the Inkscape export is a chain of 48 four-point cubic spans, measured at
**0.010% of the size**. Chebyshev curves convert the same way: the Chebyshev basis is for truncation,
Bernstein for handles. Two chairs, one curve.

## The falsifier

The claim would be falsified by **one** coordinate with residual 0 that is not a control.
None was found. So the statement "the catalogue is made of modified Chebyshev curves" is
**false**: not one tested coordinate is an affine or a bent Chebyshev polynomial.

## What the answer means

Chebyshev pairs supply the **ornament** — the loops, the crossings, the balanced turns,
the hand-made concentration of turning — and exact pieces with integer legs that can be
joined without a fit. They do not supply the catalogue's coordinates.

The reason is arithmetic. A catalogue coordinate is a product of **rational** stations,
A·(1−2t)^(2m)·∏(t − c). A Chebyshev polynomial is an integer polynomial with no rational
root except t = 0 when n is odd. The two families share a shape language, not an equation.

## What to test next

A coordinate can be Chebyshev-like in shape while its stations are rational. So the next
test is on the station pattern: are the catalogue's stations the extrema of a Chebyshev
after a **rational** reparametrisation, rather than an affine one? That is the open
question this analysis hands on. Method and falsifier: state/CHEBYSHEV-int.md.

## Where the numbers come from

Computed by app/src/lib/chebyshev-catalogue.ts from data/curves.json and
workbench/curve-registry.json — the files the pages read — and written by
scripts/chebyshev_analysis.ts. The same numbers are on /chebyshev/ (Part II), so the
page and this report cannot drift apart without this script failing.

The material is the work of the last week: /exp/ (the composed pairs), /exp-notes/ (the
trials), /exp-survey/ (36 measured roots), /exp-drive/ (the three drivers), /picks/ (the
40 row curves with their formulas) and /chebyshev/ (the exact family and its joins).
