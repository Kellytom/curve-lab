# PROBLEMS — the mixed rotation lab (`/rotator-mixed/`)

Every fault this page has had, with the fix and the guard. The clean description is
`state/SPEC-rotator-mixed-int.md`.

## 1 · The 30°/15° copies alternated in size

The operator, 2026-12-04: "some of the curves (half) were smaller... i see what happened...
the sheared curves will be the same size."

**What was wrong.** The first 30° step was the 30° expand + 30° contract pair, which nets 60°
at 1:1; the twelve copies thus alternated ×√3 and ×1. The 15° was the two-layer 8 + 12. Both
were exact, but the operator's Fig. M1 wants one sheared base and **equal-size** copies.

**The fix.** The 30° step is `90° − 30E − 30C` = the shear `[[1, 0], [1, 1]]` at 1:1; the
base is sheared once and copied at 30° intervals. The 15° step is `90° − 45° − 30°` = the
shear `[[2, 0], [1, 3]]` at ×√6; the base is sheared once and copied at 15° intervals. The
base points stay whole; the copies are equal-size screen rotations.
**Guard.** `mixed.test.ts` checks the base, the equal chords and the 20/12 counts;
`check-rotator-mixed.mjs` reads 12 and 20 paths.

## 2 · Twenty copies at 15° do not close

20 × 15° = 300°, so the 20-copy arc is open; 24 copies would close the 360°. The operator asked
for 20; the page draws the 20 and says so. **Guard:** the spec and the title; the 24 is a
separate choice.

## 3 · The shears are accepted, the bases are not "undistorted" originals

The 30° net `[[1, 0], [1, 1]]` and the 15° net `[[2, 0], [1, 3]]` are shears, not
similarities. The operator's "sheared curves" is the accepted design: the base is sheared once,
and the copies are equal size. The 60° step is the triangular stable and keeps the triangular
shape. The page says which is which. **Guard:** the page's lede and notes; `mixed.test.ts`.

## 4 · The individual curves were not listed

The operator, 2026-12-04: "go back to /rotator-mixed/ and add the individual curves as you did
for /rotator-lab." The page had one curve selected from a dropdown and no per-copy list.

**The fix.** The live `/rotator-mixed/` has the **individual-curves table**: one row per copy
(6/12/20), with the letter, base curve, editable name, measured face, copy angle, step size and
S/E reverse. Reversing a copy redraws it. The frozen `/rotator-mixed-exp/` keeps the old single
preview.
**Guard.** `check-rotator-mixed.mjs` counts the rows, the letters A–F, the ×√6 size and the S/E
path change, and checks the experiment has no table.
