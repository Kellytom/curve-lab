# PROBLEMS — the variety-turtle page

Fault register for `/variety-turtle/` (spec `state/SPEC-variety-turtle-int.md`).
No faults have been recorded since the page was built on 2026-12-17.

## 1 — Rational direction table and degrees, noted during build

The operator asked to replace sin/cos with rational fractions, reusing the
existing rational-circle direction module. The existing `exact-sampling.ts`
`rationalCircleDirections({ maxHypotenuse: 1200 })` table is reused directly;
`nearestRationalDirection(degrees)` chooses an exact rational unit vector and
labels the requested degree as approximate. No `Math.sin`/`cos`/`tan` appears in
`turtle-commands.ts`, `turtle-path.ts` or `turtle-svg.ts`; an 80°/280°/15°
command resolves through the table. The exact 3-4-5 / 7-24-25 turns are covered
in `tests/js/turtle.test.ts`.

**Guard:** `tests/js/turtle.test.ts` source scan and rational turn test.

## 2 — Side widths and crowded edit points (2026-12-17, fixed during build)

**Seen:** with the first fitted variety sides at ±1 model unit the cusp potential
parameter variation sent the companion curves far above/below the main curve, the
SVG shrank the whole drawing to fit them, and the four quarter-point markers on a
short arc sat within a few pixels of one another so a click was intercepted.
**Fix:** default left/right widths set to `0.5` model units; edit-point click
selection now picks the nearest point to the cursor within 28 px instead of
relying on the topmost SVG circle, and selected markers no longer grow their
radius. **Guard:** `app/scripts/check-variety-turtle.mjs` changes the left width
and verifies the side path and fit readout; `tests/js/turtle.test.ts` checks the
default widths and side separation behaviour.

## 3 — Smooth fit had no sharp drop and formula sat only in the sidebar (2026-12-17, fixed)

**Seen:** operator correction — "ok but put the formula below the illustration
in text. with an explanation. those dont look catastrophic to me. there must be
a sharp drop off. what did you actually do?" The solver picked the smooth A3
cusp potential arch (`residual 0.1416`, normalized drop slope `3.1`) because RMS
alone preferred it, so the grey curve smoothed over the example's vertical drop
at x ≈ 4; the formula text was only in the side panel and tiny SVG subtitle.
**Fix:** added the `catastrophe-cliff` variety family — smoothstep rise to crest
`H` at `u₁`, crest to `u₂`, then a rational quadratic fall with a vertical
tangent at the crest (`x = u₂ + (1−u₂)t²`, `z = T + (H−T)(1−t)²`) easing to `T` at
the right edge. On the worked example its residual `0.0996` beats the smooth
cusp naturally and its normalized `maxDropSlope` is `105.8` (visible near-vertical
drop); side curves still come from the same formula with parameters varied by
the left/right widths. Added `#turtle-fit-explanation` directly below
`#turtle-figure` with formula + parameters + residual + drop slope + plain-English
explanation + both side formulas, updated on every redraw and saved in JSON.
**Guard:** `tests/js/turtle.test.ts` demands `catastrophe-cliff`, residual < 0.15
and `maxDropSlope > 20`; `app/scripts/check-variety-turtle.mjs` checks the
formula/explanation section sits below the figure, updates when a width changes,
and the saved JSON carries `maxDropSlope`.

## 4 — Branch traces and branch edit points (2026-12-17, fixed during gallery build)

