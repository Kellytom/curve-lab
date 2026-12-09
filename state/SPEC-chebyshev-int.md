> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.**
> The curve is its formula: `x(t)`, `y(t)` and an origin. The rows are kept as evidence and
> warn at the data site. See `LTMemory-int.md` (head and foot) and `state/DESIGN-int.md`
> §2026-12-08.

# SPEC — the Chebyshev page (`/chebyshev/`)

**Status, 2026-12-07:** built to the operator's request. The page is static; every copy
is calculated at draw time from integer matrices.

**The operator:** "make a new html page just for Chebyshev curves. the idea is to join
them together with each other and other curves. list the curves from simplest to most
complex. add a simple loop if that is also related to Chebyshev curves. 2) make various
diagrams joining the basic Chebyshev curves together at their legs. a) join 4 together by
their legs to make a cross like design b) join 2 together by rotating one until the legs
face down, and another so the legs face up, and join the legs. one on top of the other.
c) turn a Chebyshev curve 45 degrees and join it to 3 other Chebyshev curves similar to
the cross figure, but rotated. etc etc." Then: "just put all the variations on the page
you have thought of and dont worry about it too much; they can only connect so many ways".

**The page:** `app/src/pages/chebyshev.astro`.
**The component:** `app/src/components/ChebFigure.astro` (one figure, no rules).
**The maths:** `app/src/lib/chebyshev-joins.ts`, which imports the rows and the
measurements from `app/src/lib/exp-family.ts`.
**The test:** `tests/js/chebyshev-joins.test.ts`.
**The live check:** `app/scripts/check-pages.mjs /chebyshev/`.
**The note:** `state/CHEBYSHEV-int.md`.
**The seven attempts:** `app/src/pages/chebyshev-search.astro` (one section per avenue, each with its figure and verdict).

## What it is

The page has two parts. **Part I** is the curves and the joins; **Part II, the analysis**,
is the catalogue test and its result.

1. **The formula**, with `T1`–`T8` written out. A Chebyshev curve is
   `C_ab(t) = (T_a(t), T_b(t))` on `t ∈ [−1,1]`.
2. **The family, simplest first** — twelve curves as cards, ordered by the larger degree
   then by the two added, each with its formula, its degree, its crossing pairs, its
   loops and its leg vector.
3. **What a leg is** — the two ends and their exact integer tangents, drawn on T4, T7.
4. **The cross of the four legs** — six pairs, each a cross of four copies.
5. **The eye of two** — four pairs, one curve and its mirror sharing both leg points.
6. **The eye of two different curves** — three mixed pairs.
7. **The cross turned 45°** — three pairs, the cross and its turned copy at one scale.
8. **Eight arms at 45°** — two pairs, the sizes alternating ×1 and ×√2.
9. **Two different curves at one leg** — three pairs sharing the corner (1, 1).
10. **The leg continued by a line** — two pairs, the exact 0° join to another curve.
11. **Chains** — three eyes in a row; two crosses joined at their outer tips.
11a. **Counterbalance** — the pull to the centre (arrows, reversal points), the two coordinate pulls
   added, the pair `T_a,T_b` with `T_b,T_a`, and the diagonal sum's factorisation as a strip.
12. **The one simple loop** — T2, T3 with its exact crossing, and the other one-loop pairs.
12a. **The integration rules** — one family (powers of the complex speed), ten named rules drawn on one speed pair, only the square keeping a polynomial speed, and the square on a bent speed.
13. **What is exact and what is drawn**; the open question and the links.

**Part II — the analysis** (`#next`): what "modified" means (affine, bent); the exact method;
the controls; the result by degree; the closest misses; the row-built object; the falsifier;
what the answer means; what to test next; the pages the analysis draws on.

## Rules, each with a check

- [x] The curve is `(T_a, T_b)`; the rows are whole numbers; `T_n(1) = 1` and
  `T_n(−1) = (−1)^n`. Check: `chebyshev-joins.test.ts`.
- [x] The ends are square corners and the legs are whole-number vectors, e.g. T4, T7 gives
  (16, 49) and (−16, 49). Check: the same test.
- [x] The cross has four arms with a leg at the centre, and the four legs are exactly 90°
  apart. Check: the same test.
- [x] The eye shares both leg points, and a symmetric pair's two corners are equal
  (T1, T2: 28.1°). Check: the same test.
- [x] A 45° turn is the matrix `[[1,−1],[1,1]]`: exact, 45°, and √2 larger; twice is the
  quarter turn doubled. Check: the same test.
- [x] Eight arms alternate ×1 and ×√2. Check: the same test.
- [x] Every assembled piece is still a whole-number polynomial. Check: the same test.
- [x] The loop of T2, T3 closes at exactly (1/2, 0), because `2x − 1 = 4t² − 3` and
  `y = t·(2x − 1)`. Check: the same test.
- [x] The measured table agrees with the record: T4, T7 = 9 crossings and 3 loops,
  T6, T7 = 15, T7, T8 = 19. Check: the same test.
- [x] The list is ordered simplest to most complex and the degrees never fall. Check: the
  degree sequence is sorted in the same test.
- [x] The page has one `<main>`, the half-inch margin from the shell, the draft mark, the
  three type buttons and no self-link. Check: `check-pages.mjs /chebyshev/`.
- [x] Every figure carries its number and title inside the frame, named axes, a legend at
  15px, and the foot that says the drawing is sampled. Check: by eye on the page; the CSS
  classes carry the sizes, and `check-pages` catches a figure that fails to render.
- [x] A page carries no rules: the page imports the maths and prints it. Check: the page's
  frontmatter is the only logic, and it calls the module for every number.
- [x] **The integration rules are one family, and only the square is PH.** `RULES` gives ten exact
  velocity maps of (u, v); `ruleCurve` integrates them. Check: `chebyshev-joins.test.ts` (U rows,
  the speed pair, the PH identity on the derived curve, the non-square leg speed).
- [x] **Part II's numbers are the module's, not typed in.** The page runs
  `analyse()` over `data/curves.json` and `workbench/curve-registry.json`; the
  controls must pass before the zeros are shown. Check: `chebyshev-catalogue.test.ts`
  (controls at residual 0, 419 coordinates, 0 affine, 0 bent, the closest miss) and the
  page's rendered result line.
- [x] **The report and its twin are generated from the same calculation.** Check:
  `node scripts/chebyshev_analysis.ts --check` (the build stamp is the one ignored line).

## Inherited invariants

From `state/SPEC-rotator-mixed-int.md` and the figure rules in `state/READING-int.md`:
one `<main>` and the shell's half-inch margin; the matrix printed beside the figure; no
saved record (the formula is the record); every copy calculated at draw time; +y up with
the flip at output, in one place (the module's mapping); a smooth cubic chain between exact
stations, never straight segments, with the drawing labelled approximate; the figure
labelled inside the frame; a legend at 15px; no page-specific margin.

## What is not built

- **The catalogue test.** Whether our curves are modified Chebyshev is the investigation
  in `state/CHEBYSHEV-int.md`; the page states the question, the test has not been run.
- **A 30° or 60° turn at scale 1.** Those are not exact on the square lattice; only 90°,
  180° and the 45° expand are whole-number similarities here.
- **An interactive bend or a saved join.** The page is static; the bend family lives on
  `/exp/`, where its sliders are.
- **A circle terminal on a leg.** It cannot be exact (Fermat: `a⁴ + b⁴` is never a
  square), so it is deliberately not drawn.
