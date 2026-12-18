# SPEC — the variety curve solver

**Built 2026-12-17.** `app/src/lib/variety-solver.ts` fits a whole target path
with one **actual catastrophe or chaos formula** and derives the two companion
curves from that same fitted formula using separate left and right width
variables. It is not a polynomial/Bézier curve fit and does not replace the
high-level turtle curve.

"The reason we are doing this is so we can define one high level curve over the
whole path (catastrophic for example) and then calculate the companion curves on
either side... it is not just turtle graphics." (operator, 2026-12-17)

## 1 · What a variety curve means here

The settled term is **variety curve**: a curve whose shape comes from an actual
catastrophe or chaotic change — a catastrophe potential or manifold, a
bifurcation/catastrophe map, a logistic/bimodal/torus map, a Shilnikov/torus
loop — not from substituting a generic high-degree polynomial or Bézier fit for
the shape. The fitted formula is not a smooth approximation chosen for closeness;
it is one of the named variety formulas with its parameters chosen to roughly
match the whole path. The residual is reported, not hidden. If the fit is wildly
off it is still an actual variety formula and remains the source for the side
curves.

## 2 · Candidate families (deterministic grids)

| family id           | kind                      | formula                                                                                                                                           |
| ------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catastrophe-cliff` | catastrophe cliff         | `x = u`; rise `z = H(3s² − 2s³)` (`s = u/u₁`) on `[0,u₁]`; crest `z = H` on `[u₁,u₂]`; fall `x = u₂ + (1−u₂)t²`, `z = T + (H−T)(1−t)²`, `t∈[0,1]` |
| `convex-cliff`      | convex-rule cliff         | integer form `Q(r) = 12 − 7r + 7r²` (×12 of weight `w = 17/24`): wall `x = 0, z = W H s`; rise `x = 60u₁τ²/Q(τ)`, `z = H[12W + (17−24W)τ + (12W−5)τ²]/Q(τ)`; crest `z = H` on `[u₁,u₂]`; fall `x = 5[12u₂ − 7u₂t + (12−5u₂)t²]/Q(t)`, `z = 12H(1−t)²/Q(t)`; `W ∈ {0,1/6,1/4,1/3,3/8,1/2}`, `u₁,u₂ ∈ {0.2…0.75}` with `u₂ ≥ u₁`; one continuous three-piece curve (corner at a single-point crest) |
| `cusp-potential`    | catastrophe A3            | `V(u) = u⁴/4 + a u²/2 + b u`, `a,b ∈ {−4,−2,−1,0,1,2,4}`                                                                                          |
| `cusp-manifold`     | catastrophe cusp manifold | `a = −1 + 2s`, `z = z₁ s`, `b = z³ − a z`, Möbius `s = k u/(1+(k−1)u)`, `k ∈ {¼,½,1,2,4,8}`, `z₁ ∈ {1.2,2,3}`                                     |
| `fold-potential`    | catastrophe A2            | `V(u) = u³/3 + a u`, `a ∈ {−3,−2,−1,−½,0,½,1,2,3}`                                                                                                |
| `bimodal-map`       | chaos                     | `f_r(x) = r x(1−x)((x−c)²+¼)/(1+x²/5)`, `r ∈ {2…9}`, `c ∈ {¼,½,¾}`                                                                                |
| `torus-map`         | chaos                     | `v(u) = u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u))`, `K ∈ {−4…4}` in half steps                                                                         |
| `logistic-graph`    | chaos                     | `f_r(x) = r x(1−x)`, `r ∈ {2.8,3,3.2,3.5,3.8,4}`                                                                                                  |

The `catastrophe-cliff` family is the sharp-drop variety formula: its rise is a
smoothstep up to crest height `H`, its crest waits until `u₂`, and its fall is a
rational quadratic with a **vertical tangent at the crest**, so it drops almost
straight down at `u₂` and then eases out to trough height `T` at the right edge
(the cusp equilibrium jump shape). Its candidate grid takes `u₁,u₂ ∈
{0.1,0.15,0.2,0.25,0.3,0.35,0.38,0.4,0.45,0.5,0.55,0.6,0.625,0.64,0.65,0.68,0.7,0.75,0.8}`
with `u₂ ≥ u₁`, `H = 1, T = 0`. The grid deliberately spans early, middle and late
crest alignments, so the same cliff principle recognizes a crest shifted left
or right along the fitted width.

No random numbers, no trigonometric fitting, no gradient approximation. A
family can be added later (for example Shilnikov spiral-loop) by adding its
formula, parameter candidate grid and side-perturbation direction; the fit
interface stays the same.

## 3 · Fit algorithm

1. Take the bounding box of the raw target path, normalise it to `[0,1]²`, then
   resample by arc length to `samples` points (default 65). Normalising first is
   deliberate: raw-unit arc length depends on the target's width/height aspect
   while a formula's unit box is square, so resampling before normalising warped
   point correspondence.
2. For each candidate, take its dense sample, normalise using its own bounding
   box, then resample by unit-box arc length to `samples` points.
3. Compare pointwise RMS in the unit box; allow either model direction
   (`forward` or `reversed`) and keep the smallest RMS. The rest of the fit uses
   the same affine bbox mapping from model to target coordinates, so the grey
   formula is drawn in the target's own coordinates.
4. Measure `maxDropSlope` for the winning family: resample its 480-point sample
   by arc length to 65 points, normalise to the unit box, and take the largest
   `|dy/dx|` between consecutive points. This makes the sharp drop checkable
   rather than a matter of opinion.
5. Return `VarietyFit`: family id/name/kind, general formula, formula with fitted
   parameters, params, `residual`, `maxDropSlope`, `reversed`, widths, side
   params and side formula strings, grey points, left/right side points and
   warnings.

Exact-fit checks: a target sampled from `V(u)=u⁴/4−u²/2` recovers
`cusp-potential` with `a=−1, b=0`, residual < 1e-3 and smooth `maxDropSlope < 10`;
a target sampled from `3.5x(1−x)` recovers `logistic-graph` with residual < 1e-3.

On the worked turtle example the cliff family wins naturally on RMS:
`catastrophe-cliff` with `u₁ = u₂ = 0.65`, residual `0.0736` under the normalised
metric (`0.0996` before the metric fix) and `maxDropSlope = 105.8` (the target
path itself has a near-vertical drop at x ≈ 4).

On the aligned-crest script (`forward 5 N; arc right to 0° radius 10; turn right
to 270°; arc left to 0° on x-axis`) with `convex-cliff` held out (card 0022), the
widened alignment grid selects `catastrophe-cliff` at `u₁ = 0.15, u₂ = 0.4`,
residual `0.0434` and `maxDropSlope = 74.1`. With the convexity rule enabled
(card 0023, same turtle curve), `convex-cliff` selects `wall = 1/3`,
`u₁ = u₂ = 0.4`, residual `0.000342` and `maxDropSlope = 520.5`: with the
integer denominator `Q(r) = 12 − 7r + 7r²` the fitted formula prints as
`x = 24τ²/Q(τ), z = (4 + 9τ − τ²)/Q(τ)` on the rise and
`x = (24 − 14t + 50t²)/Q(t), z = 12(1 − t)²/Q(t)` on the fall, with wall
`x = 0, z = s/3`. The curve is continuous across the wall/rise/fall parameter
ranges, with a corner at the single crest point `x = 2`; variants `0023b`,
`0023c`, `0023d` vary the wall and rise radius and fit `convex-cliff` at
residuals `0.0092`, `0.0123`, `0.0145`.

## 4 · Companion curves and widths

`leftWidth` and `rightWidth` are independent non-negative model-unit widths
(default `0.5` each). For each side:

1. Build the unit perturbation direction from the family's own `perturb`
   function (`sign = +1` for left, `−1` for right): cliff changes `u₁,u₂,peak,trough`,
   cusp potential changes `a` and `b`, cusp manifold changes `k` and `z₁`, fold
   potential changes `a`, bimodal changes `r` and `c`, torus map changes `K`,
   logistic graph changes `r`.
2. Interpolate parameters from the main fit toward that perturbed point and
   bisect the scalar until the average nearest distance of the mapped side curve
   from the grey formula curve equals the requested width in model units. This
   keeps the requested width as a real width, while the shape difference and
   varying separation along the curve come from the formula's parameter
   sensitivity — character inherited from the formula, not an exact parallel
   offset.
3. The same fitted formula string and bbox mapping are used for the main grey
   path and both sides; only parameters change. Side curves are sampled points,
   converted to line ops for the SVG/intersection check.

Intersections of left/right sides with the main turtle path and with each other
are counted in the companion readout; crossings are not problems and draw no
problem markers. Collisions are allowed; they are never hidden.

## 5 · Integration

- `app/src/lib/turtle-path.ts` calls `solveVarietyCurve(turtleSamplePoints(curve),
  { leftWidth, rightWidth })` for every valid build; `TurtleBuildResult` carries
  `varietyFit` and formula-derived `companions` (`law: "variety-formula"`), and
  the payload carries `maxDropSlope` and both side formula strings.
- `app/src/lib/turtle-svg.ts` draws the grey fitted formula path
  (`data-role="turtle-variety-fit"`, `turtle-variety-fit-path`) behind the main
  curve and companion sides; the subtitle names family and residual.
- `/variety-turtle/` has a `#turtle-fit-explanation` section directly **below**
  `#turtle-figure`: it prints the fitted formula with parameters, family name,
  fitted parameters, residual, steepest drop slope, a plain-English explanation
  of what the formula does and why the fit is rough, and both side formulas with
  their parameters. The side panel keeps separate `left side width` and
  `right side width` inputs and the compact fit readout.
