# SPEC — the vine desk (`/vine/`)

**Status, 2026-12-16.** Baseline committed in `af80efa3` (exact-circle vine desk,
growth warp, fixed foliage, harmony/variety diagrams, Born weights, exact rational
bifurcation, labelled chaos experiment, cusp catastrophe switch, deterministic
Halton/MAP-Elites cycle). The current follow-up extends the cycle with varied spine
curvature/arc count, branch node/side/curl choices, leaf/berry locations and
subbranches off branch interiors. The **next-session ideas** (growth seasons,
field coverage, standalone chaos/catastrophe/collision/Möbius modules, ordering by
variable or chaos/catastrophe level) are specified below and are **not built yet**.

The operator's standing words for this branch:

> “the task is to show both harmony and variety in a graphic design; the first
> attempt can be like a vine with various branches and curls” (2026-12-14),
> “black and white 2 pt lines for now”, rectangles “tall, wide or square”, entries
> “starting at the bottom spreading up but sometimes from the side branching up and
> down”, and the growth warp must not reverse the vine: it “starts in the same
> place” and “the expansion begins at the beginning of the vine and expands as it
> grows.”
>
> “the next session will include biforkation and chaos and catastrophy code...”
> (2026-12-16).
>
> “vary the central spine curvature and number of curves, (left right etc) branch
> location, side, curl direction, leaf location, berry location (with all
> subbranch off the branch if it is not the end)” (2026-12-16).
>
> “i have paragraphs of information to add to the task, which is basically making
> the illustration more interesting by adding variety which comes not from random
> number generators but from equations and algorithms...” (2026-12-16).
>
> “an addition to the collision check idea is to check if the field is fully
> covered by the vine; vines tend to seek light, so an empty area gets filled in
> after a while... it seems reasonable to have different seasons of growth, so the
> first time the leaves and berries are sparse, and possible collisions are
> avoided. the second season would require more checking for collisions, etc. ...
> it seems to me most of those check can occur before the mobius mutation because
> any intersections or area questions will be invariant due to the nature of the
> mobius mutation... if the variations can be organized by the variable name or by
> the amount of ‘chaos’ or catastrophe included in each that is great. the chaos
> and catastrophe module should be able to stand alone... just like the mobius
> module and the spiral module... probably collision detection etc should stand
> alone as well... obviously branches nearer the start should have the ability to
> be longer with more turns, but they dont have to be. dont implement until the
> spec is reviewed..” (2026-12-16, later clarified: finish current variation work;
> hold the new season/coverage/standalone-module work until review).

## 1 · What the vine is

The vine is built from **circular arcs only**. Every station, arc centre, radius and
heading is an exact rational fraction (`exact-rational.ts`, BigInt `Qa`). One
canonical circle point is evaluated on the octant, `x(t) = (1 − t²)/(1 + t²)`,
`y(t) = 2t/(1 + t²)` at `t = 1/3` giving `(4/5, 3/5)`; exact swaps and sign flips
give the twelve rational directions. Turns come from Pythagorean triples
36.87° (3-4-5), 53.13° (4-3-5), 73.74° (7-24-25) and quarter turns. No decimal
trigonometry and no square roots enter a station; a real-trig drawing would be
labelled sampled.

Ink is black `#000` on white `#ffffff`, `stroke-width="2"` in a point-unit SVG
(`tall` 432×648 pt, `wide` 648×432 pt, `square` 540×540 pt). Model `+y` is up;
`vine-svg.ts` flips `+y` once at output. The page declares no margin; the shared
shell owns the half-inch viewport-fraction rule.

Harmony is the shared alphabet (one circle seed, rational turns, quarter-turn
volute law shrinking by `4/5` by default, one leaf size, one berry size, 2 pt ink).
Variety comes from deterministic choices within that alphabet — never from a
random-number generator.

## 2 · Current modules and files

