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

A step dropdown and a curve dropdown, then the rotated copies:

| step | what is drawn | copies |
|---|---|---|
| **60°** | one triangular stable row, `[[1, −1], [1, 0]] / 1`; repeat 6 | 6, equal, 1:1 |
| **30°** | `90° − 30E − 30C`: the 90° square step, then the triangular 30° expand and 30° contract; the net is `[[1, 0], [1, 1]]`, a shear at 1:1; the base is copied at 30° intervals | 12, equal size |
| **15°** | `90° − 45° − 30°`: the 90° square, the −45° square, the −30° triangular; the net is `[[2, 0], [1, 3]]`, a shear at ×√6; the base is copied at 15° intervals | 20, equal size; 20 × 15° = 300°, so the arc is open — 24 copies would close |

- **The curve dropdown** holds the seven regularized `-500r` tiles and `tri-arch-500`. Every
  base is whole-number.
- **The individual-curves table** lists every copy of the current step — 6 at 60°, 12 at 30°,
  20 at 15° — with its letter, the base curve, an editable name, the measured face, the copy
  angle (0, 60, 120, …), the step's size (1 or ×√6) and an S/E reverse. The name, face and S/E
  are the operator's; the angle and size are the step's. Reversing a copy redraws it.
- **The frozen experiment**: `/rotator-mixed-exp/` is the 2026-12-04 copy before the table. It
  keeps the single sheared-base preview; the live page is `/rotator-mixed/`.
- **The 30° and 15° are sheared bases, not rotations.** The sequence of similarities is
  composed once into a shear; the base is the sheared curve; the copies are the same base
  rotated at 30° or 15° intervals in the screen, so every copy is the same size. That is the
  operator's "the sheared curves will be the same size".
- **The ordinary square curve** is read as `(a, b)` and drawn with the triangular projection
  `(a − b/2, √3/2 b)`; the 60° stable keeps the triangular shape; the 30°/15° bases are the
  sheared nets. The 15° has no square layer; it is the three-rotation shear.
- **No saved rotation table.** The copies are calculated at draw time from the matrices; the
  page prints the net matrix over its divisor.
- **The 20-copy 15° arc is open by arithmetic.** Twenty copies at 15° cover 300°; 24 copies
  would close the 360°. The page draws the 20 asked for.

## Rules, each with a check

- [x] 60° gives six equal copies, whole-number, closed. Check: `mixed.test.ts`.
- [x] 30° is the sheared `90° − 30E − 30C` base, twelve equal-size copies, the base whole.
  Check: `mixed.test.ts` (the base, the equal chords).
- [x] 15° is the sheared `90° − 45° − 30°` base, twenty equal-size copies; 20 × 15° = 300° is
  open, 24 would close. Check: `mixed.test.ts`.
- [x] The page draws 6 paths at 60°, 12 at 30°, 20 at 15°, reads each step and the sheared
  base, with no page error. Check: `check-rotator-mixed.mjs`.
- [x] The individual-curves table has 6, 12 and 20 rows, the letters A–F at 60°, and the S/E
  reverses a copy (the path changes). Check: `check-rotator-mixed.mjs`.
- [x] The experiment is the frozen copy without the table. Check: the same script at
  `/rotator-mixed-exp/` (6 paths, no table rows).
- [x] A regular tile and the tri-arch both keep every copy whole in every step. Check:
  `mixed.test.ts`.
- [x] The page has one `<main>`, the half-inch margin, no self-link. Check:
  `check-pages.mjs /rotator-mixed/`.

## What is not built

- The **24 copies** that would close the 15° arc. The page draws the 20 asked for; 24 is a
  separate choice, not a new similarity.
- A saved mixed record. The page is a static preview; the formula is the record, and a saved
  file would be a derived copy. If the operator wants a plate, the figure can be printed from
  the page at any size.
- The triangular design pass for the ordinary curves. The page reads their integers in the
  triangular basis; a curve designed in `(a, b)` (like `tri-arch-500`) is the exact triangular
  shape, not a reinterpretation.
