# SPEC — the rotator lab (`/rotator-lab/`)

**Status, 2026-12-03:** first slice, built from `state/LACE-int.md` §1–§5. The 1200 series
is the input; this page is the turning that file said was not built.

**The operator:** "we are going to start rotating and chaining curves together. there will be
either 1 curve or 2 curves in sequence eg 1 2 1 2 1 2 rotating and linking together. i suppose
the effect will be of lace or a doily. ... make it a separate lab 'Rotator Lab'."

**The pages:** `app/src/pages/rotator-lab.astro`.
**The maths:** `app/src/lib/rotator.ts` (pure, Node-tested).
**The script:** `app/src/scripts/rotator-lab.ts`.
**The test:** `tests/js/rotator.test.ts`; the live check is `app/scripts/check-rotator-lab.mjs`.
**The check:** `app/scripts/check-pages.mjs /rotator-lab/`.
**The data:** `workbench/lace-list.json` (the seven 1200 tiles); the points come from
`/api/nonic-points/<uid>`, the same route `/nonic-lab/` uses.

## What it is

A lab for turning one or two 1200 tiles into a ring, and for seeing exactly what the turn did.

- **One curve or two.** Curve 2 is `none` by default. With two curves, curve 2 is moved so its
  first point sits on curve 1's last point: the pair is a chain `1 2`, and each copy is the
  turn of the whole pair. The two chord lengths are reported separately and as a sum, because
  the operator's rule for two curves is an **additive** leg distance.
- **The turn is exact integer arithmetic.**
  - **90° quarter turn:** `(x, y) → (−y, x)`. Every new coordinate is an old coordinate,
    negated: the turn adds no rounding. Four copies close.
  - **45° expand:** `(x, y) → (x − y, x + y)`. This is `(1 + i)`, which is exact whole-number
    arithmetic. Eight steps return the direction but multiply the size by `16`, so this mode
    is **open** and says so; it is the spiral, not a closed eight-copy ring.
  - **No 30°/60° turn** is offered: a square-lattice point has no exact 60° rotation, and a
    triangular lattice would rewrite every coordinate in a new basis (LACE §2).
- **The legs can be placed together.** With the box ticked, the first copy is translated so its
  last point is exactly the turn of its first point; then the next copy starts where this one
  ended, and every join is exact. With the box clear, the copies turn about the origin and the
  page prints the gap at each join instead of claiming a ring.
- **The placement is reported.** For 90° the translation is
  `T = ((dx − dy)/2, (dx + dy)/2)` with `(dx, dy) = R(start) − end`. When the ends are whole
  numbers an odd difference lands on a half cell; a tile with hundredths lands on a finer
  fraction of its own grid. The page prints the translation and says whether it is whole
  numbers, so a finer placement is visible and never silently rounded.
- **The leg distance is checked against 5.** Each chord is printed as a number of `5` steps and
  a remainder. The single-curve turn is exact when the chord is a multiple of 5; a pair is
  exact when the sum is. A remainder is printed, not hidden. The **chord is the straight
  distance between the feet**, not the design box's across-distance: when the feet sit on
  different rows it is longer (`m-arch-line-1200` is 500 across and 625 up, chord 800.391).
  For a pair, the **sum** of the two chords (the additive distance) and the pair's **outer
  span** are both printed, because the sum is what a Machin pair divides and the outer span
  is what the placement closes.
- **The figure fits the ring.** Every copy's drawn curve and the origin are in the fit, so the
  whole ring is inside the frame at any turn or copy count. y points up: the script flips it
  once, in `plot()`.
- **The drawing is a cubic chain.** The nonic is drawn through `chainPathData` (nine cubic
  spans), not a polyline through samples. The steady black curve of each copy is the shaped
  curve, not a zigzag.

## The controls

| control | id | what it does |
|---|---|---|
| curve 1 | `rot-curve-a` | the first tile, from the seven 1200 records |
| curve 2 | `rot-curve-b` | `none`, or a second tile joined end to end |
| turn | `rot-turn` | `quarter` (90°) or `half` (45° expand) |
| copies | `rot-copies` | 1–12; 4 at 90°, 8 at 45° by default |
| place the legs together | `rot-place` | the exact placement above; on by default |
| draw | `rot-draw` | recompute and redraw |

## Rules, each with a check

- [x] The turn is `(x, y) → (−y, x)` at 90° and `(x, y) → (x − y, x + y)` at 45°, with no
      `cos`, `sin` or square root. Check: `tests/js/rotator.test.ts` reads the functions and
      compares the points; a `cos` or `sin` in the file is a test failure by inspection.
- [x] Four quarter turns return every point exactly. Check: the test applies `turnPoint` four
      times and compares with `deepEqual`.
- [x] The copies agree with the turn point by point. Check: the test compares
      `copies[k + 1]` with `turnPoints(copies[k])` at every point, and the live check repeats
      the comparison from `window.rotatorState()`.
- [x] The placed ring's joins are zero, and the unplaced ring's joins are printed. Check: the
      test asserts `maxJoinGap < 1e-9` with placement and `> 0` without for a chosen tile.
- [x] Two curves join end to start, and the reported leg sum is the sum of the two chords.
      Check: the test builds a pair from two known tiles and compares the joint with the first
      curve's last point.
- [x] A half-cell placement is named. Check: a fixture whose ends differ by an odd number
      returns `exact: false` and a translation with a `.5` component.
- [x] 45° is open and says so. Check: the test asserts the ratio of the last copy's size to the
      first is `16` and the page's readout contains "open".
- [x] The page draws on load, has one `<main>` and no page error. Check:
      `app/scripts/check-rotator-lab.mjs` (four paths at 90°, the readout says "closed", the
      point comparison holds) and `app/scripts/check-pages.mjs /rotator-lab/`.

## What is not built

- The alternating 45° pair (`expand` then `contract`) that closes at constant size: it needs
  two different curve shapes, one per step, and is the next piece of work after this page.
- The triangular lattice (30°/60°), which needs its own coordinate basis.
- Saving a ring as a record. This page draws and measures; it does not write.

## Inherited rules

From `state/SPEC-quintic-lab-int.md` and `state/SPEC-nonic-lab-int.md`: one page carries no
rules (logic in `src/lib`, wiring in `src/scripts`), the figure fits its own frame, a legend
stays readable at full width, and a drawn curve between exact stations is a cubic chain.
From `state/SPEC-css-int.md`: half-inch margins and the three type buttons come from the shell;
the page declares no margin of its own.
