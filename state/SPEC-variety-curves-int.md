# SPEC — the variety-curves desk and its saved vine page

**Status, 2026-12-17 — route split.** `/variety-vine/` preserves the vine desk
(`app/src/pages/variety-vine.astro`, same arm weave, controls, study vines above
the line and standard images below). `/variety-curves/` is now the main-curve
page: nine clean method curves drawn with a **2 pt main curve and two 1 pt
formula-varied outlier sides**, intersection-checked, with the standard plain
curves below the line. See §9.3 for both routes and the outlier rules; the
history of the original vine slice remains below.

**Status, 2026-12-16 — FIRST SLICE BUILT with doorway plateau and arc weave.**
`/variety-curves/` drew a monoline vine (now saved at `/variety-vine/`) made of **exact-rational circular
arcs** weaving around the invisible fitted cubic Bézier guide, with monoline arc
branches and small branch-tip leaves (no berries, flowers or spirals). The profile is exact
rational (four C1 cubic segments) shaped as a doorway/plateau: rise at
`u1 = 1/8`, long top plateau/rounded crest to `u2 = 5/8`, steep fall to
`u3 = 7/8`, gentle recovery to 1 (heights `50 → 320 → 70 → 130`). It is fitted
to cubic Bézier spans within 2% (default 1.5% target; measured 0.86% with 9
guide spans on diagonal 665 units). The guide is not drawn. The visible main
vine is **36 circle arcs** at rational stations spaced evenly by arc length
(chord ratio 1.16, chords 25–29 units) with bowed alternating middle points;
angles are roughly doubled to a target cycle of **60/90/120/150°** (declared
minimum 60°, measured 60–165° due guide curvature). Each arc carries an exact
rational centre, radius-squared and endpoints, computed with the vine desk's
exact rational vector helpers (`vine.ts`); SVG radius is the double square
root. **Branches:** five monoline exact-rational arc branches leave rational
profile stations forward by 30–60° from the stem tangent (nearest rational unit
direction from the coprime-pair circle table), snake as serpentine S curves with
alternating ±36.87° `TURN.a` arcs, and stay inside a rectangular frame default
`x [-30, 630]`, `z [0, 390]` (adjustable live by four frame-limit sliders). When
an arc would cross a frame edge the branch takes a boundary turn arc that stays
inside. Each branch root is anchored to the nearest actual main-arc station (not
the off-vine guide), and a small exact-rational leaf (half length 9, half width
3, radius 15) decorates each branch tip. On the default this gives 17 branch
arcs, total 53 arcs; maximum bow 1.69% of the diagonal; the dashed frame is
drawn. Below the desk, the nine clean monoline variety studies sit above the
horizontal rule, each drawn as a vine following that method's hidden base curve;
below the rule are the educational annotated SVG (all centres and angles) and the
nine standard clean method drawings copied as they were. The nine methods are: the
four-phase elevation profile; logistic bifurcation tree and single-orbit sweep
(their hidden guides rotated -90° so the vines grow upward); cusp pitchfork
slice; fold A2; projected cusp catastrophe surface A3; bimodal crisis map;
rational circle map; and the Shilnikov rational spiral-loop. The
illustrative U/V/W/M/N shape family was removed as rejected on 2026-12-17
(operator: no parabola or lines unless built from a variety curve). The
clean figures omit pastel arcs, centres, angles and frames; sampled methods say
so on the figure. Controls: rise slope
(600/900/1200/1500), crest weight (1/2, 1, 4, 8), fall slope
(-400/-800/-1200/-1600), recovery slope (200/400/600/800), defaulting to
1200/8/-1200/400; every dropdown redraws the arc vine (verified by
`app/scripts/check-variety-curves.mjs`). A second **dark blue smooth cubic
Bézier chain** is fitted over the arcs: shared arc stations are the knots, each
knot takes the normalised sum of incoming and outgoing arc tangents (G1
smoothness), and each arc interval solves a 2×2 linear least-squares system for
the two handle lengths. On the default this gives 53 smooth cubic spans (36 main + 17 branch) with maximum arc-fit error 0.28% of the diagonal; the pastel arcs stay visible underneath. Files:
`app/src/lib/variety-curves.ts`, `app/src/lib/variety-arcs.ts`,
`app/src/lib/variety-bezier-chain.ts`, `app/src/lib/variety-studies.ts`,
`app/src/lib/variety-curves-svg.ts`,
`app/src/scripts/variety-curves-desk.ts`, `app/src/pages/variety-curves.astro`,
`tests/js/variety-curves.test.ts`, `app/scripts/check-variety-curves.mjs`. The
figure is a pastel study: every circle arc (main and branches) has its own
pastel colour, a centre dot, a faint spoke to the arc midpoint, and its angle in
degrees beside it; the SVG `<title>` gives centre coordinates and angle. Operator notes collected; several formulas
in the supplied notes were lost in formatting and are marked **CONFIRM** below.
Open decisions stay in §10.

