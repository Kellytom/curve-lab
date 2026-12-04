# PROBLEMS — the mixed rotation lab (`/rotator-mixed/`)

Every fault this page has had, with the fix and the guard. The clean description is
`state/SPEC-rotator-mixed-int.md`.

## 1 · The 30°/15° copies collapsed into a spirograph

The operator, 2026-12-04: "the other two dropdowns show a collapsed figure like a spirograph...
we need the curves to make a border for text... make sure the curves are end to end, rotated 30
or 15 degrees, not the acute angle they are now." And: "in other words 150 or 165 degrees."

**What was wrong.** The live 30°/15° used the sheared bases (`90° − 30E − 30C`, `90° − 45° −
30°`) copied by rotation about the origin. That is an equal-size spirograph, not a border; the
curves were not joined.

**The fix.** The live page uses the **chain**: the 60° stable (6, joins 120°), the 30° expand +
contract pair (12, joins 150°, sizes alternating), and the 15° square 45° + triangular 30°
layers (8 + 12, joins 135°/150°, the 15° is the layer difference). Every copy's end meets the
next copy's start. The **individual-curves table** lists the copies. The sheared versions are
frozen at `/rotator-mixed-exp/` for later.
**Guard.** `mixed.test.ts` checks the end-to-end joins, the 6/12/20 counts and the sizes;
`check-rotator-mixed.mjs` reads the 6/12/20 paths, the table and the frozen experiment.

## 2 · The individual curves were not listed

The operator: "add the individual curves as you did for /rotator-lab." The page had one curve
selected from a dropdown and no per-copy list.

**The fix.** The live page has the table: one row per copy with the letter, layer/base, editable
name, measured face, copy angle, size and S/E. The frozen experiment has no table.
**Guard.** `check-rotator-mixed.mjs` counts the rows and the letters, checks the S/E path
change, and checks the experiment has no table.

## 3 · The frozen shears

The 30° net `[[1, 0], [1, 1]]` and the 15° net `[[2, 0], [1, 3]]` are shears, not
similarities; their copies are the same size but the shape is sheared. That is the experiment's
subject, not the live border. The live page says which is which.
