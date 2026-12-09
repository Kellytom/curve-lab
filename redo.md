# redo.md — redo the curve work from the formulae

Written 2026-12-01. This file is the plan and the record of the redo. It is worked
from, and its log at the foot is appended as each row is finished. It replaces the
framing of `state/SPEC-CATALOGUE-QUINTIC-int.md`, `state/SPEC-FORMULA-FIRST-int.md`
and the picks page wherever those treat the stored rows, or the drawn dots, as the
curve.

## 1. The words that bind

> "WE DEAL IN ALGORITHMS AND FORMULA NOT POINTS AND SPEEDS AND DATA."

> "4000+ YEARS OF FORMULAE, NOT ONE SET OF POINTS BESIDES THE PYTHAGOREAN TRIPLES."

> "POINTS ARE ONLY EXAMPLES AND LABELED AS EXAMPLE OR A PRODUCT OF A FORMULA.
> WHERE DO YOU THINK THOSE POINTS CAME FROM?"

> "ADD THE ORIGIN TO EACH CURVE IN THE DATABASE OR THE CURVE IS USELESS."

> "only logic, no number crunching ok? keep a log, check your work, and find the
> algorithmic solution, not data points."

> "i assume it is better to use nonics because we can divide them exactly in half"

> "they are parametric polynomials just like the others. we built the formulae.
> the formulae are available. use the formulae."

## 2. The object

A curve is **two formulae and an origin**:

```
x(t) = x₀ + ∫₀ᵗ f(τ) dτ
y(t) = y₀ + ∫₀ᵗ g(τ) dτ
t ∈ [0, 1]
origin (x₀, y₀) = (x(0), y(0))
```

The pair `(f, g)` is the tangent vector written as polynomials; the stored rows
`speedX`, `speedY` are the coefficients of `f` and `g`, so the position degree is
one more than the row degree. The rows are not the curve any more than the
derivative of a function is the function. The origin is not a display setting: slide
the formula without it and the pair names a family of translates, so the curve is not
located.

Every point in every figure is the formula evaluated at one `t`, and is labelled as
such. The lattice hits are the formula at the rational `t` that land on whole
numbers; that is the Pythagorean triple machinery, not a point list.

## 3. The even–odd split — the theorem that makes the steps exact

Write

```
w = 2t − 1            (the parameter measured from the middle of the span)
u = w²                (the same, squared; u runs 1 → 0 → 1)
```

**Every polynomial `p(t)` splits, exactly, into an even part and an odd part in `w`:**

```
p(t) = E(u) + w · O(u)
```

Because `u = w²` is even in `w` and `w` is odd. Every power `w^k` is either `u^j`
(k even) or `w·u^j` (k odd), so the coefficients of `p` sort into two lists. This is
a change of variable, not an approximation: `E` and `O` reproduce `p` coefficient for
coefficient.

**And the split halves the degree.** If `p` has degree `n`, then

```
deg E ≤ ⌊n/2⌋        deg O ≤ ⌊(n−1)/2⌋
```

so one degree of `E` (or `O`) is **two** degrees of `p`.

**Symmetry is a condition on the split, not on a drawing.** The curve is its own
mirror image about the vertical line `x = c` exactly when

```
E_x is constant (= c)        and        O_y = 0
```

and it is its own mirror image about `y = d` when `E_y = d` and `O_x` carries the
odd part. Both cases are checks on coefficients, and a curve can meet one condition
and fail the other: `c-0010` m-arch has `E_x` constant and `O_y` of degree 1, so it
is **not** mirrored, and the test says so.

**Cutting in half at the middle and the split are different, and only the split lowers the degree.**
Cutting at `t = 1/2` (de Casteljau) is exact for every curve and every degree, but
the halves are still the same degree. The split is exact and _does_ lower the degree,
by two. That is the "divide them exactly in half" the operator means, and it is why
the steps go **9 → 7 → 5 → 3** rather than 9 → 8 → 7.

## 4. The worked example, every number exact

`c-0022` wave3, from the formula printed for it on `/plates`:

```
x(t) = −24t + 230t² − 3196/3t³ + 2664t⁴ − 18288/5t⁵ + 2592t⁶ − 5184/7t⁷
y(t) = −10t + 46t² − 72t³ + 36t⁴
origin (0, 0)
```

Split it, with `w = 2t − 1`:

```
x = −79/105 + w·(1/2 − 8/3·u + 36/5·u² − 81/14·u³)
y = −1/4 − 2·u + 9/4·u²
```

so `E_x = −79/105`, `O_x` reaches `u³`, `E_y` reaches `u²`, and `O_y` is zero. The curve
is its own mirror image about the vertical line **`x = −79/105`**; its degree is 7 and its
**content is 3**. Put in `t = 1/2`, which is `w = 0`: `x = −79/105` and `y = −1/4`, and
both agree with the formula evaluated directly.