The operator's words for this branch:

> “An example of the kind of curve i am considering is a vine that is traveling
> along the top of something, then drops down to the bottom and continues, eg a
> picture frame or doorway.” (2026-12-16)
>
> “I want to incorporate the rounded slope before the drop off or the rise, as
> well as the actual slope of the fall and recovery as rational numbers.”
> (2026-12-16)
>
> “whatever industry best practice would be to generate bifurcation or chaotic
> or catastrophic code is the way to go...” (2026-12-16)
>
> “I want to standardize the catastrophe surfaces (folds, cusps, swallowtails)
> so that there is only one 3d viewpoint considered and one path if possible;
> anything to make the rational points easier to capture and translate to 2d.”
> (2026-12-16)
>
> “i dont want to use it unless i understand it... i understand pythagorean triples
> and circles...” and “remove it and comment that we prefer the new methods...”
> (2026-12-16)

## 1 · Purpose

A desk for curves whose shape and variety come from stated equations and
algorithms: rational elevation profiles, catastrophe surfaces, bifurcation maps
and non-forking routes to chaos. The headline example is a vine (or trim) that
travels along the top of a frame or doorway, rounds over a crest, drops down the
side and recovers into the bottom.

Variety comes from deterministic equations, rational constructions and exact
tables — never from a random-number generator or opaque bit mixing. Every choice
should be explainable as a rational parameter, a rational point/direction on a
circle, a Pythagorean triple, or a named formula.

The profile `z(u)` is designed **exactly in rational arithmetic first**; any
projection to 2D and any cubic Bézier fit is a later, labelled approximation.

## 2 · Inherited invariants

Carried from `state/SPEC-vine-int.md` unless the operator says otherwise:

- **Page box:** half-inch viewport-fraction margin from
  `app/public/vendor/app-shell.css`; the page never declares its own margin.
- **Exact first:** algebraic geometry uses exact rational fractions
  (`exact-rational.ts`, `Qa` with BigInt). No trig or square roots enter a
  station, centre or profile coefficient. Sampled doubles (orbits, Lyapunov
  exponents, attractor windows, fitted 2D chains) are labelled **sampled**.
- **No irrational constants, no RNG:** no golden ratio, no `Math.random`, no
  SplitMix64/PCG/xoshiro. Prefer rational circle points from Pythagorean triples,
  rational phase steps and Halton's base digits; tests guard this.
- **Positive y up:** SVG's y-down flip happens once at output.
- **Figures:** figure number/title inside the figure, labelled axes/units,
  legend for marks, key coordinate values; sampled drawings say so; readable at
  full width; roots/stations keep their exact rational labels.
- **Formula first, plain English:** say what the rule does in words first, then
  give the formula; define every symbol and unit.
- **Page carries no rules:** logic in `app/src/lib/`, tests in `tests/js/`,
  TypeScript for new code; spec twins generated by `scripts/spec_page.py`.
- **Clean/problems pair:** this file plus
  `state/PROBLEMS-variety-curves-int.md`.

## 3 · Building blocks already in the codebase

