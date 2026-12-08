# SPEC — the picks page

The clean description of `/picks/`: what it is for, the words it owns, its layout and
its rules, each with a check that can fail. Faults and their guards live in
`PROBLEMS-picks-int.md`, never here.

**Page:** `app/src/pages/picks.astro`
**Data:** `workbench/picks-analysis.json` (the census), `workbench/quintic-from-catalogue.json`
and `workbench/quintic-from-catalogue-report.json` (the chains)
**Figures:** `app/src/lib/picks-figures.ts`, drawn at build time with d3's scales and
shapes, written as SVG
**Check:** `tests/js/picks-figures.test.ts`, `node app/scripts/check-picks.mjs`
(the two sliders, in a browser), `node app/scripts/check-pages.mjs`, `astro check`

## Purpose

The operator marks plates with `[**]`. This page answers three questions about those
marks, in this order:

1. **What is a pick, really?** A curve whose position is two short formulas in one
   number `t` — a pen moving from `t = 0` to `t = 1`. The page has to say that in
   words a reader without calculus can follow, with pictures, not only tables.
2. **What is in the set?** 58 curves: 40 written as integer speeds, 18 as exponent
   curves; degrees, symmetries, stations, cusps.
3. **What happens next?** The chains to Inkscape: where each curve is cut, how many
   pieces per rung, what is exact, what is a measured approximation.

## The words it owns

| word    | means, on this page                                            | never means           |
| ------- | -------------------------------------------------------------- | --------------------- |
| pen     | the point `(x(t), y(t))` at time `t`                           | a drawing tool        |
| speed   | `x'(t)` or `y'(t)`: how fast the pen moves sideways or upward  | a scalar multiple     |
| station | a `t` where a speed is zero                                    | a grid point          |
| bend    | the signed curvature; **bend zero** is an inflection           | a stylistic flourish  |
| cut     | a `t` the chain is cut at                                      | a straight-line split |
| piece   | the curve between two cuts                                     | an ornament part      |
| rung    | a chain by point count: 4 cubic, 6 quintic, 8 septic, 10 nonic | a step up a staircase |
| miss    | the measured distance from a chain to the curve, in grid units | an error rate         |

The banned names (`ladder`, `descent`, `fold`) do not appear in any new text.

## Layout

1. Title, lead, the five-number fact strip (marked plates, curves, station curves,
   exponent curves, degree 5).
2. **How a pick is made, in pictures** — Fig. P1–P7, in order, each a figure with its
   caption beneath and its own labels inside. This section explains the idea before
   any table asks the reader to trust it.
3. The station construction (the existing prose and tables).
4. Degrees, cusps, the seven curves outside the construction.
5. The 18 exponent curves.
6. All 40 station curves.
7. **The chains to Inkscape** — the per-curve table (cuts, spans per rung, exact
   rung, miss, mirror), with Fig. P6 repeated in spirit by real numbers.
8. What this means for the build.

## The seven figures

Every figure is drawn at build time in `picks-figures.ts`; the page passes the data and
prints the returned SVG. The hand-picked curves and what each figure proves:

| figure            | curve(s)                     | what it shows                                                                                                |
| ----------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------ |
| P1 the pen        | `c-0010` m-arch              | eleven dots at equal `t`, the direction of motion, the two formulas written out                              |
| P2 the two speeds | `c-0022` wave3               | `x'(t)` and `y'(t)` as two line charts, their zeros marked, the same `t` marked on the curve                 |
| P3 where to cut   | `c-0072` lace-1of12-2x1of3-1 | every cut dot, coloured by why it is a cut (an end, a speed zero, a bend zero); the user can read the reason |
| P4 the pieces     | the same                     | each piece a different tone, numbered, so "one way in x and one way in y" is visible                         |
| P5 the handles    | `c-0022` wave3               | one quintic span's six control points, its handles, and the cubic chain of the same curve for comparison     |
| P6 four rungs     | `c-0072`                     | four panels, 4/6/8/10 points, each with its real miss from the report; the nonic is exact                    |
| P7 the mirror     | `c-0022`                     | the left half, its reflection, and the mirror line at `x(1/2)`                                               |

## The two sliders

Two, and no more (operator, 2026-12-01: "i would keep it simple; one or two
sliders"). Both are a plain `input[type=range]` inside the figure:

- **P1, "move the pen"** — the ring is `(x(t), y(t))` at the chosen `t`, with a
  readout of `t`, `x` and `y`.
- **P2, "look at one moment"** — a vertical line and a dot on each speed chart, the
  pen ring on the curve, and a readout of `x'(t)` and `y'(t)`.

The maths stays at build time. The figure hands the browser its position
polynomials, data bounds and plot rectangle as `data-*` attributes;
`app/src/scripts/picks-figures.ts` evaluates the polynomials and moves the
markers, so the client cannot disagree with the drawing.

## Rules, each with a check

- **A figure names its object in its title, inside the frame**, with `Fig. Pn` and the
  curve's uid and name. Check: the test reads the SVG string and finds the figure
  number and the uid.
- **Axes are labelled and ticked** in the unit the data uses (grid units), with a
  whole-number tick step chosen by d3's `scaleLinear().ticks()`. Check: `x` and `y`
  labels present, at least two tick labels on each axis.
- **The drawing sits inside its frame.** Check: every projected point lies within the
  plot rectangle the frame computes.
- **Y points up in the data and is flipped once, in the frame.** Check: a point above
  the middle of the data appears nearer the top of the plot.
- **A legend sits inside the frame** when there is more than one mark colour, at no
  less than 15 px at the figure's natural width. Check: legend text size ≥ 15.
- **The page owns no margin and no colour of its own chrome.** Colours on the marks are
  data, and use the theme's ink, muted, grass and gold.
- **The page carries no rules**: the page imports the functions and calls them.
- **Numbers in the figures come from the data**: the miss printed under each rung is
  the value in `quintic-from-catalogue-report.json`, not a number typed by hand.
  Check: the test compares the printed string with the report's value.
- **Every figure is legible at the page's width**: the SVG has a `viewBox` and `width:
  100%`, and no text is smaller than 12 units at the figure's natural width.
- **The formulae table gives the formulas the width.** Fixed columns, the two
  `x(t)`/`y(t)` columns at 30% each; a formula over 200 characters is shown in full on
  its own line spanning the table, with the fractions unbroken, and the row says
  `long formula · below`; a centre over 30 characters is treated the same. Check: by
  eye at 1400 px, and no cell's `scrollWidth` exceeds its `clientWidth`.

## Inherited invariants (from the last page specs)

- half-inch margin from the shell, never declared here (`SPEC-css-int.md`);
- labels inside the figure, not only in the caption (`AGENTS.md` §Figures);
- a smooth curve through exact stations, never a jagged polyline (Catmull-Rom in
  `plot-figure.js` is the precedent; the sampling here is dense enough that a straight
  segment is under a pixel, and the caption says the drawing between stations is
  approximate);
- an exact number printed as a fraction where it is a fraction, a decimal only as a
  measured value.
