# SPEC — the vine desk (`/vine/`)

**Status, 2026-12-16.** Baseline committed in `af80efa3` (exact-circle vine desk,
growth warp, fixed foliage, harmony/variety diagrams, Born weights, exact rational
bifurcation, labelled chaos experiment, cusp catastrophe switch, deterministic
Halton/MAP-Elites cycle). The follow-up in `3d8aace2` extended the cycle with varied
spine curvature/arc count, branch node/side/curl choices, leaf/berry locations and
subbranches off branch interiors. The later 2026-12-16 vine pass expands the spine
presets (contrasting curvature ratios and 5-arc spines), gives the bottom and top
branches real pose choices, fixes the Halton coordinate spread, and raises the
4×3 MAP-Elites gallery to 10 clear regular entries from 19 evaluated candidates,
and shows those regular variants (numbered) followed by the 9 extra clear
candidates in three-across grids at the bottom of `/vine/` after a horizontal rule. The standalone modules `chaos.ts`,
`catastrophe.ts`, `mobius.ts` and `collision.ts` (with `fieldCoverage`,
`clearanceBetween`, `intersects`) are now built; the growth-season/ordering/
branch-budget/desk-readout stage is still specified below for the next pass.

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

| file                                    | role                                                                                                                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/src/pages/vine.astro`              | `/vine/` page: desk controls, save JSON, theory section, harmony and teaching components                                                                                    |
| `app/src/lib/vine.ts`                   | exact circle vine builder: `circlePoint`, `reflect8`, `rationalDirections`, `arcTurn`, `curl`, `leaf`, `buildVine`, `buildVineFromVariant`                                  |
| `app/src/lib/vine-variety.ts`           | deterministic Halton choices: `halton`, `haltonPoint`, `variantFor`, `BASE_VARIANT`, `LEAF_OPTIONS`, `LEAF_REPAIR_OPTIONS`, `summarizeVariant`                              |
| `app/src/lib/vine-gallery.ts`           | deterministic repair to clear variants, MAP-Elites gallery, `clearVariantFor`, `buildCycleVine`, `cycleVariant`, `getVineGallery`, `variantFeatures`                        |
| `app/src/lib/vine-svg.ts`               | SVG writer, orientation, `FORMAT_PT`, `designBounds`, `arcPoint`                                                                                                            |
| `app/src/lib/vine-clearance.ts`         | sampled clearance measure `clearanceReport` (floor 8, default spacing 2.5, exclusion 14)                                                                                    |
| `app/src/lib/vine-warp.ts`              | exact Gaussian-rational Möbius growth warp and `WARP_PRESETS`                                                                                                               |
| `app/src/lib/gaussian.ts`               | exact Gaussian rationals                                                                                                                                                    |
| `app/src/lib/vine-dynamics.ts`          | compatibility re-export of `chaos.ts` and `catastrophe.ts`                                                                                                                  |
| `app/src/lib/chaos.ts`                  | standalone exact bifurcation, logistic chaos and rational map families; no vine imports                                                                                     |
| `app/src/lib/catastrophe.ts`            | standalone pre-solved cusp manifold, cusp discriminant/regime and potential SVG; no vine imports                                                                            |
| `app/src/lib/mobius.ts`                 | standalone exact Gaussian-rational Möbius point/arc/disk map and generic presets; no vine imports                                                                           |
| `app/src/lib/collision.ts`              | standalone circle-arc/disk clearance, exact incidence (`intersects`) and sampled `fieldCoverage`; no vine imports                                                           |
| `app/src/lib/exact-sampling.ts`         | reusable exact rational circle directions from coprime (p,q) and Halton with distinct prime per dimension; geometric methods preferred, no bit-mixing PRNG; no vine imports |
| `app/src/scripts/vine-desk.ts`          | desk wiring, localStorage, JSON save/load, previous/next variants                                                                                                           |
| `app/src/scripts/vine-theory.ts`        | controls for the theory section                                                                                                                                             |
| `app/src/components/VineHarmony.astro`  | harmony/variety algorithm, branch recipe table, Born weights, H1/Q1                                                                                                         |
| `app/src/components/VineTheory.astro`   | B1/B2/C1/K1/K2 theory figures, controls, MAP-Elites table                                                                                                                   |
| `app/src/components/VineTeaching.astro` | teaching diagrams T1–T4                                                                                                                                                     |
| `tests/js/vine.test.ts`                 | unit tests (17 tests)                                                                                                                                                       |
| `app/scripts/check-vine.mjs`            | browser desk check                                                                                                                                                          |
| `app/scripts/check-pages.mjs`           | page shell/margin check for `/vine/`                                                                                                                                        |
| `scripts/export_vine.ts`                | static example export                                                                                                                                                       |

State and storage names: desk key `curve-lab.vine-desk/1`, file format
`curve-lab.vine/1`, options fields `curlDetail`, `curlShrink`, `curlScale`,
`leaves`, `berries`, `stations`, `warp`, `variant`. The JSON summary records
`arcs`, `leaves`, `berries`, `variant`, `minGap`, `collisions`. `variant` is a
deterministic Halton iteration number, not a random seed.

## 3 · Current variation extension (the code being finished)

`variantFor(n)` proposes deterministic choices from rotated Halton coordinates.
The coordinates cycle the small Halton bases `2, 3, 5, 7, 11, 13, 17, 19`
instead of one high prime per decision, then add a rational phase shift per
decision on a 24-step circle (each step is 15°, the fraction `1/24`), strided by 7
steps (105°; 7 and 24 are coprime, so the 24 steps are visited once each). No
irrational constant is used: the golden ratio is gone. High-prime bases were
replaced because their first iterations moved in tiny steps and made early frames
choose almost the same option. Iteration `0` is `BASE_VARIANT`, the original vine.
`clearVariantFor(n)` repairs a proposal against clearance:

- **Spine curvature and curve count.** `STEM_PRESETS` has 14 safe presets: nine
  4-arc presets whose radius ratios differ strongly (a uniform scale would vanish
  in the fitted frame) and five 5-arc presets adding a rational turn before the
  crown. `crownRadius` (4 choices) and `crownArcs` (6 choices) vary; branch
  `curlCount` varies, so total arc count and spine curvature vary.
- **Branch choices.** `BRANCH_TABLES` holds measured safe node stations and
  `(rotate, rotateTurn)` orientations for each of the five branch slots, with the
  original pose first. The bottom two branches choose from their own tables too:
  lower-left can attach at stations 1–4 and turn `b2+`, `b+`, `k−` or `quarter+`;
  lower-right at stations 1 or 3 and turn `a−`, `c−` or `k−`. Each branch also
  picks `arcRadius`, `curlRadius`, `curlCount` and a left/right `curlTurn`.
- **Leaves.** `LEAF_OPTIONS` holds exact station/direction options per original
  leaf slot; `LEAF_REPAIR_OPTIONS` adds fallbacks, and the repair can search
  outward directions at stations 1–3 and every rational direction, reattaching to
  another curve only if its own curve has no clear placement. Every leaf keeps the
  fixed size `a = 54`, `b = 18`, radius `90`. A leaf direction is an exact degree
  from `LEAF_DEGREES` or `outward: true` (exact rational direction with maximal
  dot product from the foot).
- **Berries.** `berryBack[id]` is how many stations back from a volute end the
  berry sits (`0` or `1`). Every berry keeps radius `8`. One berry per volute.
- **Subbranches.** A subbranch has `parent` (chosen from the main branches),
  `parentStation` strictly interior (never the base and never the volute end),
  its own turns/arcs/curl, its own leaf and its own berry. A fallback subbranch
  stays on `b-left-low` at interior station 3 if the chosen parent clashes.
- **Clearance repair.** Core geometry (spine, crown, branch sizes) is tried as a
  whole and then one piece at a time. Branch orientation, node and curl changes
  are offered one at a time with a second table option as fallback; geometry is
  checked strokes-only. Foliage is placed greedily by checking the candidate leaf
  against the rest of the drawing, then one final pass at the default sampled
  spacing (`2.5`) repairs a colliding leaf or berry. No random numbers are used
  anywhere. The MAP-Elites grid uses harmony (left/right fill balance) and variety
  (spread of branch reach), now 4×3 cells with edges `H = [0.74, 0.79, 0.90]` and
  `V = [0.61, 0.74]`, 18 candidates, and prefers richer variants in a cell while
  keeping the gallery clear. The gallery has 10 clear regular entries including the
  original, with at least 8 distinct spine choices.

The current cycle keeps five main branches; subbranch count can add one; leaves
and berries follow the non-stem curves (`leaves = 6 + subbranches`,
`berries = 6 + subbranches`, `leaves = berries = strokes − 1`). If the operator
wants fixed total counts again, add an option `fixedCounts` and restrict the
generator; this is an open decision below.

## 4 · Next-session design (NOT built yet; review before implementation)

### 4.1 Standalone modules (built)

The coupled pieces are split so they stand alone, like `pyth_triples` / the spiral
module. Every new file is pure TypeScript with no vine, DOM or SVG imports; each
depends only on `exact-rational.ts` (and `mobius.ts` also on `gaussian.ts`). A
source-text guard in each test checks these files import no vine module.

- **`app/src/lib/chaos.ts`** — exact rational bifurcation and iterated maps:
  `bifurcationAt(lambda)`, `BIFURCATION_PRESETS`, `rationalSqrt(a)`,
  `bifurcationText(lambda)`, `CHAOS_R_PRESETS`, `logisticStep(r, x)`,
  `logisticFixedPoints(r)` (exact fixed points and multipliers, with `stable` /
  `neutral` flags: r = 2 stable, r = 3 neutral at multiplier −1, r = 4 unstable),
  `exactLogisticOrbit(r, x0, steps)`, `chaosExperiment(r, steps)` (exact rational
  separation, plus labelled sampled-double attractor window and standard Lyapunov
  exponent `λ = (1/N) Σ ln|r(1 − 2xᵢ)|`), `chaosText(r)`,
  `rationalSkewMap(r, a, x)`, `bimodalMap(r, c, d, b, x)`,
  `intermittencyMap(eps, a, b, x)`, `torusCircleMap(u, K)`,
  `shilnikovRational(u)`. The three extra rational families are pinned as:
  `rationalSkewMap = r x (1 − x)/(1 + a x)`,
  `bimodalMap = r x (1 − x)((x − c)² + d)/(1 + b x²)`,
  `intermittencyMap = x + eps + a x² + b x³`,
  `torusCircleMap = u + 1/3 − K u(1 − u)(1 − 2u)/(1 + 4u(1 − u))`,
  `shilnikovRational(u)` returns the exact rational point
  `((1 − u²)/(1 + u²), (2u + u²)/(1 + u²))` (stereographic circle with the
  return lifted by `u²/(1 + u²)`). Tests: `tests/js/chaos.test.ts`.
- **`app/src/lib/catastrophe.ts`** — the cusp and catastrophe layer:
  `cuspDiscriminant(a, b)`, `catastropheAt(a, b)`, `cubicValue(a, b, z)`,
  `CATASTROPHE_PRESETS`, `CUSP_PATH_PRESETS` (the pre-solved cusp manifold:
  `cuspPoint`, `cuspCrossing`, `cuspSamples`, `mobiusStep`), `cuspText`,
  `catastropheText`, `potentialSvg(a, b, roots)`. `mobiusStep` here is the
  rational speed control `s(u) = k u/(1 + (k − 1)u)`, not the generic circle map
  in `mobius.ts`. Tests: `tests/js/catastrophe.test.ts`.
- **`app/src/lib/mobius.ts`** — generic exact Gaussian-rational Möbius map:
  `mobiusPoint`, `mobiusArc`, `mobiusDisk`, `WARP_PRESETS`, `warpPreset`,
  `isWarpId`, `poleVec`, `presetScale`, `poleScale`. All map
  `w = s|p|²/(z − p)` exactly; `mobiusArc` preserves extra fields on the arc and
  reverses `ccw` when the pole is inside the source circle; `mobiusDisk` returns
  the image circle plus `reversed` and throws if the pole lies on the circle.
  `vine-warp.ts` is a thin adapter adding the foot anchor and mapping a whole
  `VineDesign`. Tests: `tests/js/mobius.test.ts`.
- **`app/src/lib/collision.ts`** — generic circle-arc/disk clearance and coverage:
  `arcSamples(arc, spacing)`, `clearanceBetween(a, b)`, `clearanceReport(entities)`,
  `clearanceAgainst(subject, others)`, `intersects(a, b)`,
  `fieldCoverage(shapes, frame, grid, options)` and shape types (`ArcShape`,
  `DiskShape`, `Shape`, `Entity`, `ClearanceEntry`, `ClearanceReport`,
  `CoverageReport`). `clearanceReport` accepts entities (or bare shapes) and keeps
  the declared-port junction exclusion and berry-owner seat rule; `intersects`
  uses exact circle/circle and arc/disk incidence (only angles are doubles). Tests:
  `tests/js/collision.test.ts`.
- **Vine adapters stay vine-specific:** `vine.ts`, `vine-variety.ts`,
  `vine-gallery.ts`, `vine-clearance.ts` (projects `VineDesign` to `Entity[]` and
  shapes), `vine-warp.ts` (anchor + design map), `vine-svg.ts`, and
  `vine-dynamics.ts` (compatibility re-export of `chaos.ts` and `catastrophe.ts`).

### 4.2 Seasons of growth and light-seeking coverage (next pass; generic `fieldCoverage` built)

A **season** is an integer `season >= 1` on the variant/desk state:
`VineOptions.season`, stored in localStorage/JSON. The same exact vine geometry
can be dressed differently by season. **Recommended decisions to keep the current
desk unchanged:** keep `season = 3` (full foliage) as the default for existing
saved desks and tests; season 1 and 2 are opt-in through the desk control. A
season changes foliage dressing and branch-curl choices only; the five main
branches and the exact stroke geometry stay the same. Sparse seasons take the
first `leafTarget` leaf slots and first `berryTarget` volute positions rather than
redecorating each volute; the invariant `leaves = berries = strokes − 1` is
amended to "full-season counts" and tests will check the season plan bounds in
addition to non-empty counts.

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

**Field coverage (light-seeking).** Generic `fieldCoverage(shapes, frame, grid,
options)` is built in `collision.ts`. It samples the field frame on a regular grid
at cell centres and marks a sample covered when its distance to any ink shape
(arc, or filled disk boundary distance) is within `coverRadius`. Declared defaults:
`grid = { cols: 24, rows: 24 }`, `coverRadius = 12` model units, `tolerance = 0`,
`preWarp = true`; the frame will be the model box of the un-warped design expanded
by `coverRadius` (so the frame edge is not an artificial empty strip). Return:
`{ coveredFraction, emptyCells, largestEmptyPocket, sampleCount, grid, preWarp,
label, coverRadius, tolerance, fullyCovered }` where `emptyCells` is an array of
`{ col, row, x, y }` centres, and `largestEmptyPocket` is the largest 4-connected
empty component `{ size, cells, center }` or `null`. The metric is sampled and its
label always says "sampled" and whether it is pre-warp or post-warp. “Fully
covered” means `coveredFraction >= 1 - tolerance` for the declared grid/radius/
tolerance; the desk readout must print the grid, radius, tolerance and
pre/post-warp choice. A variant's “light score” is the uncovered fraction;
candidates with a large empty pocket get a deterministic fill move (extend a
branch curl, add a leaf, or add a subbranch into that pocket) in the next season;
the pocket's `center` is the fill target.

### 4.3 Checks before the Möbius mutation

The Möbius map `w = s|p|²/(z − p) − w(foot)` (growth presets put the pole outside
all vine circles, so it is a bijection on the vine) maps circles to circles and
preserves incidence: two curves that cross before the warp cross after it, and
disjoint shapes stay disjoint. Therefore:

- Run `clearanceReport`, `intersects`, branch/leaf/berry collision checks and
  coverage “empty/non-empty” tests on the **un-warped exact geometry** first.
  This is both faster and exact for incidence. Only after those pass, apply the
  warp.
- **The absolute clearance floor is not invariant either.** Möbius maps preserve
  crossings and disjointness (a bijection on the shape), but they stretch model
  distances by `|dw/dz|`. A pair that clears the 8-unit floor before the warp can
  fail it after the warp. Leaves and berries are rebuilt at fixed size after the
  warp too, so their post-warp space is not predicted by pre-warp clearance.
  Therefore: pre-warp checks decide intersections/collisions by geometry; the
  absolute clearance floor and fixed foliage collision still need one final
  post-warp sanity check (outside the hot search loop). `/vine/` currently reports
  clearance on the drawn (post-warp when a warp is selected) design, which is the
  honest floor readout.
- **Area fraction is not invariant.** If `coveredFraction` is meant as the
  **visible post-warp page fraction**, it changes by the conformal area weight
  `|dw/dz|² = (s|p|²/|z−p|²)²`. To remain honest choose one:
  1. report coverage **pre-warp** and say so in the readout (the default), or
  2. compute the post-warp fraction by weighting each pre-warp sample by the
     Jacobian squared and normalising (still deterministic, no post-warp
     sampling).
     The readout always states which one is shown (`preWarp: true/false`).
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

Exact tag formulas: `chaos` is `clamp01((r − 2)/2)` for the chosen logistic
parameter `r` (so the presets `r = 2, 7/2, 4` give `0, 3/4, 1`), kept as a `Qa`
fraction; `catastrophe` is the exact rational depth inside the cusp,
`clamp01(D / (|D| + 4|a|³ + 27b² + 1))` with `D = 4a³ − 27b²`, so branch-regime
cases read 0 and curl-regime cases rise toward 1. A variant's tags come from its
chosen chaos/catastrophe preset (desk controls or gallery defaults); no floating
trig and no random numbers.

Expose `orderVariants(gallery, mode)` with two modes:

- `mode: "variable"` groups/orders by the variable name (`stem`, `branch`, `leaf`,
  `berry`, `subbranch`, `warp`, `season`) in that fixed primary-axis order, then
  by iteration ascending;
- `mode: "intensity"` orders by `chaos` ascending then `catastrophe` ascending
  (with a declared rational key; ties by iteration ascending), so calm harmonic
  curves sit together and chaotic/catastrophic variants sit together. The gallery
  table can show columns for the tags.
  The operator asked that variations be organised “by the variable name or by the
  amount of chaos or catastrophe included in each”; both modes are required.
  The gallery cache must key on `season` and `mode` as well as iteration.

### 4.5 Branch capacity near the foot

Branches nearer the start should have the **ability** to be longer and carry more
turns; this is an upper bound, not a requirement. Define:

```
branchBudget(node, stemArcs) = {
  // node is a stem station index: 1 is the first station above the foot,
  // stemArcs is the number of stem arcs; use exact integer arithmetic (floor)
  maxCurlCount = clamp(floor((maxCurl * (stemArcs - node + 1)) / stemArcs), minCurl, maxCurl),
  maxArcRadius = clamp(floor((maxArc  * (stemArcs - node + 1)) / stemArcs), minArc, maxArc),
  maxSubBranches = node <= ceil(stemArcs / 2) ? 2 : 1
}
```

`clamp(x, lo, hi) = min(hi, max(lo, x))`; when `lo > hi` treat the upper bound as
`lo`. Lower branches have the **ability** to be longer and turn more; this is an
upper bound, not a requirement. The deterministic proposal picks a curl count and
arc radius within `[min, budget]` from Halton coordinates; lower branches may also
be proposed shorter than the base value, and the repair pass only enforces the
upper bound. State the formula on the page so the reader sees why lower branches
can reach further.

### 4.6 Pseudocode for the next generator

```
variantFor(iteration, season = 3, axes):
  point = cycle small Halton bases + rational 15° shift   # 24 steps, no RNG, no irrational
  stem = STEM_PRESETS[pick(point)]
  crown = { radius, arcs }
  for each branch slot i:
    node = pick from BRANCH_TABLES[i].nodes              # clamp <= stem.length
    orientation = pick from BRANCH_TABLES[i].turns
    curl sizes/count from exact offset tables
    budget = branchBudget(node, stem.length)              # ability, not force
    curlCount <= budget.maxCurlCount
  subBranches = offer interior-station subbranch(es)      # parentStation < last station
  leaves = leaf slots tied to curves, bounded by season leafTarget
  berries = volute stations, bounded by season berryTarget and berryBack 0/1
  warp = warp preset (applied last)