| module                                           | role                                                                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/src/lib/exact-rational.ts`                  | exact `Qa` fractions, arithmetic, decimal/label helpers                                                                                                |
| `app/src/lib/gaussian.ts`                        | exact Gaussian rationals (`x + yi`)                                                                                                                    |
| `app/src/lib/chaos.ts`                           | saddle-node bifurcation, logistic fixed points and multipliers, exact orbit separation, sampled Lyapunov exponent, rational map families               |
| `app/src/lib/catastrophe.ts`                     | pre-solved cusp manifold, cusp discriminant/regime, potential SVG                                                                                      |
| `app/src/lib/mobius.ts`                          | exact Gaussian-rational Möbius maps of circles/arcs/disks                                                                                              |
| `app/src/lib/collision.ts`                       | clearance and field coverage (generic shapes)                                                                                                          |
| `app/src/lib/exact-sampling.ts`                  | rational circle directions from coprime `(p,q)` triples sorted by exact angle; nearest-even rational directions; distinct-prime Halton; van der Corput |
| `app/src/lib/vine-gallery.ts`, `vine-variety.ts` | reference pattern for deterministic choice tables, repair and MAP-Elites selection                                                                     |

## 4 · Elevation profile `z(u)`: four-phase rational anatomy

**Built first slice (2026-12-16).** Doorway/plateau defaults: width `600`,
`u1 = 1/8`, `u2 = 5/8`, `u3 = 7/8`, `z0 = 50`, plateau `peak = 320`,
`trough = 70`, `final = 130`, `m_rise = 1200`, `w_crest = 8`, `m_fall = −1200`,
`m_rec = 400`. Slopes are `dz/du` in model-height units per unit `u`; presets are
rise 600/900/1200/1500, fall −400/−800/−1200/−1600, recovery 200/400/600/800,
crest weight 1/2, 1, 4, 8. Segment slopes are `(m_rise, 0)` on rise (steep
climb easing flat into the top), `(0, m_fall)` on crest (flat plateau then
rounded lip into the drop), `(m_fall, 0)` on fall (steep plunge easing flat
into the bottom) and `(0, m_rec)` on recovery, giving exact C1 continuity.
With weight 8 the lip stays close to the plateau; lower weights make a broad
sweeping dome before the drop. The fitter uses `fitInterval` from `bezier.ts`
with 1.5% of the sampled profile bounding-box diagonal; the default uses 9 guide
spans and measures 0.86% error. All preset combinations are tested to fit within
2%. Branches are monoline branches built with the vine desk's exact rational
arc primitive (`arcTurn`, `TURN`) from rational profile stations along
forward 30–60° from the stem tangent with independent headings and a
serpentine alternating ±36.87° S turn; `variety-arcs.ts` treats the fitted cubic chain as an
invisible guide and draws the 36-arc exact-rational circular weave (stations
spaced evenly by arc length, chords 25–29 units; angles 60–165° measured, min
60° default, max bow 1.69% of diagonal) plus 17 serpentine branch arcs on the
default frame (forward 30–60° divergence, alternating ±36.87° S turns, boundary
turning at the frame edge). No foliage or spirals are drawn.

A rational cubic Hermite/Bézier profile over `u` lets us prescribe exact endpoint
heights, exact rational tangent slopes `dz/du`, and exact shoulder rounding via
weights, with zero error in the profile before any 2D projection.

Divide `[0, 1]` at `0 < u1 < u2 < u3 < 1` into four `C1`-continuous segments:

| phase                | interval   | geometric role                         | rational control               |
| -------------------- | ---------- | -------------------------------------- | ------------------------------ |
| 1 · Initial rise     | `[0, u1]`  | climbs from `z0` to peak height `H`    | rise slope `m_rise = p1/q1`    |
| 2 · Rounded crest    | `[u1, u2]` | rounds over the top lip before tipping | shoulder weight `w_crest > 0`  |
| 3 · Catastrophe fall | `[u2, u3]` | plunges to the trough `z_trough`       | fall slope `m_fall = −p2/q2`   |
| 4 · Recovery         | `[u3, 1]`  | rebounds to final height `z1`          | recovery slope `m_rec = p3/q3` |

### 4.1 Exact rational cubic segment

On a sub-interval `[ua, ub]` with length `Δu = ub − ua`, write the local
parameter `s = (u − ua)/Δu`. A rational cubic Bézier with positive weights
`(1, w1, w2, 1)` is

```text
z(s) = [ za(1−s)³ + 3 w1 c1 s(1−s)² + 3 w2 c2 s²(1−s) + zb s³ ]
       / [ (1−s)³ + 3 w1 s(1−s)² + 3 w2 s²(1−s) + s³ ]