- Saved JSON/API records carry widths, params, formulas, `maxDropSlope` and fit
  summary (`/api/turtle-curves/`).
- The grey fitted formula is drawn as a cubic Catmull-Rom interpolation through
  its sampled points (the page's existing cubic interpolation style), behind the
  main curve.

## 6 · Guards

`tests/js/turtle.test.ts` checks:

- exact cusp potential and logistic graph targets find those families with tiny
  residual (and the smooth cusp has `maxDropSlope < 10`);
- the worked turtle example selects `catastrophe-cliff`, has residual < 0.15 and
  `maxDropSlope > 20`, and its explanation text mentions rough fit and sharp drop;
- card 0022 with `convex-cliff` held out selects `catastrophe-cliff` with
  residual < 0.06; card 0023 on the same script selects `convex-cliff` at
  `wall = 1/3`, `u1 = u2 = 0.4`, residual < 0.001 (closer than 0022), formula
  carries `w = 17/24`, explanation mentions the convexity rule, and drop slope
  > 100;
- the example carries sides with `law: "variety-formula"`, left/right params
  both differ from the main params, side formula strings differ, and grey points
  exist;
- changing `leftWidth` and `rightWidth` changes their side points, left and
  right differ, and both sides keep the same fitted formula string;
- SVG has `turtle-variety-fit` and `turtle-variety-fit-path`; JSON record has
  `companions.leftWidth/rightWidth/familyId/residual/maxDropSlope` and
  `varietyFit`;
- `/variety-turtle/` browser check verifies the explanation sits below the
  illustration, prints the cliff formula/parameters/residual/explanation and both
  side formulas, changes the left width input, sees the side path, readout and
  side formula update, and verifies save/load retains both widths, the family
  and its sharp-drop slope.
