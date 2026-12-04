# SPEC — the matrix rotate sandbox (`/matrix-rotate/`)

**Status, 2026-12-04:** new. A single figure and the arithmetic below it; no controls.

**The operator:** "new sandbox: matrix-rotate.html astro with our color scheme. set up a
coordinate space d3js xy axis labelled to +-100. draw a triangle (6,0), (12,0), (9,4) .
Now rotate and expand by matrix multiplication to a second triangle using the pythagorean
triple 3,4,5 as the multiplier. put the matrix and the multiplier in i form below."

**The page:** `app/src/pages/matrix-rotate.astro` (route `/matrix-rotate/`).
**The maths:** `app/src/lib/matrix-rotate.ts`.
**The figure:** `app/src/lib/matrix-rotate-figure.ts`, built at page build time; the page
carries no client script, so the picture is the same on every load and prints.
**The test:** `tests/js/matrix-rotate.test.ts`; the live check
`app/scripts/check-matrix-rotate.mjs`; `app/scripts/check-pages.mjs /matrix-rotate/`.

## What it shows

A square coordinate space, both axes labelled from −100 to +100 with the origin at the
centre, and y positive up. Two triangles:

| name | vertices | colour |
|---|---|---|
| the triangle | (6, 0), (12, 0), (9, 4) | gold, the page ink's primary |
| the image | (18, 24), (36, 48), (11, 48) | blue, the house figure blue |

The image is the triangle multiplied by `3 + 4i`, which is the same as the matrix

    M = [ 3  −4 ]
        [ 4   3 ]

Below the figure, in this order: the multiplier in `i` form, the matrix, the matrix of
`i` itself (`J`, with `J² = −I`) so the same map reads `3I + 4J`, the determinant and the
length, the turn as exact ratios, then one row per vertex showing the arithmetic.

## Why these numbers are whole

Multiplying `x + iy` by the Gaussian integer `p + qi` gives
`(px − qy) + i(qx + py)`. That map turns the plane by the angle with `cos θ = p/r` and
`sin θ = q/r`, and stretches every length by `r = √(p² + q²)`. The length is whole only
when `p, q, r` is a Pythagorean triple, and `3, 4, 5` is the smallest. So this is a real
turn and a real five-fold stretch, and not one coordinate leaves the integers.
(`state/DESIGN-int.md`, "Rotations are Gaussian rationals".)

The determinant `3·3 − (−4)·4 = 25` is the area factor; the length factor is `5`; the
turn has `tan θ = 4/3`. The page prints those three exact numbers and no decimal angle.

## Rules, each with a check

- [x] The three image points are the matrix applied to the three vertices, in whole
  numbers. Check: `tests/js/matrix-rotate.test.ts`.
- [x] The determinant is 25, the multiplier's squared length is 25, and the length is 5.
  Check: the same test.
- [x] The inverse map returns every image point to its original in whole numbers (each
  coordinate of the round trip divides by 25 exactly). Check: the same test.
- [x] Two applications are multiplication by `(3 + 4i)² = −7 + 24i`. Check: the same test.
- [x] The base of the image is 30, five times the base 6, measured by squared distance
  900 against 36. Check: the same test.
- [x] Axes run −100 to +100 with labelled ticks, y positive up, and the origin marked.
  Check: `check-matrix-rotate.mjs` reads the tick labels and the origin mark.
- [x] Each vertex is labelled with its name and whole coordinates inside the figure, and
  the legend names both triangles. Check: the same script reads the six labels and the
  legend.
- [x] The matrix block reads `3 + 4i`, `25`, `4/3` and `3I + 4J`; no decimal angle
  appears. Check: the same script.

## Inherited invariants

From the rotator labs and the page specs beside them:

- **Exact integers only.** No `sin` or `cos` of a general angle, no float that claims
  exactness. The only trigonometry is the ratio `3/5, 4/5`.
- **Positive y is up.** The SVG's y is down, so the scale's range is flipped at output;
  the flip is one line in `app/src/scripts/matrix-rotate.ts`.
- **A figure is labelled inside it**: figure number, title, axis names, ticks, legend,
  and every integer point with its coordinates. Legend text is at least 15 px.
- **The page carries no rules.** The matrix and the map live in the lib; the page has one
  script import and its own layout CSS only.
- **No dead controls.** There are none: this sandbox is a drawing and the arithmetic.
- **Colour is the house palette.** Gold `#8c6a21` for the source, blue `#2f6fa8` for the
  image, the theme's muted ink for axes and grid.
- **The figure is square because the domain is square** (both axes −100..100); it is
  capped at 860 px so it does not push the arithmetic off the fold.