```

To lock the endpoint slopes `dz/du` at `ua` and `ub` to exact rationals `ma` and
`mb`, set the interior control heights to

```text
c1 = za + ma Δu / (3 w1)        c2 = zb − mb Δu / (3 w2)
```

Every coefficient is exact rational when `za, zb, ma, mb, Δu, w1, w2` are
rational. The endpoint derivatives are `ma` and `mb` regardless of positive
`w1, w2`.

### 4.2 Rounded crest weights

On `[u1, u2]`, set `ma = m_rise` and `mb = m_fall`:

- `w1 = w2 = 1/2`: broad, sweeping, gentle dome;
- `w1 = w2 = 1`: standard smooth polynomial cubic arch;
- `w1 = w2 = 4` or `8`: tight pull toward the tangent intersection, a crisp
  rounded lip just before the drop.

### 4.3 Fall and recovery; no unwanted wiggles

On `[u2, u3]`, set `ma = m_fall = −p2/q2` and either `mb = 0` (flat trough) or
`mb = m_rec` (direct rebound). On `[u3, 1]`, set `ma = m_rec` and the final
slope as required. Whenever a steep slope `m` is specified on a narrow interval
`Δu`, enforce the implied monotonicity guard (for the chosen weights; **CONFIRM**
the exact inequality on the final weights):

```text
|m_fall| · Δu ≤ 3 |z3 − z2|        (or raise w1, w2 > 1)
```

The condition must be checked by a test on every preset before it is offered as
a safe preset; the profile stays monotone without overshooting the trough.

### 4.4 Arc-chain weave rules (built 2026-12-16; operator 2026-12-16)

The visible vine should read as a vine weaving around the doorway guide, not a
trim line lying on it. The target is **20–30 chained circular arcs along the
main stem**, alternating sides of the invisible guide so the vine crosses the
guide roughly **20–30 times** (about 10–15 lobes per side); branches carry 2–3
arcs each.

- **Minimum arc angle is a parameter, not a fixed constant.** Each arc's turn
  angle `θᵢ` may vary along the chain, but must be at least a chosen minimum
  `θ_min`; after the operator's doubling pass the default minimum is **60°**
  (target cycle 60/90/120/150°). Values above the minimum vary deterministically
  along the chain through rational phases.
- **Exactness:** 30° has irrational sine/cosine on a unit circle. Keep the
  geometry exact-rational by expressing each turn through a rational circle
  direction/Pythagorean turn (or a rational circumcircle from exact rational
  points), and treat "30°" as the nominal label for the chosen rational
  approximation; any angle printed from `Math.atan2` is labelled approximate.
  Reuse `vine.ts`'s exact rational arc primitives (`arcTurn`, `TURN`,
  `rationalDirections`, exact centres/radii) rather than a new floating-only
  arc builder.
- **Offset / crossing:** adjacent arcs alternate side of the guide with a
  lateral bow of roughly 2–4% of the guide diagonal (about 8–15 model units on
  the default 654-unit diagonal), so the curve visibly meanders and crosses the
  guide at the joins instead of staying on it (implemented max bow 1.69% of the
  diagonal, 36 main arcs).
- **Default schedule:** one minimum-angle parameter (default 60°), a maximum or
  range, and a deterministic side/angle sequence; no RNG or irrational
  constants. Implemented in `app/src/lib/variety-arcs.ts`: 36 main arcs at
  rational stations spaced evenly by approximate arc length (rounded to `k/1200`
  and evaluated on the exact rational profile), bow side alternating `(−1)^j`,
  target angles cycling regularly through the rational phases 0, 1/4, 1/2, 3/4
  between 60° and 180° (targets 60/90/120/150°), with a rational bow scale
  increased by 6/5 where the measured angle would fall below 60°; measured
  angles 60–165° on the doorway defaults, chords 25–29 units (ratio 1.16).
  Exact circumcircles use Qa centres and radius-squared; tests check exact
  incidence at both endpoints and exact shared stations. Branches use the vine
  desk's `arcTurn`/`TURN` primitive directly: rational stations, initial heading
  nearest 30–60° forward from the stem tangent, alternating ±36.87° serpentine
  arcs with radii 54, 50, 46, 42, 38, 34, and a boundary turn from TURN.a/c/k
  with radii 26, 20, 14, 9 when the next arc would leave the frame; measured
  default 17 branch arcs. Tests guard forward 30–60° divergence, alternating
  first S turns, every branch sample inside the frame, and frame-slider redraw.

### 4.5 Single-equation rational blend (alternative)

Instead of four pieces, a smooth analytic blend with explicit slopes
`m1 = m_rise > 0`, `m2 = m_fall < 0`, `m3 = m_rec > 0`:

```text
z(u) = m1·u
     + (m2 − m1)(u − p_drop) S_{k1}(u, p_drop)
     + (m3 − m2)(u − p_rec) S_{k2}(u, p_rec)
