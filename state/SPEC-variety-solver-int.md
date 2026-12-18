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

1. Resample the target path by arc length to `samples` points (default 65).
2. Normalise target and candidate model samples to their own bounding boxes
   `[0,1]²`.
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
`catastrophe-cliff` with `u₁ = u₂ = 0.65`, residual `0.0996` and
`maxDropSlope = 105.8` (the target path itself has a near-vertical drop at
x ≈ 4; the smooth cusp potential scored residual `0.1416`, `maxDropSlope = 3.1`).

On the aligned-crest script (`forward 5 N; arc right to 0° radius 10; turn right
to 270°; arc left to 0° on x-axis`) the widened alignment grid selects the same
`catastrophe-cliff` family at `u₁ = 0.2, u₂ = 0.38` (crest 38% across, not 65%),
residual `0.0844` and `maxDropSlope = 78.9`, beating the earlier `bimodal-map`
fallback (`0.1390`). The grey fit's crest and vertical-tangent fall now line up
with this curve's differently aligned crest and corner.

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
- the aligned-crest script also selects `catastrophe-cliff`, at `u1 = 0.2,
  u2 = 0.38`, residual < 0.1 and `maxDropSlope > 20` (not the old `bimodal-map`
  fallback);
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
