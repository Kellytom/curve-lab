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
| **30°** | the 30° expand `[[2, −1], [1, 1]] / 1` and 30° contract `/ 3` as one pair; repeat 6 | 12, alternating ×√3 and ×1; the pair nets 60° at 1:1 |
| **15°** | two layers: the square 45° pair (8 copies) and the triangular 30° pair (12 copies) | 20; 15 = 45 − 30 |

- **The curve dropdown** holds the seven regularized `-500r` tiles and `tri-arch-500`. Every
  one has whole-number points.
- **The ordinary square curve in the triangular layer** is read as `(a, b)` and drawn with
  `(a − b/2, √3/2 b)`: the triangular drawing of the same integers. The 60° and 30° matrices
  are exact similarities there. The square layer in the 15° display draws the same points in
  the square projection. Each layer is undistorted in its own basis; the curve's shape is a
  property of the basis.
- **No saved rotation table.** The copies are calculated at draw time from the matrices; a
  saved file would be a second copy of the formula and could drift. The page prints the net
  matrix over its divisor for each layer, so the arithmetic is visible.
- **The 30° step is the pair.** A 30° stable does not exist; the expand alone is ×√3, the
  contract alone is ×1/√3 and exact only on its sublattice. The pair is the full 60° at 1:1,
  done in two integer steps; the twelve copies show the alternating sizes.
- **The 15° is two layers.** A single +90° square then −30° expand and −30° contract is the
  shear `[[1, 0], [1, 1]]` (a right angle becomes 45°). The 15° display therefore draws the
  two exact layers together; the two generate the 24-wedge grid.

## Rules, each with a check

- [x] 60° gives six equal copies, whole-number, closed. Check: `mixed.test.ts`.
- [x] 30° gives twelve whole-number copies, the chord alternating √3 and 1, closed after six
  repeats. Check: `mixed.test.ts`.
- [x] 15° gives the square 8 and triangular 12 layers, both whole-number, both closed, and the
  note says 15 = 45 − 30. Check: `mixed.test.ts`.
- [x] The page draws 6 paths at 60°, 12 at 30°, 20 at 15°, reads each step and the two layer
  names, with no page error. Check: `check-rotator-mixed.mjs`.
- [x] A regular tile and the tri-arch both keep every copy whole in every step. Check:
  `mixed.test.ts`.
- [x] The page has one `<main>`, the half-inch margin, no self-link. Check:
  `check-pages.mjs /rotator-mixed/`.

## What is not built

- The 24 **separate** wedges at 15° as 24 copies. The display draws the two exact layers
  (8 + 12) whose angles generate the 24-wedge grid; a 24-copy overlay is a design step, not a
  new similarity.
- A saved mixed record. The page is a static preview; the formula is the record, and a saved
  file would be a derived copy. If the operator wants a plate, the figure can be printed from
  the page at any size.
- The triangular design pass for the ordinary curves. The page reads their integers in the
  triangular basis; a curve designed in `(a, b)` (like `tri-arch-500`) is the exact triangular
  shape, not a reinterpretation.
