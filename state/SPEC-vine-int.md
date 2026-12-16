# SPEC — the vine desk (`/vine/`)

**Status, 2026-12-16:** exact-circle vine desk with growth warp, fixed foliage,
harmony/variety diagrams, exact rational bifurcation, labelled chaos experiment,
cusp catastrophe regime switch and deterministic Halton/MAP-Elites variety.

**The page:** `app/src/pages/vine.astro`.
**The maths:** `app/src/lib/vine.ts` (`circlePoint`, `reflect8`, `rationalDirections`,
`arcTurn`, `curl`, `leaf`, `buildVine`).
**The theory maths:** `app/src/lib/vine-dynamics.ts` (`bifurcationAt`, `cuspPoint`,
`cuspCrossing`, `mobiusStep`, `chaosExperiment`, `catastropheAt`, `potentialSvg`).
**The deterministic variety:** `app/src/lib/vine-variety.ts` (`halton`, `haltonPoint`,
`variantFor`) and `app/src/lib/vine-gallery.ts` (`getVineGallery`, `cycleVariant`,
`variantFeatures`).
**The SVG writer:** `app/src/lib/vine-svg.ts` (`vineSvg`, `orientDesign`, `orientPoint`, `FORMAT_PT`).
**The clear-space measure:** `app/src/lib/vine-clearance.ts` (`clearanceReport`).
**The Gaussian-rational layer:** `app/src/lib/gaussian.ts` (`giMul`, `giDiv`, `giConj`, `giNorm2`).
**The Möbius warp:** `app/src/lib/vine-warp.ts` (`invertArc`, `invertPoint`, `invertDesign`, `WARP_PRESETS`).
**The desk wiring:** `app/src/scripts/vine-desk.ts`; theory controls `app/src/scripts/vine-theory.ts`.
**The harmony/variety section:** `app/src/components/VineHarmony.astro` (`branchChoices`).
**The theory section:** `app/src/components/VineTheory.astro`.
**The teaching diagrams:** `app/src/components/VineTeaching.astro`.
**The tests:** `tests/js/vine.test.ts`; browser check `app/scripts/check-vine.mjs`.

## What it is

The operator, 2026-12-14: "the task is to show both harmony and variety in a graphic
design; the first attempt can be like a vine with various branches and curls", with "black
and white 2 pt lines for now", rectangles "tall, wide or square", and entrances "starting
at the bottom spreading up but sometimes from the side branching up and down".

The vine is built from **circular arcs only**. One rational point on the unit circle is
evaluated on the canonical octant, `x(t) = (1 − t²)/(1 + t²)`, `y(t) = 2t/(1 + t²)` at
`t = 1/3` → `(4/5, 3/5)`; the other rational directions are its exact swaps and sign flips.
The main stem is four arcs turning by the rational turns 53.13°, 90°, 36.87° and 73.74°.
Five branches leave stem stations with a tangent turned by a rational angle, take one arc,
and end in a volute of quarter-turn arcs whose radius is multiplied by the shrink ratio
(4/5 by default) after each quarter turn. Leaves are optional outlines made of two
circular arcs, the second the exact mirror of the first across the leaf's axis.

## Rules, each with a check

- **Circles only.** Every path `d` uses only `M`, `A` and `Z`: no line, cubic, quadratic, ellipse or
  other command. Check: `tests/js/vine.test.ts` (path command regex); SVG has no `<ellipse>`.
- **Exact stations and centres.** Every arc's start and end satisfy
  `(P − C)·(P − C) = R²` in exact fractions; every stroke join shares its station
  exactly and the two radius vectors are collinear (tangent join). Check: `vine.test.ts`.
- **Volute law.** Every quarter turn shrinks the radius by the chosen exact ratio
  (default 4/5) and turns a right angle. Check: `vine.test.ts`.
- **Leaf mirror and fixed sizes.** A leaf's two centres are symmetric across its axis, on
  the perpendicular through the midpoint of base and tip. Every leaf uses the same
  fixed size `a = 54`, `b = 18`, radius `R = 90` (the 54-72-90 triple), and every berry is
  a fixed circle of radius 8 at a volute end, including after any growth warp; warped
  leaves keep their size and turn by the local tangent's conformal angle. Leaf and berry
  counts follow the branch/volute count, and each has its own independent toggle.
  Check: `vine.test.ts` (`leaves and berries keep one fixed size everywhere, including
  after the warp`).
- **No collisions.** The default vine has zero pairs closer than the 8-unit floor;
  the clearance measure flags the same vine when the floor is raised to 20.
  Check: `vine.test.ts`; the desk prints the live measure.
- **Gaussian rationals are exact.** `a + bi` with rational parts is a pair of `Qa`
  fractions; `giMul`, `giDiv` and `giPow` use only exact fraction arithmetic and agree
  with the real rotation-and-scale matrix. Check: `vine.test.ts` (Gaussian rationals).
- **Growth warp anchors the foot and expands upward.** A preset applies
  `w = s·|p|²/(z − p) − w(foot)` with a Gaussian-rational pole `p` on the upward axis
  ahead of the topmost tip (`p = 0 + 5000i`, `0 + 3000i` or `0 + 2000i`), and positive
  rational scale `s`. The foot maps exactly to `(0, 0)`, the first growth step stays
  up-right (growth direction is not reversed), the top tip lands above the foot, and the
  local stretch `s|p|²/|z − p|²` is larger at the tip than at the foot (at least 1.1×).
  Every warped arc still has exact rational centre, radius, start and end on its circle;
  joined arcs stay joined and tangent; a pole inside a source circle reverses that arc's
  direction; each preset stays above the 8-unit clearance floor and the SVG header/legend
  names the pole and the Gaussian-rational warp. Check: `vine.test.ts` (circle image,
  every preset, the growth test); `app/scripts/check-vine.mjs` (the select changes the
  drawing, names the pole, persists on reload and resets).