**A claim corrected 2026-12-08 — it was written without being computed.** This paragraph used to
say the stored rows do not integrate to the printed formula "for all 40 of the curves on the page".
Recomputed in exact fractions on 2026-12-08: **37 of the 40 agree coefficient for coefficient**,
including `wave3` above; only `involute-fit`, `euler-fit` and `logspiral-fit` differ, and those three
are imported decimal fits whose rows are an approximation of the formula. The claim was the fault
the operator named — "how can we document something if it is not understood" — and it sent two
sessions rebuilding what was already right. The lesson is in `AGENTS.md` THE SECOND RULE: no
mathematical claim enters memory unless a command computes it. Two
objects are wearing one uid. The printed formula is taken as the curve here, because the
operator's rule is that the formula is the curve; reconciling the rows with it, or dropping
the rows, is work row R7. Nothing is averaged and no middle value is invented.

`tests/test_split.py` recomputes every number above in `Fraction` arithmetic and fails if a
coefficient is off, if the split does not rebuild the curve, if the parser does not read the
printed text back exactly, or if a curve the test knows is not mirrored passes the mirror
condition.


## 5. Why the steps are two at a time, and why they are exact

The curves of degree at most 9 are a **linear space**, and so are the curves of
degree at most 7. The second sits inside the first. What the split does is write both
spaces in coordinates where the inclusion is visible: by degrees,

| position degree | `E` degree | `O` degree |
| --------------- | ---------- | ---------- |
| 3               | 1          | 1          |
| 5               | 2          | 2          |
| 7               | 3          | 3          |
| 9               | 4          | 4          |

So **the step from 9 to 7 is exactly "the `u⁴` coefficients of `E` and of `O`
vanish"** — two linear equations on the coefficients. A nonic that meets them is
_the same curve_ as a septic, not an approximation of one. The next step is the same
condition one degree lower, and so on down to the cubic.

This is the algorithmic solution the operator asked for. Going down is not fitting a
smaller curve to samples; it is choosing a member of a linear sub-family. A curve that
does **not** meet the condition has no exact lower-degree twin, and the plan says so
plainly instead of reporting a small number as if it were success.

A second symmetry, when the parameter honours it (the half-curve is itself mirrored,
which is the "quarter"), splits `u` again and drops four degrees at once. It is a
condition to test, not to assume.

## 6. The algorithm

Given a curve (uid, formula, origin):

1. **Write the formula.** `x(t)`, `y(t)` as polynomials, and the origin. If the
   record has only the derivative rows, integrate and state the constant.
2. **Fold.** Compute `E_x, O_x, E_y, O_y` exactly. Report the four degrees.
3. **Test the mirror.** `E_x` constant and `O_y = 0` gives the axis; otherwise say
   the curve is not mirrored (and which condition failed).
4. **Read the content degree.** `d = max(deg E, deg O)`. The curve is exactly a
   member of every degree family `n ≥ 2d` (or `2d+1` when `O` reaches `d`).
5. **Step down only by conditions.** To claim the curve is a septic, require the
   `u⁴` coefficients to vanish and show the zeros. To claim it is a quintic, require
   `u³` as well. No step is claimed without the equation that proves it.
6. **Export the chain at the top degree.** The Hermite conversion to four-point
   cubic spans is an export step; it is exact only at or above the curve's own
   degree, and the record says which degree it used. Below it, the deviation is
   named as such, in grid units, and never called exact.

Nothing in the algorithm samples the curve, enumerates candidates, or fits. The only
numbers are coefficients and the exact values they produce.

## 7. What is redone, in order, each with its check