```

where the rational switch is (reconstructed from the notes; **CONFIRM**):

```text
S_k(u, p) = (1−p)^k u^k / [ (1−p)^k u^k + p^k (1−u)^k ]
```

with rational `0 < p_drop < p_rec < 1`, rational integers `k1, k2` (`k1 = 3`
wide smooth crest; `k1 = 12` tight rollover; `k2` sets trough sharpness).
At `u = 0` the slope is `m1`; through the switches the slope moves from `m1` to
`m2` then to `m3`. A rational base height `z0` can be added if the profile does
not start at zero.

## 5 · Catastrophe surfaces: one standard viewpoint, one standard path

The operator wants the catastrophe surfaces standardised so the same rational
points are easy to capture and translate to 2D. The hierarchy runs from `A2`
through `A5`; each adds one control dimension and one critical feature. These
are the standard polynomial normal forms (potential `V`; equilibria solve
`dV/dx = 0`):

| M   | singularity       | potential `V(x)`                        | equilibrium equation             |
| --- | ----------------- | --------------------------------------- | -------------------------------- |
| 1   | `A2` single cliff | `x³/3 + a x`                            | `x² + a = 0`                     |
| 2   | `A3` cusp         | `x⁴/4 + a x²/2 + b x`                   | `x³ + a x + b = 0`               |
| 3   | `A4` swallowtail  | `x⁵/5 + a x³/3 + b x²/2 + c x`          | `x⁴ + a x² + b x + c = 0`        |
| 4   | `A5` butterfly    | `x⁶/6 + a x⁴/4 + b x³/3 + c x²/2 + d x` | `x⁵ + a x³ + b x² + c x + d = 0` |

Here `M = 1, 2, 3, 4` names the order: one cliff, cusp, swallowtail, butterfly.
All control coordinates `a, b, c, d` and state `x` are rational fractions in the
generator. The existing `catastrophe.ts` uses the sign-equivalent cusp form
`z³ − a z − b = 0` with discriminant `4a³ − 27b²`; the desk must state one sign
convention and use it consistently. Slices of these surfaces (for example the
cusp `b = 0` cross-section) produce pitchfork/saddle-node bifurcation pictures;
discrete iterated maps are where chaos enters.

**Viewpoint and path (open):** pick one fixed viewpoint and one parameter path
through each surface. True isometric uses `√3` and a 45° view uses `√2`, which
would leave the exact rational grid. A rational alternative is an oblique
camera built from a Pythagorean unit complex number
`(1 − t² + 2it)/(1 + t²)` (for example `t = 1/3`, the 3-4-5 turn) with rational
foreshortening; an axis view is the simplest exact choice. Recommend choosing
the rational camera/axis view first and labelling it in one place.

## 6 · Bifurcation diagrams: variety through structural families

The map `x_{n+1} = f_r(x_n)` is varied across the standard structural
dimensions below; all parameters/ranges are rational (`r`, `a`, `b`, `c`, `d`,
critical order `α`, window depths, seed `x0`). Drawings from iterated orbits are
sampled doubles and say so; exact fixed points/multipliers and exact short
orbits remain available from `chaos.ts`.

### 6.1 Modality (number of critical points)

```text
unimodal  (M = 1):  f_r(x) = r x(1 − x)
bimodal   (M = 2):  f_r(x) = r x(1 − x)((x − c)² + d) / (1 + b x²)
trimodal  (M = 3):  f_r(x) = r x(1 − x)((x − c1)² + d1)((x − c2)² + d2) / (1 + b x⁴)
```

The interior valleys at `x = c` (depth `d`) create competing branches, bubbles
(period-doubling followed by period-halving) and interior crises where branches
jump across empty space. The operator wants a **unified rational master equation**
that contains `M = 1, 2, 3` as one clean formula controlled by `(M, α, a, …)`.
Candidate (to confirm and test at `M = 1, 2, 3`):

```text
f_{r,M}(x) = r x(1 − x) · Π_{j=1}^{M−1} ((x − c_j)² + d_j) / (1 + b x^{2(M−1)})
```

with rational skew `/(1 + a x)` and a critical-order factor. The exact
critical-order family is **CONFIRM** from the notes; the reconstructed candidate
is

```text
f_r(x) = r [x(1 − x)]^α / (x^α + (1 − x)^α)
```

which reduces to `r x(1 − x)` at `α = 1`, and for `α > 2` gives a flatter quartic
peak (`α = 4, 6`). The operator also wants the `M = 4` (`A5`) level included in
the same family sequence.

### 6.2 Critical order (flatness)

Changing the exponent `α` of the peak changes branch spacing and proportions:
`α < 2` gives a sharper tent-like peak (border-collision-like jump to
width-wide chaos); `α > 2` (quartic/quintic, `α = 4, 6`) gives a flatter peak
with compressed left trunk and wide bulbous arches. Rational presets only.

### 6.3 Rational skew

```text
f_r(x) = r x(1 − x) / (1 + a x),        a > −1
```

`a > 0`: left-skewed, first split moves to higher `r`, upper branch stretched;
`−1 < a < 0`: right-skewed, early splits and steep overhanging collapses.

### 6.4 Transient window and seed

`(N_drop, N_keep, x0)` changes what the diagram shows:

| mode                    | settings                                      | visual character                                                  |
| ----------------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| pure transient waves    | `drop = 0`, `keep = 1..12`, vary `x0 ∈ (0,1)` | smooth intersecting ribbons/caustics before chaos                 |
| critical-slowing ghosts | `drop = 15`, `keep = 30`                      | faint parabolic shadows near unstable fixed points                |
| pure attractor skeleton | `drop = 300`, `keep = 100`                    | crisp branches and high-contrast windows                          |
| single-orbit sweep      | advance `r(u)` continuously, keeping `x_n`    | one continuous meandering curve suitable for cubic Bézier fitting |

The iteration vector for systematic exploration is
`[Modality, Peak sharpness, Rational skew, Transient window, Initial seed]`,
with ranges proposed as `M ∈ {1,2,3}` (extendable to 4), sharpness `α` in
`[1.2, 4.0]` represented by rational presets, skew `a ∈ [−0.7, 2.0]`, drop
`[0, 200]`, `x0 ∈ (0, 1)`. Selected `r` values are exact rationals.

## 7 · Non-forking routes to chaos (rational forms)

Chaos does not always arrive by splitting branches. Four deterministic
non-forking routes are in scope, all rational and without trig/exponentials.

### 7.1 Intermittency (smooth channel, sudden bursts)

```text
x_{n+1} = [ x_n + ε + a (x_n − 0.5)² ] / (1 + b x_n²)   (mod 1)
```

Small `ε > 0` makes a long smooth climb through the ghost channel near `x = 0.5`,
then a sudden burst of spikes/drops and a return. The `mod 1` wrap can be
replaced by a smooth rational fold-back; candidate (**CONFIRM**):

```text
y ↦ 4 y (1 − y) / (1 + c y²)
```

All constants `ε, a, b, c` rational.

### 7.2 Chaotic crises (instant explosion)

```text
x_{n+1} = r x_n(1 − x_n)((x_n − c)² + d) / (1 + b x_n²)
```

Sweeping `r` across the crisis threshold makes a tight curve explode over the
full canvas height or collapse to a flat line in one step, with no intermediate
branch forks.

### 7.3 Quasi-periodicity / torus breakdown (rational circle map)

```text
u_{n+1} = frac( u_n + Ω − K u_n(1 − u_n)(1 − 2u_n) / (1 + 4 u_n(1 − u_n)) )
t_n = 2 u_n − 1
x_n = (1 − t_n²)/(1 + t_n²),        y_n = 2 t_n/(1 + t_n²)
```

`Ω = 1/3` is the rational rotation number already used in `chaos.ts`. `K = 0`
gives smooth braided waves; `0 < K < 1` begins harmonic ripples; `K > 1` folds
and wrinkles directly into chaos. The `(x, y)` map is the exact stereographic
rational circle, so no sine is needed.

### 7.4 Homoclinic / Shilnikov spiral-loop (rational 3D)

Replace `e^t` growth and trig with a rational radial envelope and stereographic
parameter:

```text
s(u) = k u / (1 − u²)
R(u) = r0 (1 − u) / (1 − u + ε)
x(u) = R(u) (1 − s²)/(1 + s²)
y(u) = R(u) · 2 s / (1 + s²)
z(u) = H u^p (1 − u)^q / D(u)
```

The supplied notes lost the exact form of the `z(u)` denominator `D(u)` and the
radial-envelope constant formatting — **CONFIRM** before implementation. Intended
behaviour: `(x, y)` spirals outward from the centre while `z` stays low, then
rises into a high arch and drops back into the spiral eye; chaining segments with
varying parameters produces the spiral-loop family.

## 8 · Complex rational layer

Using `z = x + yi` and the existing `gaussian.ts`:

- **Catastrophe poles:** `(u − p)² + ε² = (u − (p + iε))(u − (p − iε))`.
  Moving the pole `p + iε` slides a drop along `u` (real part) and controls
  steepness (imaginary part; closer to the real axis is a sharper cliff).
- **Smooth top view:** a complex Möbius map `w(u) = (a u + b)/(c u + d)` maps a
  line to an exact circle or line; `.real`/`.imag` give exact rational `x, y`.
- **Spirals and torus waves:** `q(u) = (1 + i s)/(1 − i s)` has magnitude 1;
  `w(u) = R(u) q(u)^m` gives `m` exact rational spiral turns.
- **Rational 2D camera rotation:** multiply by
  `(1 − t² + 2it)/(1 + t²)`, a Pythagorean unit complex number; sweeping
  rational `t` rotates the view with no trig.
- TypeScript has no native complex operators; use `gaussian.ts` internally and
  split `.real`/`.imag` at the drawing boundary.

## 9 · Unified architecture

**Universal shape vector** `[Modality, Skew, Steepness]` (all rational):

- `Modality` sets structural complexity: `M = 1` single cliff, `M = 2` two
  competing features, `M = 3` three-fold cascade; extendable to `M = 4`
  (butterfly/A5).
- `Skew` breaks symmetry (odd unfolding parameter `a` or rational skew denominator
  `1 + a x`).
- `Steepness` sets suddenness of the drop: weights `w`, transition sharpness `k`,
  or critical order `α`.

**Optional motion layer** `[Transient depth, Initial seed]`: off for closed-form
rational curves and static catastrophe slices; on for discrete bifurcation maps
and slow-fast trajectories.

**Suggested desk shape** (to confirm): one main figure and controls, formula and
readout, then a gallery of deterministic variants after a horizontal rule.
Pipeline for variety generation: select modality `M`, set transient depth, apply
symmetry breaking, then project to the chosen 2D view and fit approximate cubic
Bézier chains (operator mentions a 1–2% fit tolerance; reuse the existing cubic
chain fitter where possible). The exact rational profile/formula remains the
source; fitted Béziers are labelled approximations.

## 9.1 · Method-family selector (built 2026-12-16)

The desk's form carries a `method family — main drawing` selector
(`#variety-method`). Its default option `desk` shows the live annotated
elevation-profile arc weave; the nine remaining options are the clean method
studies from `buildVarietyStudies()` (`method-profile`, logistic tree, logistic
sweep, cusp pitchfork, fold A2, cusp surface A3, bimodal crisis map, rational
circle/torus map, Shilnikov spiral-loop). Choosing a method
study replaces the main `#variety-figure` with that study's clean monoline vine
SVG (`study.vineSvg`, following its hidden base guide; no pastel arcs, centres,
angles, frame or visible guide), sets the status line to its
family, name and caption, and reveals `#variety-method-info` with the study's
`formula` and `readout`; `#variety-figure` and `#variety-status` carry
`data-method` equal to the chosen option. Every study preset states both its
formula and its measured evaluator readout in `app/src/lib/variety-studies.ts`.
The existing desk controls keep the elevation-profile state live; reset returns
the selector to `desk` and restores the annotated default curve. Guards:
`tests/js/variety-curves.test.ts` requires all nine presets to carry distinct
non-empty formula and readout strings; `app/scripts/check-variety-curves.mjs`
selects every method option in the browser, checks one clean figure with geometry
and visible formula/readout panel, and checks reset returns to the desk curve;
its card counts are ten only on `/variety-vine/` where the desk plus nine studies
make ten figures.