- **Black and white, 2 pt.** The SVG uses only `#000` and `#ffffff`; every ink group carries
  `stroke-width="2"` and the SVG width/height are in points (`pt`). Check: `vine.test.ts`.
- **Three rectangles, three entrances.** `tall` 432×648 pt, `wide` 648×432 pt, `square`
  540×540 pt; `bottom` leaves the model, `left`/`right` turn it by an exact quarter turn.
  Check: `vine.test.ts`; `app/scripts/check-vine.mjs` changes both selects in a browser.
- **Harmony, variety and the choice algorithm.** `/vine/` explains in plain English and
  then technically: harmony is the fixed alphabet (one seed, rational turns, 4/5 volute
  law, one leaf size, one berry size, 2 pt ink); variety is the five branch-node/turn/arc/
  volute choices, warp and frame; the ordered algorithm and two diagrams (H1 flow, Q1
  Born weights) are on the page. The five branch turns carry exact Gaussian-rational
  amplitudes `ψ = 1 + q` (q = cos θ + i sin θ); their Born shares `P = |ψ|² / Σ|ψ|²` are
  exact fractions summing to 1 (18/175, 9/35, 32/175, 8/35, 8/35). Check: `branchChoices()`
  in `vine.ts`, the table and figures on `/vine/`, and `state/SPEC-vine-int.md`.
- **Teaching diagrams.** Four labelled diagrams (T1 rational symmetry, T2 3-4-5 turn,
  T3 shrinking volute, T4 inversion) sit at the bottom of `/vine/`, each with a plain-English
  caption and labels inside the figure. Check: `app/src/components/VineTeaching.astro` and
  `node app/scripts/check-pages.mjs /vine/`.
- **Desk I/O.** Controls persist in `localStorage` under `curve-lab.vine-desk/1`; the JSON
  block is `curve-lab.vine/1`, carries `name`, `view`, `options` and the measured summary,
  and can be copied, downloaded and loaded back; reset restores the first vine.
  Check: `app/scripts/check-vine.mjs` (reload, load file, reset).
- **Page layout.** The shared shell owns the half-inch margin; the figure is left, the
  controls right at wide widths, and the three type buttons and draft mark are present.
  Check: `node app/scripts/check-pages.mjs /vine/`.
- **Exact rational bifurcation.** The map `x ↦ x² + λ` has fixed points
  `x² − x + λ = 0` with discriminant `Δ = 1 − 4λ`; at `λ = 1/4` the two exact branches
  meet at `x = 1/2`. Four rational λ presets show two branches, the merge, and no real
  branch, and the figure and readout are built from the exact formula. Check:
  `vine.test.ts` (`exact rational bifurcation`) and `check-vine.mjs` (B1 controls/readout).
- **Pre-solved rational cusp manifold.** `z(u)` and `a(u)` are smooth rational sweeps
  through a Möbius step `s(u) = k u / (1 + (k − 1)u)`, with `x = a` and `y = z³ − a z`
  evaluated exactly; a control path that crosses `a = 0` produces the S-cliff with no
  cubic solver. Check: `vine.test.ts` (`pre-solved rational cusp manifold`).
- **Labelled chaos experiment.** The logistic map `x ↦ r x (1 − x)` is iterated in exact
  rational fractions from `x₀ = 1/10` and `101/1000`; the readout gives the exact
  separation after 8 steps and its growth, plus a separately labelled sampled attractor
  window. At `r = 4` separation grows more than 100×; at `r = 2` it shrinks and the
  attractor collapses to `1/2`. Check: `vine.test.ts` (`labelled chaos experiment`) and
  `check-vine.mjs` (C1 changes with `r`).
- **Cusp catastrophe regime switch.** For `z³ − a z − b = 0` the exact discriminant is
  `D = 4a³ − 27b²`. `D > 0` is the curl regime (two stable wells, three rational roots),
  `D < 0` is the branch regime (one stable well) and `D = 0` is the switch boundary. The
  potential `V(z) = z⁴/4 − a z²/2 − b z` is drawn sampled with exact rational roots
  marked, and changing the preset switches the readout and drawing. Check:
  `vine.test.ts` (`catastrophe regime switch`) and `check-vine.mjs` (K1/K2 switch).
- **Deterministic variety without random numbers.** Previous/Next cycles a gallery of
  clear vine variants. Each variant is a deterministic Halton low-discrepancy iteration
  (iteration 0 is the original vine) selecting rational radius offsets; a MAP-Elites grid
  on measured harmony/variety keeps one clear representative per occupied cell and
  rejects collisions. Every variant keeps 7 strokes (stem, crown, five branches), 65
  arcs, 6 leaves and 6 berries. The variant iteration is stored in desk state and JSON
  as `options.variant`. Check: `vine.test.ts` (`deterministic Halton variety`) and
  `check-vine.mjs` (Previous/Next, fixed counts, clear, reload).

## Limits for now

Black lines, 2 pt stroke at the stated rectangle size, white ground. Rectangles only
(tall, wide, square); bottom or side entrance. Leaves and berries are optional outline
shapes with fixed sizes (leaf 54×18, outline radius 90; berry radius 8); their counts
follow the number of branches/volutes, one leaf/branch attachment and one berry per volute.
No fill, no flower. Triangular, circular and hexagonal spaces are explicitly not built yet.
