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