## 9.2 · Study vines over hidden base curves (built 2026-12-17)

Every study's standard drawing provides the base curve geometry; for the card
above the horizontal rule (`study.vineSvg`) that base curve is kept only as an
invisible guide (`stroke="none"`, `data-role="guide"`), and a clean monoline vine
is built on top: equal-arc-length stations along each guide path, alternating
rational circular arcs through a bowed middle point (exact rational circumcircle,
angles cycling 60–140°), a G1 smooth cubic Bézier chain fitted to those arc
stations, and small exact-rational leaves at path ends (plus side leaves on
longer paths when there are at most three paths). The logistic bifurcation tree's
twelve sorted attractor branches and the single-orbit sweep are rotated -90° on
screen so the vine grows upward; other guides keep their standard orientation.
The profile card uses the desk's own exact arc vine. Every card also carries its
standard clean method drawing (`study.svg`) in the standard section below the
rule, copied unchanged (dots for the bifurcation tree and plain curves for the
other methods). The U/V/W/M/N shape family was removed as rejected
(2026-12-17). `app/src/lib/variety-study-vines.ts` holds the generic
guide-to-vine builder.
Guards: `tests/js/variety-curves.test.ts` requires every `vineSvg` to be clean,
carry leaves, and keep its base guide hidden with `stroke="none"`;
`app/scripts/check-variety-vine.mjs` checks the section order (studies above the
rule, standard copies below), the nine vine cards and the nine standard cards.

