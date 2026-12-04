# SPEC — the mixed rotation lab (`/rotator-mixed/`)

**Status, 2026-12-04:** built from `state/ROTATION-INTEGER-int.md` and the operator's
60/30/15 request. The page is a static preview; it calculates every copy at draw time.

**The operator:** "implement fully the 60°, 30°, 15° steps in a dropdown, and calculate the
undistorted rotations for all the 'ordinary curves'." And: "we are not doing animation, just
printing and static screen display."

**The page:** `app/src/pages/rotator-mixed.astro`.
**The maths:** `app/src/lib/mixed.ts` over `app/src/lib/chain.ts`.
**The script:** `app/src/scripts/rotator-mixed.ts`.
**The test:** `tests/js/mixed.test.ts`; the live check `app/scripts/check-rotator-mixed.mjs`.
**The check:** `app/scripts/check-pages.mjs /rotator-mixed/`.

## What it is

A step dropdown and a curve dropdown, then the copies, placed **end to end** by the chain:

| step | what is drawn | copies | joins |
|---|---|---|---|
| **60°** | one triangular stable row, `[[1, −1], [1, 0]] / 1`; repeat 6 | 6, equal, 1:1 | 120° |
| **30°** | the 30° expand + 30° contract pair, repeat 6; the copies are at 30° and the sizes alternate ×√3 and ×1 | 12 | 150° |
| **15°** | two layers: the square 45° pair (8) and the triangular 30° pair (12) | 20 | 135° and 150°; the 15° is the difference of the two layer turns |

- **The curve dropdown** holds the seven regularized `-500r` tiles and `tri-arch-500`.
- **The individual-curves table** lists every copy — 6 at 60°, 12 at 30°, 20 at 15° — with its
  letter, layer and base curve, an editable name, the measured face, the copy angle, the
  copy's size and an S/E reverse. The name, face and S/E are the operator's; the layer, angle
  and size are the step's. Reversing a copy redraws it.
- **The copies are end to end.** The chain places each copy's first point on the previous
  copy's last; the joins are the turns (120°, 150°, or 135°/150°), not the shapes. This is the
  border the operator asked for; the sheared spirograph is not this page.
- **The frozen experiment**: `/rotator-mixed-exp/` keeps the 2026-12-04 sheared version —
  `90° − 30E − 30C` (12 equal) and `90° − 45° − 30°` (20 equal), the collapsed spirograph — for
  later use. The live page is `/rotator-mixed/`.
- **No saved rotation table.** The copies are calculated at draw time from the matrices; the
  page prints the net matrix over its divisor.

## Rules, each with a check

- [x] 60° gives six equal copies end to end, whole-number, closed; the joins 120°.
  Check: `mixed.test.ts`.
- [x] 30° gives twelve copies end to end at 30°, joins 150°, the pair's sizes alternating
  ×√3/×1. Check: `mixed.test.ts`.
- [x] 15° gives the square 8 and triangular 12 layers end to end, joins 135°/150°, the 15°
  difference. Check: `mixed.test.ts`.
- [x] Every copy's end meets the next copy's start in every layer. Check: the end-to-end test
  in `mixed.test.ts`.
- [x] The individual-curves table has 6, 12 and 20 rows, the letters A–F at 60°, and the S/E
  reverses a copy (the path changes). Check: `check-rotator-mixed.mjs`.
- [x] The experiment is the frozen sheared version without the table. Check: the same script
  at `/rotator-mixed-exp/`.
- [x] The page has one `<main>`, the half-inch margin, no self-link. Check:
  `check-pages.mjs /rotator-mixed/`.

## What is not built

- **A one-layer 15° turn** (joins 165°). No single-lattice 15° step exists; the 15° is the
  difference of the 45° square and 30° triangular layers.
- **The 24 copies** that would close a 15° arc. The two-layer 15° is 8 + 12, the 20 copies
  asked for; 24 is a separate choice.
- A saved mixed record. The page is a static preview; the formula is the record, and a saved
  file would be a derived copy. If the operator wants a plate, the figure can be printed from
  the page at any size.
- The triangular design pass for the ordinary curves. The page reads their integers in the
  triangular basis; a curve designed in `(a, b)` (like `tri-arch-500`) is the exact triangular
  shape, not a reinterpretation.
