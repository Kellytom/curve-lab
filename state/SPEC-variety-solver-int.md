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

| family id        | kind                      | formula                                                                                                       |
| ---------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `cusp-potential` | catastrophe A3            | `V(u) = u⁴/4 + a u²/2 + b u`, `a,b ∈ {−4,−2,−1,0,1,2,4}`                                                      |
| `cusp-manifold`  | catastrophe cusp manifold | `a = −1 + 2s`, `z = z₁ s`, `b = z³ − a z`, Möbius `s = k u/(1+(k−1)u)`, `k ∈ {¼,½,1,2,4,8}`, `z₁ ∈ {1.2,2,3}` |
| `fold-potential` | catastrophe A2            | `V(u) = u³/3 + a u`, `a ∈ {−3,−2,−1,−½,0,½,1,2,3}`                                                            |
| `bimodal-map`    | chaos                     | `f_r(x) = r x(1−x)((x−c)²+¼)/(1+x²/5)`, `r ∈ {2…9}`, `c ∈ {¼,½,¾}`                                            |
| `torus-map`      | chaos                     | `v(u) = u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u))`, `K ∈ {−4…4}` in half steps                                     |
| `logistic-graph` | chaos                     | `f_r(x) = r x(1−x)`, `r ∈ {2.8,3,3.2,3.5,3.8,4}`                                                              |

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
4. Return `VarietyFit`: family id/name/kind, general formula, formula with fitted
   parameters, params, `residual`, `reversed`, widths, side params, grey points,
   left/right side points and warnings.

Exact-fit checks: a target sampled from `V(u)=u⁴/4−u²/2` recovers
`cusp-potential` with `a=−1, b=0` and residual under 1e-3; a target sampled from
`3.5x(1−x)` recovers `logistic-graph` with residual under 1e-3.

## 4 · Companion curves and widths

`leftWidth` and `rightWidth` are independent non-negative model-unit widths
(default `0.5` each). For each side:

1. Build the unit perturbation direction from the family's own `perturb`
   function (`sign = +1` for left, `−1` for right): e.g., cusp potential changes
   `a` and `b`, cusp manifold changes `k` and `z₁`, fold potential changes `a`,
   bimodal changes `r` and `c`, torus map changes `K`, logistic graph changes
   `r`.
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
are counted as problems and listed behind the Show problems button. Collisions
are allowed; they are never hidden.

## 5 · Integration

- `app/src/lib/turtle-path.ts` calls `solveVarietyCurve(turtleSamplePoints(curve),
  { leftWidth, rightWidth })` for every valid build; `TurtleBuildResult` carries
  `varietyFit` and formula-derived `companions` (`law: "variety-formula"`).
- `app/src/lib/turtle-svg.ts` draws the grey fitted formula path
  (`data-role="turtle-variety-fit"`, `turtle-variety-fit-path`) behind the main
  curve and companion sides; the subtitle names family and residual.
- `/variety-turtle/` shows `left side width` and `right side width` inputs, the
  fitted formula text and residual, and includes left/right params and fit
  summary in the JSON/API record (`/api/turtle-curves/`).
- The grey fitted formula is drawn as a cubic Catmull-Rom interpolation through
  its sampled points (the page's existing cubic interpolation style), behind the
  main curve.

## 6 · Guards

`tests/js/turtle.test.ts` checks:

- exact cusp potential and logistic graph targets find those families with tiny
  residual;
- the turtle example carries a non-null `varietyFit` with residual < 0.5, sides
  with `law: "variety-formula"`, left/right params both differ from the main
  params, and grey points exist;
- changing `leftWidth` and `rightWidth` changes their side points, left and
  right differ, and both sides keep the same fitted formula string;
- SVG has `turtle-variety-fit` and `turtle-variety-fit-path`; JSON record has
  `companions.leftWidth/rightWidth/familyId/residual` and `varietyFit`;
- `/variety-turtle/` browser check changes the left width input, sees the
  companion curve path redraw and the fit readout update, and verifies save/load
  retains both widths and the fitted family.