## 9.3 · Main curves with outlier sides, and the saved vine route (built 2026-12-17)

**Two routes.** `/variety-vine/` (`app/src/pages/variety-vine.astro`, checked by
`app/scripts/check-variety-vine.mjs`) preserves the current vine desk: annotated
arc weave with frame/slope/crest controls, study vines above the line, standard
method images below the rule, and the nine-study selector (`desk` plus nine studies
makes ten options). Its own clean spec is `state/SPEC-variety-vine-int.md`.

**`/variety-curves/` is now the main-curve page**
(`app/src/pages/variety-curves.astro`, wired by
`app/src/scripts/variety-main-desk.ts`). It contains no vine drawing, no arc
weave reproduction, and no frame/slope desk controls. Its top panel selects one
of the nine studies (`#variety-method`, default `method-profile`) and shows that
study's `outlierSvg` in `#variety-figure`, the status line `#variety-status`,
the study formula in `#variety-formula` and its readout plus outlier note in
`#variety-readout`. Above the horizontal rule, the section **Variety — clean
studies by method** carries nine `.variety-study-card`s using `outlierSvg`;
below the rule, **Standard method images** carries nine `.variety-standard-card`s
using `plainSvg` (the plain base curve: for the profile the rational profile
curve, for the other eight the standard clean method drawing). Each card carries
`data-study-uid="study-variety-*"`, matching its Study database row.