| file                                    | role                                                                                                                                                 |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/src/pages/vine.astro`              | `/vine/` page: desk controls, save JSON, theory section, harmony and teaching components                                                             |
| `app/src/lib/vine.ts`                   | exact circle vine builder: `circlePoint`, `reflect8`, `rationalDirections`, `arcTurn`, `curl`, `leaf`, `buildVine`, `buildVineFromVariant`           |
| `app/src/lib/vine-variety.ts`           | deterministic Halton choices: `halton`, `haltonPoint`, `variantFor`, `BASE_VARIANT`, `LEAF_OPTIONS`, `LEAF_REPAIR_OPTIONS`, `summarizeVariant`       |
| `app/src/lib/vine-gallery.ts`           | deterministic repair to clear variants, MAP-Elites gallery, `clearVariantFor`, `buildCycleVine`, `cycleVariant`, `getVineGallery`, `variantFeatures` |
| `app/src/lib/vine-svg.ts`               | SVG writer, orientation, `FORMAT_PT`, `designBounds`, `arcPoint`                                                                                     |
| `app/src/lib/vine-clearance.ts`         | sampled clearance measure `clearanceReport` (floor 8, default spacing 2.5, exclusion 14)                                                             |
| `app/src/lib/vine-warp.ts`              | exact Gaussian-rational Möbius growth warp and `WARP_PRESETS`                                                                                        |
| `app/src/lib/gaussian.ts`               | exact Gaussian rationals                                                                                                                             |
| `app/src/lib/vine-dynamics.ts`          | exact rational bifurcation, logistic chaos readout, cusp catastrophe and potential SVG                                                               |
| `app/src/scripts/vine-desk.ts`          | desk wiring, localStorage, JSON save/load, previous/next variants                                                                                    |
| `app/src/scripts/vine-theory.ts`        | controls for the theory section                                                                                                                      |
| `app/src/components/VineHarmony.astro`  | harmony/variety algorithm, branch recipe table, Born weights, H1/Q1                                                                                  |
| `app/src/components/VineTheory.astro`   | B1/B2/C1/K1/K2 theory figures, controls, MAP-Elites table                                                                                            |
| `app/src/components/VineTeaching.astro` | teaching diagrams T1–T4                                                                                                                              |
| `tests/js/vine.test.ts`                 | unit tests (17 tests)                                                                                                                                |
| `app/scripts/check-vine.mjs`            | browser desk check                                                                                                                                   |
| `app/scripts/check-pages.mjs`           | page shell/margin check for `/vine/`                                                                                                                 |
| `scripts/export_vine.ts`                | static example export                                                                                                                                |

State and storage names: desk key `curve-lab.vine-desk/1`, file format
`curve-lab.vine/1`, options fields `curlDetail`, `curlShrink`, `curlScale`,
`leaves`, `berries`, `stations`, `warp`, `variant`. The JSON summary records
`arcs`, `leaves`, `berries`, `variant`, `minGap`, `collisions`. `variant` is a
deterministic Halton iteration number, not a random seed.

## 3 · Current variation extension (the code being finished)

`variantFor(n)` proposes deterministic choices from rotated Halton coordinates
(golden-ratio per-coordinate shift so early iterations spread across choices).
Iteration `0` is `BASE_VARIANT`, the original vine. `clearVariantFor(n)` repairs a
proposal against clearance:

- **Spine curvature and curve count.** `stem` uses one of six safe 4-arc curvature
  radius sets; `crownRadius` and `crownArcs` vary; branch `curlCount` varies, so
  total arc count and spine curvature vary.
- **Branch choices.** Each branch has its own `rotate`, `rotateTurn` (side),
  `arcTurn`, `arcTurnSign`, `arcRadius`, `curlRadius`, `curlCount`, `curlTurn`.
  Proposals are ordered by measured safe moves: curl direction on right branches
  `1/2`, side flip on left-middle branch `3`, station shift on branches
  `0/1/2/4`, with branch 4 able to move to station 1.
- **Leaves.** `LEAF_OPTIONS` holds exact station/direction options per original
  leaf slot; `LEAF_REPAIR_OPTIONS` adds fallbacks. Every leaf keeps the fixed size
  `a = 54`, `b = 18`, radius `90`. A leaf direction may be an exact degree from
  `LEAF_DEGREES` or `outward: true` (exact rational direction with maximal dot
  product from the foot).
- **Berries.** `berryBack[id]` is how many stations back from a volute end the
  berry sits (`0` or `1`). Every berry keeps radius `8`. One berry per volute.
- **Subbranches.** A subbranch has `parent`, `parentStation` strictly interior
  (never the base and never the volute end), its own turns/arcs/curl, its own leaf
  and its own berry. The safe probe is off `b-left-low` at interior station `3`.
- **Clearance repair.** Geometry is checked strokes-only at coarse spacing, risky
  changes are offered one at a time, then foliage is placed greedily and a dense
  pass (`spacing = 4`) moves a colliding leaf or berry. No random numbers are used
  anywhere. The MAP-Elites grid uses harmony (left/right fill balance) and variety
  (spread of branch reach), 3×2 cells, and prefers richer variants in a cell while
  keeping the gallery clear.

The current cycle keeps five main branches; subbranch count can add one; leaves
and berries follow the non-stem curves (`leaves = 6 + subbranches`,
`berries = 6 + subbranches`, `leaves = berries = strokes − 1`). If the operator
wants fixed total counts again, add an option `fixedCounts` and restrict the
generator; this is an open decision below.

## 4 · Next-session design (NOT built yet; review before implementation)

### 4.1 Standalone modules

Split the coupled pieces so they stand alone, like `pyth_triples` / the spiral
module. Proposed files, all pure TypeScript with no vine imports:

- **`app/src/lib/chaos.ts`** — exact rational bifurcation and iterated maps:
  `bifurcationAt(lambda)`, `logisticStep(r, x)`, `exactLogisticOrbit(r, x0, steps)`,
  `chaosExperiment(r, steps)`, `rationalSkewMap(r, a, x)`, `bimodalMap(r, c, d, b, x)`,
  `intermittencyMap(eps, a, b, x)`, `torusCircleMap(u, K)`, `shilnikovRational(u)`.
  No vine, DOM or SVG imports. Tests: `tests/js/chaos.test.ts`.
- **`app/src/lib/catastrophe.ts`** — the cusp and higher catastrophes:
  `cuspDiscriminant(a, b)`, `catastropheAt(a, b)`, `cubicValue(a, b, z)`,
  `CATASTROPHE_PRESETS`, `bifurcation presets and cusp manifold` (`cuspPoint`,
  `cuspCrossing`, `cuspSamples`, `mobiusStep`), `potentialSvg(a, b, roots)`.
  No vine imports. Tests: `tests/js/catastrophe.test.ts`.
- **`app/src/lib/mobius.ts`** — generic exact Gaussian-rational Möbius map
  (`mobiusPoint`, `mobiusArc`, `mobiusDisk`, `WARP_PRESETS`); `vine-warp.ts`
  becomes a thin adapter over it. Tests: `tests/js/mobius.test.ts`.
- **`app/src/lib/collision.ts`** — generic circle-arc/disk clearance and coverage:
  `arcSamples(arc, spacing)`, `clearanceBetween(a, b)`, `clearanceReport(entities)`,
  `intersects(a, b)`, `fieldCoverage(shapes, frame, grid)` and shape types
  (`ArcShape`, `DiskShape`, `Entity`). No vine imports; `vine-clearance.ts`
  becomes an adapter that projects `VineDesign` to shapes. Tests:
  `tests/js/collision.test.ts`.
- **Vine adapters stay vine-specific:** `vine.ts`, `vine-variety.ts`,
  `vine-gallery.ts`, `vine-clearance.ts`, `vine-warp.ts`, `vine-svg.ts`,
  `vine-dynamics.ts` (or `vine-dynamics.ts` re-exports from `chaos.ts` and
  `catastrophe.ts` for compatibility).

### 4.2 Seasons of growth and light-seeking coverage

A **season** is an integer `season >= 1` (default `1`) on the variant/desk state:
`VineOptions.season`, stored in localStorage/JSON. The same exact vine geometry
can be dressed differently by season:

- **Season 1 — sparse establishment.** Few leaves and berries (e.g. targets
  `leafTarget = 3`, `berryTarget = 2`), fewer branch curls, only the coarse
  clearance floor and conservative placements. This avoids collisions early.
- **Season 2 — growth.** More foliage/berries (e.g. `leafTarget = 6`,
  `berryTarget = 5`), more checking and denser coverage.
- **Season 3 — mature / light-seeking.** Full foliage (`leafTarget = 8+`,
  `berryTarget = 6+`), subbranches allowed, coverage target raised; empty field
  areas are filled first. Checks get stricter each season.

Variables: `SEASON_PLANS: Record<number, SeasonPlan>` with
`{ leafTarget, berryTarget, subbranchMax, coverageTarget, clearanceScale }`.
Counts in a season are bounded by the plan; no random numbers.

**Field coverage (light-seeking).** `fieldCoverage` samples the field frame (or
model box) on a fixed rational/regular grid and marks a sample covered when its
distance to any ink shape (arc, leaf, berry outline, or its dilated `coverRadius`
kernel) is within the chosen radius. Return:
`{ coveredFraction, emptyCells, largestEmptyPocket, sampleCount, grid, preWarp, label }`.
A variant's “light score” is the uncovered fraction; candidates with a large
empty pocket get a deterministic fill move (extend a branch curl, add a leaf, or
add a subbranch into that pocket) in the next season. `coverRadius` and grid size
are declared; the metric is sampled and labelled sampled. “Fully covered” means
`coveredFraction >= 1 - tolerance` for the declared grid/tolerance (define the
tolerance and grid explicitly in the UI readout).

### 4.3 Checks before the Möbius mutation

The Möbius map `w = s|p|²/(z − p) − w(foot)` (growth presets put the pole outside
all vine circles, so it is a bijection on the vine) maps circles to circles and
preserves incidence: two curves that cross before the warp cross after it, and
disjoint shapes stay disjoint. Therefore:

- Run `clearanceReport`, `intersects`, branch/leaf/berry collision checks and
  coverage “empty/non-empty” tests on the **un-warped exact geometry** first.
  This is both faster and exact. Only after those pass, apply the warp.
- **Area fraction is not invariant.** If `coveredFraction` is meant as the
  **visible post-warp page fraction**, it changes by the conformal area weight
  `|dw/dz|² = (s|p|²/|z−p|²)²`. To remain honest choose one:
  1. report coverage **pre-warp** and say so in the readout, or
  2. compute the post-warp fraction by weighting each pre-warp sample by the
     Jacobian squared and normalising (still deterministic, no post-warp
     sampling).
     The spec requires the readout to state which one is shown (`preWarp: true/false`).
- Keep one optional final sanity check after the warp for tests/diagnostics, not in
  the hot loop.

### 4.4 Ordering variety by variable or by chaos/catastrophe level

Each variant carries a `VariantTags` record, for example:

```ts
interface VariantTags {
  primaryAxis: "spine" | "branch" | "leaf" | "berry" | "subbranch" | "warp" | "season";
  spineArcs: number;
  branchCount: number;
  subbranchCount: number;
  leafCount: number;
  berryCount: number;
  chaos: Qa; // rational level in [0, 1], from the chosen chaos preset parameter
  catastrophe: Qa; // rational level in [0, 1], from (a,b) distance/regime inside the cusp
  season: number;
}
```

Expose `orderVariants(gallery, mode)` with two modes:

- `mode: "variable"` groups/orders by the variable name (`stem`, `branch`, `leaf`,
  `berry`, `subbranch`, `warp`, `season`), with the variable's primary axis first;
- `mode: "intensity"` orders by `chaos` then `catastrophe` (or a declared weighted
  rational key), so calm harmonic curves and chaotic/catastrophic variants are
  together. The gallery table can show columns for the tags. The operator asked
  that variations be organised “by the variable name or by the amount of chaos or
  catastrophe included in each”; both modes are required.

### 4.5 Branch capacity near the foot

Branches nearer the start should have the **ability** to be longer and carry more
turns; this is an upper bound, not a requirement. Define:

```
branchBudget(node, stemArcs) = {
  maxCurlCount = clamp(round(maxCurl * (stemArcs - node + 1) / stemArcs), minCurl, maxCurl),
  maxArcRadius = clamp(round(maxArc  * (stemArcs - node + 1) / stemArcs), minArc, maxArc),
  maxSubBranches = node <= ceil(stemArcs/2) ? 2 : 1
}
```

Lower branches may be longer and turn more; the deterministic proposal picks
within `[min, max]` from Halton coordinates, and the repair pass only enforces the
upper bound. State the formula on the page so the reader sees why lower branches
can reach further.

### 4.6 Pseudocode for the next generator

```
variantFor(iteration, season, axes):
  point = rotateHalton(iteration, dims, golden)       # deterministic, no RNG
  stem = STEM_PRESETS[pick(point)]
  crown = { radius, arcs }
  for each branch slot i:
    node = clamp(base.node + shift(pick), 1, stem.length)
    turn rotation / side / arc / curl from rational tables
    budget = branchBudget(node, stem.length)          # ability, not force
    curlCount <= budget.maxCurlCount
  subBranches = offer interior-station subbranch(es)  # parentStation < last station
  leaves = leaf slots tied to curves, season leafTarget
  berries = volute stations, season berryTarget and berryBack 0/1/2
  warp = warp preset (applied last)

