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
