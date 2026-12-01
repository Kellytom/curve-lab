# SPEC — redo the curve work from the formulae, not from points

**Status.** Written 2026-12-01, after the operator's correction of the work done on
2026-11-30. It replaces the framing of `SPEC-CATALOGUE-QUINTIC-int.md` and the picks
page wherever those treat the stored rows as the curve. It is written to be worked
from, not read for interest.

## 0. The operator's words

> "WE DEAL IN ALGORITHMS AND FORMULA NOT POINTS AND SPEEDS AND DATA."

> "4000+ YEARS OF FORMULAE, NOT ONE SET OF POINTS BESIDES THE PYTHAGOREAN TRIPLES."

> "POINTS ARE ONLY EXAMPLES AND LABELED AS EXAMPLE OR A PRODUCT OF A FORMULA.
> WHERE DO YOU THINK THOSE POINTS CAME FROM?"

> "ADD THE ORIGIN TO EACH CURVE IN THE DATABASE OR THE CURVE IS USELESS."

> "we are going to have to completely redo all the work we did yesterday because you
> pretended to understand but did not ... make a spec to redo all the work correctly
> from the algorithms not the points."

The last sentence is the order this file carries out.

## 1. The object

A curve here is **two formulae, an origin, a range and a grid**:

```
x(t) = x₀ + ∫₀ᵗ f(τ) dτ
y(t) = y₀ + ∫₀ᵗ g(τ) dτ
t in [a, b]        (a curve of the collection runs 0 … 1)
origin (x₀, y₀) = (x(0), y(0))
```

The pair `(f, g)` is the derivative; it fixes the **shape** and nothing else. Slide it
without the origin and the same curve sits anywhere in the plane. That is why the
origin is part of the curve and not a display setting: without it the formula names a
family of translates, and the curve is not located — "useless" is the operator's word,
and it is exact.

**The forms in use.** Each curve belongs to one of these, and every formed curve must
say which:

| form               | the formulae                                                              | stored today as                            |
| ------------------ | ------------------------------------------------------------------------- | ------------------------------------------ |
| polynomial         | `f`, `g` polynomials in `t`, integer coefficients                         | the rows `speedX`, `speedY` (coefficients) |
| polynomial, fitted | `f`, `g` with decimal coefficients (7 picks)                              | the same rows, decimal values              |
| exponent           | `x = C(t)^p`, `y = S(t)^q`, `C = (1−t²)/(1+t²)`, `S = 2t/(1+t²)`          | `params.p`, `params.q`                     |
| PH                 | `w(t) = u(t) + i·v(t)` whole; `x′ = u²−v²`, `y′ = 2uv`; `z = ∫ w² dt`     | the product rows, derived from `u`, `v`    |
| p-triple turn      | the point moves by `(3/5, 4/5)`: length stays whole, the turn is rational | the construction, not a stored row         |

**A worked example, and the answer to "where do the points come from".** `c-0022`
wave3 has `f(t) = 1` and `g(t) = −5 + 46t − 108t² + 72t³`, origin `(0, 0)`. Integrating:

```
x(t) = t
y(t) = −5t + 23t² − 36t³ + 18t⁴
```

Put in `t = 1/2`: `(0.5, −0.125)`. Put in `t = 1`: `(1, 0)`. Those are the points the
old figures showed — each one is this formula evaluated at a `t`, nothing else. The
lattice hits are the same formula at rational `t` that lands on whole numbers, which
is the Pythagorean triple machinery. There is no point list behind a curve.

## 2. What was wrong in the work of 2026-11-30

1. **The rows were treated as the curve.** `speedX`/`speedY` are the coefficients of
   `(f, g)`. The chain maths is right, but the record carried no origin, so every
   drawn curve was placed at `(0, 0)` by assumption, not by the curve's own formula.
2. **The name "speed" and "acceleration" stood for the coefficients.** They are not
   the curve; they are the components of the tangent vector at a point, written as
   polynomials in `t`. The words are now out of the writing.
3. **The census called 40 picks "station curves"**, which reads as if they were made
   from points. They are polynomial formulae; the factorisation of `g` is a property
   of the formula.
4. **The page showed point sets as the curve.** Figures drawn from samples are
   products of the formula and must be labelled so; the formula is what the page is
   about.
5. **The origin is missing from the database and the seed.** No saved curve can be
   placed, and the export cannot reproduce a curve from its row.
6. **Invented vocabulary**: "rung", "miss", "station" (alone). Replaced in §6.