clearVariantFor(iteration, season):
  candidate = variantFor(...)
  check pre-warp stroke geometry with standalone collision module
  check/place foliage to season targets and clearance floor
  if coverage < season coverageTarget: propose light-seeking fill moves
  if any check fails: drop risky proposal or try the table's fallback / reject candidate
  apply Möbius warp last
  post-warp sanity check: absolute clearance floor and fixed foliage
  return candidate + VariantTags + measured coverage/clearance

gallery:
  for iterations 0..N:
     v = clearVariantFor(...) or reject with reason
     features = { harmony, variety } from variantFeatures
     cell = mapElitesCell(features, 4×3 grid)             # edges H [0.74,0.79,0.90], V [0.61,0.74]
     keep clearest/richest representative per cell
  orderVariants(gallery, mode)  # "variable" or "intensity"
```

The current implementation is the no-season/no-warp version of this pseudocode:
`variantFor(iteration)` and `clearVariantFor(iteration)` preserve the existing
call signatures; the default gallery is 18 candidates plus the original, 10 clear
regular entries and 9 extra clear candidates on the
4×3 grid, and each entry is checked with the default sampled clearance.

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
  iteration reproduces the same variant and SVG. The decision phase shift is
  rational: a 24-step (15° each) circle stepped by 7, with no golden-ratio
  constant anywhere; a test reads `vine-variety.ts` and fails if the golden ratio
  returns.
- Gallery display: `/vine/` renders the numbered regular MAP-Elites variants
  first, then the extra clear candidate iterations that did not enter the gallery,
  in three-across grids below the teaching diagrams after a horizontal rule; each
  caption uses two small lines.
- Subbranches attach only to branches/earlier subbranches at an interior station
  (`1 <= parentStation <= parent.curlCount`, never the volute end); all subbranches
  come off a branch, never the stem/crown directly.
- Seasons: counts increase monotonically with season; season 1 is sparse; every
  season's entries clear the clearance floor; coverage readout is labelled sampled
  and says pre-warp or post-warp.
- Branch budget: `maxCurlCount` and `maxArcRadius` are non-increasing with `node`;
  proposals never exceed the bound; they do not have to reach it.
- Current copy checks: `node --test tests/js/vine.test.ts` (18 tests),
  `node --test tests/js/chaos.test.ts tests/js/catastrophe.test.ts
  tests/js/collision.test.ts tests/js/mobius.test.ts` (18 tests; each guards that
  its module has no vine imports), `node app/scripts/check-vine.mjs`,
  `node app/scripts/check-pages.mjs /vine/`. The gallery checks require at least
  10 clear entries, at least 8 distinct spine choices, a 5-arc spine, and the
  lower-left/lower-right/top-left branches leaving their original poses. The next
  pass updates `vine.test.ts` + `check-vine.mjs` for seasons/coverage/order modes
  when those UI controls are built.

## 6 · Decisions and recommendations

1. **Counts (recommended):** main branch count stays 5. In the default full
   season, leaves/berries follow the existing `6 + subbranches` rule; sparse
   seasons bound their counts by the season plan and amend that invariant only
   for those seasons. To be confirmed before seasons are built.
2. **Field coverage (settled defaults):** grid `24×24` cells, `coverRadius = 12`
   model units, `tolerance = 0`, frame = the un-warped model box expanded by
   `coverRadius`, and the default readout is pre-warp (`preWarp: true`). A
   post-warp display must say so and weight by the Jacobian squared.
3. **Seasons (recommended):** a desk control cycles `season` 1→2→3; Previous/Next
   cycles within the selected season; the gallery cache keys on season. Default
   season 3 keeps existing desks and tests unchanged until the control is used.
4. **Ordering default (recommended):** variable-name grouping first, with
   chaos/catastrophe intensity as the second mode; both views required, ties by
   iteration ascending.
5. **Standalone module names (built):** the split `chaos.ts` + `catastrophe.ts`
   is kept; `vine-dynamics.ts` remains a compatibility re-export. `mobius.ts` and
   `collision.ts` are independent and have no vine imports.
6. **Branch capacity (recommended):** use the exact integer `branchBudget` above;
   lower branches may be proposed shorter or longer within their bounds, and the
   budget is only an upper bound.

## 7 · Limits for now

Black lines, 2 pt stroke, white ground; rectangles only (tall, wide, square);
bottom or side entrance; circles/arcs only. No fill, no flower, no ellipses or
higher-degree curves. Leaves and berries are optional outline shapes with fixed
sizes. The growth warp presets stay on the upward axis (`0+5000i`, `0+3000i`,
`0+2000i`) and clear the floor. The standalone modules and generic `fieldCoverage`
are built; the seasons/ordering/branch-budget/desk-readout integration is the next
pass.