**Seen:** adding `branch`, `diverge`, `fork` and `spiral` exposed two side effects
during the build. First, putting side primitives into the same SVG path as the
main trace joined fork points to the next main primitive with stray straight
lines; second, the selectable-point editor would rewrite a branch primitive line
as `forward …`, corrupting the `branch`/`diverge`/`fork` command that owns it.
The lattice-button script scaler also did not yet scale `fork` lengths.
**Fix:** side primitives carry a `branch` id and render as separate `M…`
subpaths in `data-role="turtle-branch-path"` inside the single 2 pt main group;
`turtleSamplePoints`, `turtleCurvePieces`, the solver fit and companions use
main primitives only (falling back to all primitives if a script has no main
move). Branch points stay visible but are marked non-movable with a reason;
`scaleTurtleScript` scales branch `forward`, branch/spiral `radius` and fork
`length` while leaving angle/ratio alone. **Guard:** `tests/js/turtle.test.ts`
checks main primitive count is unchanged by branching, branch paths exist,
branch points are non-movable, spiral makes four quarter arcs and scaling works;
`app/scripts/check-variety-turtle.mjs` loads fork archetype 0007, sees its
branch path, then resets to the branch-free example.

## 5 — Operator review: no serif tails, crossings are not problems, lattice values and saved-curve dropdown (2026-12-17, fixed)

**Seen:** the operator reviewed the first illustration and said: "the things
labeled as problems are not really problems in the first illustration. you can
take off the two little tails one at the beginning and one at the end. (i think
they were meant to be serifs) ... `arc left to 80° radius 1` should be radius 5,
and the typical move 5; eg `forward 5 E` please make sure the script is correct.
once a curve is saved, plese put in a dropdown so another one can be made by
modifying it." The entry/exit flourish tails were still drawn, companion
crossings were still pushed into the problems list (8 red markers and a `show
problems (8)` button on the clean example), the worked example still used the
compact 1/2/4 radii, and the saved-record dropdown sat below the save button
without auto-loading a choice.
**Fix:** removed the lead-in/end flourish paths and the "serif/handwriting
ends" footer; `buildCompanions` now only counts intersections and never adds
crossing points to `problems` (real fit warnings still appear and the problems
button is hidden when the list is empty); `TURTLE_EXAMPLE_SCRIPT` and its
sentence now use `forward 5 E`, radii 5/10/20, and all gallery scripts are
scaled to the 5/10/20 preset lattice (plus new archetype 0021: slow arc up to
90°, east crest and south-east S wave closing left on the x-axis); the save
card now leads with a "start from a saved curve" dropdown that loads on change
and a "save as new record" button always creates a fresh uid after the highest
number, so a loaded curve can be edited into another one. The fit explanation
and SVG subtitle say crossings are counted readouts, not problems. Twenty-one
gallery rows re-registered in SQLite.
**Guard:** `tests/js/turtle.test.ts` checks no flourishes, zero problems on the
clean example while crossings stay counted, the 5/10/20 example values, lattice
×5 scaling and the 21-archetype gallery; `app/scripts/check-variety-turtle.mjs`
checks the tails and problem markers are absent, the example is 5/10/20, saved
records appear selected in the dropdown, modifying and saving creates a second
uid, choosing the first in the dropdown reloads its script, and deletes both
check rows afterwards.

## 6 — Differently aligned crest was misread as a bimodal map (2026-12-17, fixed)

**Seen:** the operator supplied `begin; forward 5 N; arc right to 0° radius 10;
turn right to 270°; arc left to 0° on x-axis; end` and asked to make its crest
match as with the first curve: "this time the crest is aligned differently but
the prinicple is the same. see if that recognition can be added to the curve
solver." The `catastrophe-cliff` candidate grid only allowed `u₁,u₂ ≥ 0.5`, so it
could not place the crest at this curve's 38% alignment and the solver fell back
to `bimodal-map` (residual `0.1390`, grey peak at x ≈ 0.29) instead of the same
cliff family.
**Fix:** the cliff candidate grid now spans early, middle and late crest
alignments (`u₁,u₂ ∈ {0.1,0.15,0.2,0.25,0.3,0.35,0.38,0.4,0.45,0.5,0.55,0.6,
0.625,0.64,0.65,0.68,0.7,0.75,0.8}`, `u₂ ≥ u₁`). The new script now selects
`catastrophe-cliff` at `u₁ = 0.2, u₂ = 0.38`, residual `0.0844` and
`maxDropSlope = 78.9`; the first curve is unchanged at `u₁ = u₂ = 0.65`,
residual `0.0996`. Added as gallery card 0022 and registered as `TurtleCurve`
row `study-variety-turtle-0022`.
**Guard:** `tests/js/turtle.test.ts` checks the aligned-crest script selects
`catastrophe-cliff`, params `u1 = 0.2, u2 = 0.38`, residual < 0.1 and drop slope
> 20; the gallery has twenty-two buildable cards; the browser check sees card
0022 report `catastrophe-cliff fit`.