## 3. The data change — do this first

1. `app/prisma/schema.prisma`, model `Curve`: add
   `originX Float @default(0)` and `originY Float @default(0)`, commented
   "x(0), y(0) in grid units; the constant that places the formula".
   Then `npx prisma db push` in `app/`.
2. `workbench/curve-registry.json`: every curve gains `"origin": [x₀, y₀]`.
   412 curves. The value is `[0, 0]` where the generator started at zero and the true
   value where it is known; a curve whose origin is unknown is marked in the export,
   never guessed.
3. The catalogue record and report gain, per curve, the origin and the two formulae
   written out (`x(t) = …`, `y(t) = …`) beside the spans, so a reader of the record
   has the curve and not only its drawing.
4. `scripts/catalogue_quintic.py` reads the origin from the record and starts the
   position there; it never assumes `(0, 0)`.
5. `app/src/lib/registry.ts` exposes `origin` to every page, from the database when
   the row has one and from the seed otherwise.

## 4. What to rebuild, in order

| #   | action                                                  | Proves                                                                                                                                                                         |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A   | origin in schema, seed and export                       | `check-db.mjs` 412/412/412; a check says 412/412 curves carry two finite numbers; the DB rows are not null                                                                     |
| B   | the catalogue chains from the formulae, origin included | `check_quintic_contract.py --strict` exits 0; `c-0022` exact to 1e-12; the first point of every curve equals its origin                                                        |
| C   | the picks census, formula-first                         | `scripts/picks_analysis.py` writes `x(t)` and `y(t)` (or the rational form) and the origin for all 58; no row without a formula                                                |
| D   | the picks page                                          | every figure is drawn from the formula; each carries its two formulae and its origin; every point set is labelled "example points from the formula"; no "speed"/"acceleration" |
| E   | the vocabulary sweep of new writing                     | `grep` finds none of the banned names, none of "speed", no bare "station", no bare "miss"                                                                                      |
| F   | the figures redrawn with the origin marked              | a cross at `(x₀, y₀)` and the origin printed in every figure                                                                                                                   |

The maths already built stays: the cuts are the exact roots of `f`, `g` and
`f g′ − g f′`; the chain is the Hermite conversion on each piece; the four chains share
their nodes. What changes is what is recorded around it and how it is said.

## 5. The figures, restated

- **Drawn from the formula.** Every figure evaluates `x(t)`, `y(t)`; the caption says
  so and says how many values of `t` were used. A sampled point is an example.
- **The derivative is named as a derivative.** The two small graphs are `x′(t)` and
  `y′(t)`, the two components of the tangent vector; never "speed".
- **The cuts are stated as conditions**: `x′(t) = 0`, `y′(t) = 0`, or the bend being
  zero. The dots that mark them are examples of those `t`.
- **The origin is shown**: a small cross at `(x₀, y₀)`, named "the origin, x(0) and
  y(0)".
- **The chain figure prints the deviation** from the formula, in grid units.

## 6. Vocabulary

| say                                                 | never                                               |
| --------------------------------------------------- | --------------------------------------------------- |
| the curve, its formula, `x(t)` and `y(t)`           | the rows as the curve                               |
| `x′(t)`, `y′(t)`, the tangent vector at `t`         | "speed", "acceleration" for the stored coefficients |
| a stationary point                                  | bare "station"                                      |
| the deviation; deviates by                          | bare "miss"                                         |
| a chain of four, six, eight, ten points; chain size | "rung"                                              |
| the origin, `x(0)` and `y(0)`                       | a constant left out                                 |

No new coinages. If a word is needed that the operator has not used and the project
does not already carry, write the sentence out in ordinary words instead.

## 7. Fences

- Do not change the shared contract (`curve-lab.quintic/1`: six points per span,
  degree 5) in this redo.
- Do not renumber uids or rebuild the registry from its sources.
- The chain maths does not change; only the record, the origin and the words.
- Every page change updates `state/SPEC-picks-int.md` and
  `state/PROBLEMS-picks-int.md` in the same commit.

## 8. How the next session starts

1. `state/LTMemory-int.md` — the map and invariants, including the formulae.
2. this file — the object, the corrections, the order of work;
3. `.venv/bin/python scripts/check-db.mjs` and the origin check, to see whether A
   landed;
4. then the first row of §4 that is not landed.

The work of 2026-11-30 is not thrown away: the chains, the report, the tests and the
figures are the machinery. The redo is putting the formula and its origin at the
centre of every one of them, and saying so in words the operator uses.