| #   | action                                                                                                                             | Proves                                                                                  | check                                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | origin `(x₀, y₀)` in the Prisma schema, the seed and the export; every curve carries both formulae                                 | every curve in the database has a finite origin and a printed `x(t)`, `y(t)`            | `node app/scripts/check-db.mjs` and an origin count of 412/412; a row without a formula fails                                           |
| R2  | the split as a shared tool: `curve_lab/split.py` with `split`, `rebuild`, `mirror_axis`, used by the catalogue                        | the split and the mirror test are one implementation, not a page's private arithmetic   | `tests/test_split.py` (the split rebuilds every test polynomial; m-arch is not mirrored; wave3 is, at `x = 1/2`)                             |
| R3  | re-read every chosen curve through the algorithm: formula, origin, split degrees, mirror axis, and which step conditions hold       | a table of curves by **content degree**, with the condition that makes each step exact  | a script prints the four degrees per curve, and every claimed step shows its vanishing coefficient; no sampled error is used as a proof |
| R4  | the picks page: every figure drawn from the formula, every point set labelled "example points from the formula", the origin marked | no figure shows a point the formula does not produce, and no figure lacks the origin    | the page check reads each figure for the origin mark and the label                                                                      |
| R5  | memory: the formulae and the split theorem in `LTMemory-int.md` and `state/DESIGN-int.md`, not only on a page                       | a session that reads the memory knows the object and the split without opening this file | the memory checker, and a grep that finds `w = 2t − 1` and the wave3 formulae in `LTMemory-int.md`                                      |
| R7  | **corrected 2026-12-08:** the claim "for all 40 curves the rows disagree" was never computed; exact fractions give **37 of 40 equal**, and only `involute-fit`, `euler-fit`, `logspiral-fit` (decimal fits) differ | one object per uid: a row curve's formula is the exact integral of its rows (`app/src/lib/formula.js`), and a fit's formula says it is a fit | `scripts/check_formula_first.py` (memory framing) and the chain tests (every chain names its source); an exact-coefficient comparison of each row curve's integral with its printed formula |
| R8  | the nonic lab, built like the quintic lab: one 10-point span on the same pad, mirrors, autodraw, ratings, save and load, and the export as quintic then cubic spans | a nonic is authored and reduced by the same rules as a quintic, with no new theory | a page check drives the nonic pad and saves a curve; the export is accepted by the contract at --strict |
| R6  | the hold list: curves that are not mirrored or not symmetric stay listed as such, with the failing condition                       | no asymmetric curve is described as reproducible exactly                                | the hold list names each curve and its failed condition                                                                                 |

## 8. Kept, and dropped

**Kept.** The exact root machinery: the cuts at the zeros of `f`, `g` and `f g′ − g f′`
are exact roots of polynomials. The Hermite conversion as the export step. The four
chain sizes as _views_ of one curve. The plates, the names, the chosen marks.

**Dropped as the way of working.** Counting spans as a result. Quoting a fit error as
evidence of quality. Calling the stored rows the curve. Treating drawn dots as data
rather than as the formula evaluated. Inventing words: "rung", "miss", "station"
alone, and the three names banned in `AGENTS.md`.

## 9. Vocabulary

| say                                                 | never                                               |
| --------------------------------------------------- | --------------------------------------------------- |
| the curve, its formula, `x(t)` and `y(t)`           | the rows as the curve                               |
| the tangent vector at `t`; `x′(t)`, `y′(t)`         | "speed", "acceleration" for the stored coefficients |
| a stationary point                                  | bare "station"                                      |
| the deviation; deviates by                          | bare "miss"                                         |
| a chain of four, six, eight, ten points; chain size | "rung"                                              |
| the origin, `x(0)` and `y(0)`                       | a constant left out                                 |
| the split; the content degree                       | the three names banned in `AGENTS.md`               |
| the steps 9 → 7 → 5 → 3                             | "rungs"                                             |

## 10. Log

**2026-12-01, entry 1 — the theorem and its check.**
Wrote the split theorem (`p = E(u) + w·O(u)`, `u = w²`, `w = 2t − 1`), its degree bound,
and the mirror condition. First verified on the curve the stored rows describe (`x = t`, a
quartic `y`), then on the formula actually printed for `c-0022`; the two are not the same
curve (entry 2). `tests/test_split.py`: 6 tests, 6 pass, in `Fraction` arithmetic,
including a curve that must fail the mirror condition.

**2026-12-01, entry 2 — the rows and the printed formula are two different curves.**
Building the page table exposed it: for **all 40** polynomial curves, the stored
`speedX`/`speedY` rows, integrated, do not equal the printed formula. `c-0022` is the
clearest case: the rows give `x = t` and a quartic `y`; the printed formula is a septic in
`x` and a quartic in `y`, mirrored about `x = −79/105`. The page now reads the printed
formula only (`workbench/picks-formulae.json`, written by
`python -m curve_lab.split --write-page`), and R7 decides which object each uid keeps. No
value was split down the middle between the two.

**2026-12-01, entry 3 — the page leads with one pick, by formula.**
`/picks/` opens with `c-0022` broken down: its two formulas, its origin, the four split
parts, the mirror line, and degree/content. Then "All 40 curves, by formula" replaces the
table of derivative counts. Verified by loading the page: HTTP 200, both headings present,
the printed formula in both places, 40 rows.

**2026-12-01, entry 4 — both formulae are recorded, and the database is the record.**
Every curve on `/picks/` now carries the printed formula, the centred formula and the
offset, as exact fractions. `Note` gained `originX/Y` and `midX/Y`, and `Note.formula`
holds JSON with `plain`, `centred`, `offset`, `origin` and `source`. Written by
`scripts/record_formulae.py`, guarded by `tests/test_formulae_record.py` (four tests: both
formulae present; centred plus offset equals printed coefficient for coefficient; the offset
is `x(1/2)`; the database row equals the file). The page shows both forms in the breakdown
and the 40-row table gained the centre column.


Next entry: R1 (origin and formulae in the database and the seed).