## 7 — First-part mismatch: square-box metric warp and S-shaped rise (2026-12-17, fixed)

**Seen:** operator on card 0022: "22 is good but we want another more exact
match. make 023 with the same starting turtle curve but change the solved curve
and see if it is closer. use a convexity rule on the segments. the second part
after the peak is good, but the first part is not as close because it has an
angle about 1/4 the way through the curve with shallow curves before and after
the angle." The solver resampled target and candidate by raw arc length before
normalising their boxes, so a non-square target stretched point correspondence;
and the smoothstep rise was S-shaped (shallow, steep, shallow) instead of the
turtle curve's vertical wall plus one convex quarter-turn arc.
**Fix:** compare target and candidates by **unit-box arc length** after
normalising each to its own bounding box; add the `convex-cliff` family whose
segments obey the convexity rule — vertical wall, convex rational-conic rise
and fall with fixed weight `w = 17/24` (rational near √2/2), single monotone
slope on each segment and vertical/horizontal end tangents, no inflection. On
the same 0022 turtle curve, `convex-cliff` fits `wall = 1/3, u₁ = u₂ = 0.4`
with residual `0.000342` (from `0.0434` for the aligned smoothstep cliff and
`0.0844` before the metric fix); first worked example improves to `0.0736` at
unchanged `u₁ = u₂ = 0.65`. Card 0022 keeps the smoothstep cliff (holds
`convex-cliff` out); card 0023 uses the same script with the convex solve.
**Guard:** `tests/js/turtle.test.ts` compares the two cards: same script, 0022
`catastrophe-cliff` residual < 0.06, 0023 `convex-cliff` residual < 0.001 and
lower than 0022, params `wall = 1/3, u1 = u2 = 0.4`, weight `17/24`, explanation
names convexity, drop slope > 100; browser check sees both cards report their
families.


## 8 — Gallery cleanup, color language, 0023 variations and simplified formula (2026-12-17)

**Seen:** operator: "use color to explain the different illustrations... bifurcations could use 2 complementary pastel colors... if there is trifurcation, use a pastel palette... copy 0002 to 0022 to the end... (24 on)... for 0002 to 0022 take just the variety curve and make that one family. give the description one time for the whole family... next family is 0023; make a few more variations of 0023... just the variety curve and the complementary turtle curve... confirm this is one continuous formula and simplify it... by multiplying by 3 or 12 to be more integer."
**Fix:** `turtleSvg` now colors branch groups: a binary split gets the two
complementary pastels `#8ab8d9`/`#e7a977` (both top-level `fork` subtrees carry
separate branch ids); three or more branch directions cycle the pastel palette
`#8ab8d9,#e7a977,#9ccf9a,#c9b3df,#f0d58c`. The gallery is grouped into four
families with one shared description each: reference `0001`; Family 1
`0002–0022` showing just the variety curve + branches with formula below and
the color legend; Family 2 `0023, 0023b, 0023c, 0023d` showing the grey variety
curve and complementary black turtle curve (no companion sides), where the
three new variations change the wall height (10) and/or rise radius (15); and
edit copies `0024–0044` copied from `0002–0022` (`copyOf` recorded) at the end.
The convex-cliff formula is simplified with the integer quadratic
`Q(r) = 12 − 7r + 7r²` (×12 weight), e.g. rise `x = 24τ²/Q(τ)`,
`z = (4 + 9τ − τ²)/Q(τ)`, fall `x = (24 − 14t + 50t²)/Q(t)`,
`z = 12(1 − t)²/Q(t)`, wall `z = s/3`; the text now states it is a continuous
three-piece parameterisation with a corner at the single crest point rather
than one algebraic expression.
**Guard:** `tests/js/turtle.test.ts` checks 47 cards in four families, copy
mapping and scripts, four 0023 variations fitting `convex-cliff`, branch colors
(two complementary pastels; 3+ palette), Family 1/2 visibility and the
simplified formula/continuity explanation; browser check verifies the group
counts, color strokes, 47 formulas below curves, 0023b/c/d cards, copies
0024/0044 and the simplified formula on card 0023.


