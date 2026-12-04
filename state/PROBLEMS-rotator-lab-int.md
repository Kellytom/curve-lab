# PROBLEMS — the rotator lab (`/rotator-lab/`)

Every fault this page has had, in the operator's words where there are any, with the fix and
the guard. The clean description is `state/SPEC-rotator-lab-int.md`.

## 1 · The tiles were not regularized

The operator, 2026-12-03: "the first adjustment we need to make is regularize all the curves. i
thought that had been done. check the work we did to use a 1200 point grid and something like 500
between legs..."

**What was wrong.** The `/lace/` button scaled the control box to 1200, centred the **drawn
curve**, and snapped x to 50 and y to half a row. It never levelled the feet or fixed the chord.
Measured on the seven tiles: only the two wave tiles were level at 500; the others had chords of
623.8, 800.4, 1097.6 and 1396.6, and three had their chord midpoint off 0 (`m-side-wave` by 200,
`knot-loop-6` by 125). The lab's table then showed "legs" that were not equal, which is exactly
what the operator saw.

**The fix.** `app/src/lib/regularize.ts` writes the similarity without trigonometry: with the
chord `d = E − S`, `L2 = d·d` and midpoint `m`, `q = p − m`, `x' = (500/L2)(dx·qx + dy·qy)`,
`y' = (500/L2)(−dy·qx + dx·qy)`. It sends S to `(−250, 0)` and E to `(250, 0)` exactly, snaps
to 50, and forces the two ends to the exact targets. Seven `-500r` tiles were saved through
`/api/nonic-lab`; each keeps `params.nonic.original`, `params.nonic.regular` (chord, angle,
matrix, leg, grid, snap move), and an **identity** `transform` — the rotation is provenance,
not a display turn.

**Guard.** `tests/js/regularize.test.ts` checks the feet, the 500 chord, the 50 grid, the kept
original and the recorded matrix; `scripts/lace_list.py` prefers a `-500r` tile.

**Still unfinished.** The 12 × 12 control-point redesign, which redefines the curves rather
than transforming them. The operator: "that is unfinished but we can start on the rotator code
with what we have."

## 2 · Two elements shared the id `rot-repeats`

Found while adding the repeats menu: the new `<select>` and the readout `<span>` were both
`id="rot-repeats"`. `getElementById` returned the select, so the readout wrote into the menu and
the browser check waited on an element with no text.

**Fix.** The select is `rot-repeat-count`; the readout keeps `rot-repeats`.
**Guard.** `check-rotator-lab.mjs` reads the menu and the readout by their separate ids.

## 3 · The face control did nothing

The first table stored the desired face but the drawing never changed with it; only the S/E
checkbox moved the curve.

**Fix.** Choosing a face measures the curve and sets the reverse so the curve matches; the
readout still prints the measured face beside the asked one, so a manual override is visible.
**Guard.** The readout (`#rot-facing`) names a mismatch; the browser check exercises the table.

## 4 · The 45° repeat count was described one step too high

The first note said eight 45° **copies** are ×16. Eight copies are `(√2)^7 = 8√2 ≈ 11.31`; eight
**turns** are ×16.

**Fix.** The page says each copy is √2 larger and states the ratio it measured; the old
single-turn note is corrected in `chain.test.ts`.
**Guard.** `chain.test.ts` asserts `8√2` for eight copies and `16` for nine.

## 5 · The table listed the unit, not the eight curves of the ring

The operator, 2026-12-03: "the list called 'The chain' should have 8 curves listed. the reason
for now is so that i can change each curve from left to right or vv. but all the variables are
important. The base name like wave3 balance can be set automatically at the beginning but
manually changed by the user."

**What was wrong.** The table held the two-row unit (A, B) that the page repeated four times,
so the six repeated curves could not be touched. The name was the tile's name, not an editable
field.

**The fix.** The table opens with eight rows, A–H, the whole ring; each row has a name box
prefilled from the tile and editable. The 8-row walk nets 0° at ×1 and ends at the origin, so
the default closes in one repeat.

**Guard.** `check-rotator-lab.mjs` counts eight rows, the letters A–H, eight paths and one
repeat; the name boxes are in the table.

## 6 · The triangle display distorted the curves

The operator, 2026-12-04: "is there any way to make 'Triangle holds 30° and 60° in Eisenstein
coordinates (a, b); its turns are exact whole numbers' so that the curves are not distorted?"

**What was wrong.** The triangle tab read a **square** tile's `(x, y)` as `(a, b)`. The two
lattices have different metrics, so the same numbers are a different curve; the projection then
looked like a distortion. The exact 30°/60° turns were real, but the curves were not triangular.

**The fix.** The triangle tab has its own tile set designed in `(a, b)`. The first is
`c-0001d tri-arch-500`: the screen control points are a symmetric arch, and the stored points
are `a = x + b/2`, so they are whole Eisenstein coordinates. The drawing applies
`(a, b) → (a − b/2, √3/2 b)`, the triangular isometry. No square tile is reinterpreted. The
chain nets −120° and closes in three repeats.

**Guard.** `check-rotator-lab.mjs` switches to the triangle and reads 8 rows, 24 paths, 3
repeats, −120°, closed. The page names the curve `tri-arch-500`, not a square tile.

## 7 · Open was treated as the failure case

The operator, 2026-12-03: "dont worry if they dont close... that is a serious option, and just
has to be indicated." The first version drew one copy for an open chain and made "closed" sound
like the only success.

**Fix.** A `repeats` menu (auto, 1–12) draws any number of repeats; the readout, the figure title
and the saved record say **open** with the net turn and scale. `closed` means the drawn repeats
form a ring, not that the chain could never close.
**Guard.** `check-rotator-lab.mjs` makes the chain open, reads "open", draws three repeats and
counts nine paths.
