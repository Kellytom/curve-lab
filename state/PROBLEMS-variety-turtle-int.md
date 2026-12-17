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