## 9 — Cusp figures on `/variety-turtle/` and no line segments (2026-12-18)

**Seen:** operator: "i dont see [Image 1] [Image 2] [Image 3] <svg ...> in
variety-turtle"; then "i just looked at what i pasted and it looks like an svg of
line segments! we do not do line segements here unless there is an explicit demand
for line segments. we do at minimum cubic beziers. add that to agents.md etc."
**Fix:** the three A3 cusp drawings were copied to `app/public/variety-turtle/` and
embedded in `#cusp-geometry` on `/variety-turtle/` as visible figures (Figs. C1–C3).
All three were regenerated with cubic Bézier chains (`C`) for curves, surface grids,
boundaries, connectors and arrow markers: no `L` commands, no `<line>` and no
`<polyline>` elements remain in the SVG files. The rule was added to project
`AGENTS.md` and `/Users/thomaskelly/AGENTS.md`.
**Guard:** `app/public/variety-turtle/cusp-*.svg` and `workbench/cusp-*.svg` contain
no `L` path commands, `<line>` or `<polyline>`; the page check finds the three
figures under `#cusp-geometry`.


## 10 — Gallery copies stripped and Family 1 showed the wrong curve (2026-12-18)

**Seen:** operator: "you clearly modified the 002 to 0022 before copying them over...
copy 0002 to 0022 to the end and we will edit them later... all the interesting
variations i wanted to save of the 001 variety curve are gone... for 0002 to 0022 take
just the variety curve and make that one family... what i meant was the curve (in grey?)
that is similar to 001. get that right so we at least have 1 family." Also: "i just
looked at what i pasted and it looks like an svg of line segments! we do not do line
segements here unless there is an explicit demand for line segments. we do at minimum
cubic beziers." And: "the rules for display are 1px for the side curves and 2px for
the main curve minimum. those look too thin."
**Fix:** Family 1 (`0002`–`0022`) now draws only the grey fitted variety curve
(`showMain: false`, `showFit: true`, `showCompanions: false`), with one shared family
description and formula below each card. Edit copies `0024`–`0044` keep the full
original view (`showMain: true`, `showFit: true`, `showCompanions: true`) plus their
original method, caption and explanation; the script data were always equal to the
originals. Grey variety fit stroke width is 2px; side companion curves stay 1px.
The three cusp figures are now embedded on `/variety-turtle/` in a full-width
single-column `#cusp-geometry` section and regenerated with cubic Bézier chains only
(zero `L`/`<line>`/`<polyline>`), grid/auxiliary curves at least 1px and main curves
at least 2px. Curve paths carry `vector-effect="non-scaling-stroke"` so a
responsive card keeps the 1px side / 2px main display minimum. Rules added to project
`AGENTS.md` and `/Users/thomaskelly/AGENTS.md`.
**Guard:** tests check Family 1 only grey fit, copies full view and matching scripts;
browser check checks Family 1/copies visibility, branch colors on copies, three cusp
figures load, and their SVG text contains no line-segment commands/elements.