clearVariantFor(iteration, season):
  candidate = variantFor(...)
  check pre-warp geometry with standalone collision module
  check/place foliage to season targets and clearance floor
  if coverage < season coverageTarget: propose light-seeking fill moves
  if any check fails: drop risky proposal or reject candidate
  apply Möbius warp last
  return candidate + VariantTags + measured coverage/clearance

gallery:
  for iterations 0..N:
     v = clearVariantFor(...) or reject with reason
     features = { harmony, variety } from variantFeatures
     cell = mapElitesCell(features, grid)
     keep clearest/richest representative per cell
  orderVariants(gallery, mode)  # "variable" or "intensity"
```

## 5 · Checks, invariants and guards

- Circles only: every path `d` uses `M`, `A`, `Z` only; no `<ellipse>`.
- Exact stations/centres: each arc start/end lies on its exact centre circle;
  consecutive arcs share their station and are tangent (cross product zero).
- Volute law: every quarter turn shrinks radius by the chosen exact rational
  ratio (default `4/5`); curl counts vary but each volute still follows the law.
- Fixed leaf size `54×18`, outline radius `90`; fixed berry radius `8`; independent
  leaves/berries toggles.
- Black and white, 2 pt, point sizes, `+y` flip at output only.
- No collisions at floor 8 for every gallery entry; `clearanceReport(design)`
  default must report 0 collisions in tests.
- No random numbers: only Halton coordinates and exact rational tables; same
  iteration reproduces the same variant and SVG.
- Subbranches attach only to branches/earlier subbranches at an interior station
  (`1 <= parentStation <= parent.curlCount`, never the volute end); all subbranches
  come off a branch, never the stem/crown directly.
- Seasons: counts increase monotonically with season; season 1 is sparse; every
  season's entries clear the clearance floor; coverage readout is labelled sampled
  and says pre-warp or post-warp.
- Branch budget: `maxCurlCount` and `maxArcRadius` are non-increasing with `node`;
  proposals never exceed the bound; they do not have to reach it.
- Current copy checks: `node --test tests/js/vine.test.ts` (17 tests),
  `node app/scripts/check-vine.mjs`, `node app/scripts/check-pages.mjs /vine/`.
  Next session adds `tests/js/chaos.test.ts`, `catastrophe.test.ts`,
  `collision.test.ts`, `mobius.test.ts` and updates `vine.test.ts` +
  `check-vine.mjs` for seasons/coverage/order modes.

## 6 · Open decisions for the operator

1. **Counts:** should main branch count stay 5, and should leaf/berry counts stay
   fixed across a cycle, or follow seasons/subbranches as proposed?
2. **Field coverage definition:** grid resolution, `coverRadius` dilation, and
   whether the readout reports pre-warp coverage or Jacobian-weighted post-warp
   coverage.
3. **Seasons:** is `season` a desk control cycling 1→2→3, or does each Next variant
   advance a season automatically? Should Previous/Next cycle within one season or
   across all seasons?
4. **Ordering default:** variable-name grouping or chaos/catastrophe intensity as
   the first gallery order?
5. **Standalone module names:** `chaos.ts` + `catastrophe.ts` split, or one
   `rational-dynamics.ts`; should `vine-dynamics.ts` remain as a compatibility
   re-export?
6. **Branch capacity:** confirm the rational `branchBudget` shape above and whether
   lower branches should sometimes be shorter as well as sometimes longer.

## 7 · Limits for now

Black lines, 2 pt stroke, white ground; rectangles only (tall, wide, square);
bottom or side entrance; circles/arcs only. No fill, no flower, no ellipses or
higher-degree curves. Leaves and berries are optional outline shapes with fixed
sizes. The growth warp presets stay on the upward axis (`0+5000i`, `0+3000i`,
`0+2000i`) and clear the floor. Coverage/seasons/standalone modules are proposed
only until reviewed.