**Outlier rule.** `app/src/lib/variety-outlier-svg.ts` builds each outlier
drawing from a per-method `variants(delta)` function in
`app/src/lib/variety-studies.ts`. The main curve is stroked at 2 pt
(`data-role="main-curve"`); the plus and minus outlier curves are stroked at
1 pt (`data-role="outlier-curve"`). Each side curve is the same method formula
with a small parameter/coefficient variation: profile scales its heights and
slopes; logistic tree and orbit sweep scale the attractor/orbit amplitude;
pitchfork varies the root scale plus height offset; fold varies root scale plus
horizontal offset; cusp surface shifts the sheet term `b`; bimodal map varies
`r` plus a small vertical bias; torus map shifts the rational phase `1/3`;
Shilnikov varies the radial envelope `r₀`. The writer tries `delta = 5%`, then narrower steps to `0.3%`,
counting intersections between main and plus, main and minus, and plus and minus
on each corresponding path (polyline segment intersections; shared endpoints
count). It keeps the widest crossing-free variation. If none is clear, it keeps
the one with the fewest crossings and flags every point with a red
`data-role="intersection"` dot, `data-flagged="true"`, `data-intersections` and
a note in the figure. On 2026-12-17 all nine studies are clear at the widest
`±5%` variation with **0 intersections**. The figure note always states
`main curve 2 pt · outlier sides 1 pt (±X%) · no side/main intersections` or
`flagged N intersection(s)`. Guards: `tests/js/variety-curves.test.ts` checks
line weights, side counts, the hidden absence of vines in plain/outlier images,
and both the crossing-flag and variation-shrink paths of the detector;
`app/scripts/check-variety-curves.mjs` checks the selector, all nine cards, the
standard cards, section order, the loose `data-study-uid` values and that every
flagged marker count matches the recorded count.

## 10 · Open decisions and CONFIRM list

1. **Route/page name:** `/variety-curves/` (confirm).
2. **Exact formulas to confirm** from the notes:
   - monotonicity condition in §4.3 with weights;
   - switch formula `S_k(u,p)` in §4.4 (is it the rational step above?);
   - rational critical-order family in §6.1/6.2;
   - unified master equation in §6.1 (exact parameter list and formula);
   - smooth rational fold-back in §7.1;
   - Shilnikov `z(u)` denominator and `R(u)` constants in §7.4.
3. **3D viewpoint and path:** pick one standard viewpoint (rational camera,
   axis view, or other) and one path through `A2–A5`; recommend a rational
   projection over isometric/45° so coordinates stay rational.
4. **Catastrophe sign convention:** use `x^{k+1}/... + ...` from §5 or existing
   `z³ − a z − b`; must be one throughout.
5. **4D/5D parameters:** which controls are exposed on the desk and which are
   gallery variation dimensions.
6. **Fitter tolerance:** confirm the 1–2% cubic Bézier fitting rule and whether
   the fitter is the existing cubic chain tool.
7. **Visual format:** black/white 2 pt? rectangles? print scale?
8. **What to build first:** smallest vertical slice (profile with four phases,
   or one catastrophe slice, or one map) before the full desk.

## 11 · Checks to add when built

- Exact rational tests for the four-phase profile: endpoint heights, exact
  endpoint slopes `ma, mb`, derivative continuity at `u1, u2, u3`, and
  monotonicity/no-overshoot check for every preset.
- Exact tests for catastrophe equilibria/roots at rational control values and
  the discriminant boundaries for `A3`; sign-convention guards for `A2–A5`.
- Bifurcation tests at exact fixed points/multipliers (`r = 2, 3, 4`), plus
  labelled sampled orbit/attractor/Lyapunov tests; no chaotic orbit claimed exact.
- Source guard: no golden ratio, no RNG/SplitMix64/bit mixing; geometric
  preference comment stays in `exact-sampling.ts`.
- Page check: `node app/scripts/check-pages.mjs /variety-curves/` and a desk
  browser check; every gallery variant clear and deterministic.
- No formula in prose that is not exercised by a test or generated readout.

## 12 · Operator notes

The notes supplied on 2026-12-16 are folded into §§4–9 above. Add further
paragraphs, corrections, examples or sketches below; **CONFIRM** items in §10
are the ones where formatting lost parts of the formulas.

-
