# PROBLEMS — the Chebyshev page (`/chebyshev/`)

Every fault this page has had, with the cause, the fix and the guard. The clean
description is `state/SPEC-chebyshev-int.md`.

## 1 · Tick numbers sat under the curves

**What was wrong.** The first render put a number at every whole unit on each axis.
The curves cross the axes, so the numbers were printed through the stroke, and the axis
names collided with the apex of the eye and the top of the cross. The figure rule is
explicit: labels must not overlap the curve or each other.

**The fix.** No numbers on the axes. The axis lines stay (so the scale is visible), the
names `x` and `y` sit at the ends of the axes, and every label carries a light halo
(`paint-order: stroke` with a paper-coloured stroke), so a label that must cross a curve
stays legible. The coordinates that matter are on the marks and in the caption.

**The guard.** By eye, on the page: `node app/scripts/check-pages.mjs /chebyshev/` proves
the page renders, and a screenshot of each figure was read during the build. An overlap
cannot fail a command without measuring text boxes; the halo and the no-ticks rule are
the durable part.

## 2 · The foot, the legend and the note collided

**What was wrong.** The legend, the "sampled" foot and the per-figure note were drawn on
one line at the bottom. With a long foot the note printed over it ("approximate" under
"the four legs at the centre are 90° apart").

**The fix.** Two lines: the legend alone on the lower line, the foot at the bottom left
and the note at the bottom right, both short. The figure component owns the layout, so
every panel obeys it.

**The guard.** The same by-eye check; the component is the one place the layout exists.

## 3 · The cross of T4, T7 was unreadable at half width

**What was wrong.** The first layout put two crosses side by side in a 2-column grid. At
about 320 px each, the nine-crossing, three-loop pair read as a tangle: the shape was
correct and the size was wrong.

**The fix.** The figures are in a gallery at the content width (about 700 px each on a
1400 px window), and the left/right pairs are no longer forced. The clean pair is also
listed first, so a reader sees four arches before four loopy lobes.

**The guard.** By eye; the gallery is a CSS grid with a one-column fallback below 900 px.

## 4 · The mixed-eye prose quoted the leg angle, not the join

**What was wrong.** A sentence said "the smallest corner is 15.3° for T1, T2 with T3, T4",
but 15.3° is the angle between the two legs *as directions*; after the mirror the join at
the shared point is 43.4°. Two different numbers, one word "corner".

**The fix.** The sentence now says the two corners differ and that each figure prints its
own, which is computed from the module. No corner is quoted in prose from a second
calculation.

**The guard.** The figure's note is `angleText(joins[i].angle)` from the module; the prose
never restates it.

## 5 · A correction to the counted record, not a fault

The crossing counts on the page are the same routine `/exp/` uses, and T4, T7 reproduces
the nine crossings and three loops already recorded in `LTMemory-int.md`. T6, T7 gives 15
and T7, T8 gives 19, also as recorded. The test pins all three, so a change to the counter
shows up here as well as on `/exp/`.

## 6 · The bent test's m = 2 case solved the wrong ratio

**What was wrong.** The first bent test (Part II) solved `r = u/v` from `p[n−2]` for every
`m`, but the degree-6 case (`m = 2`, `T2(g) = 2g² − 1`) has a different coefficient pattern.
The control `T2((t + t³/2)/1.5)` came back `neither` with a residual of 0.83, which is exactly
the kind of wrong answer the control exists to catch.

**The fix.** For `m = 2` the ratio is `r = p[4] / (2·p[6])`, not `p[4] / (2·p[2])`. The
control now passes at residual 0, alongside `T3(g)` and `T4(g)`.

**The guard.** `tests/js/chebyshev-catalogue.test.ts` requires every control to pass at
residual 0 before the catalogue zeros are read as an answer. Without the control, the bug
would have read as "0 bent hits" — a false negative that looked like a result.

## 7 · A polyline was almost read as a polynomial

**What was wrong.** `data/curves.json` holds 441 rows and only 213 are polynomial formula
pairs; the rest are polylines, sampled paths and fitted descriptions. A parser that guessed
at them would invent coefficients.

**The fix.** `parseFormula` refuses anything that is not an `x(t) = …; y(t) = …` pair, and the
analysis reports the refusals as a count (228 rows) rather than hiding them in a total.

**The guard.** The parser test pins one polyline to `null`; the report prints both counts.

## 8 · The report and the page can drift

**What was wrong.** A generated markdown report and an HTML twin are two more copies of one
calculation, and two copies drift — the exact fault class the register names.

**The fix.** Both are written by `scripts/chebyshev_analysis.ts` from the same `report`
object the page renders, and `--check` compares both files with a fresh run, ignoring only
the build stamp (register 18: a reproduce check once failed when the minute rolled over).

**The guard.** The last test in `chebyshev-catalogue.test.ts` runs the generator with
`--check`.

## 9 · Arrows were clipped by the figure box

**What was wrong.** The first pull figure sized its box from the curve alone, so an arrow that
reaches past the curve ran out of the viewBox and lost its head.

**The fix.** `draw()` includes every arrow's two ends in the box it measures.

**The guard.** By eye; the figure was read after the change.

## 10 · The curve's ends were drawn as long straight chords

**What was wrong.** The stations were spread evenly in `t`. Near `t = ±1` the curve's speed is
`a² + b²` (51 for T4, T7), so the last chord was 0.4 units long and read as a straight line that
was not the curve.

**The fix.** `draw()` samples evenly in θ and sets `t = cos θ` — the Chebyshev clock. The
stations are then spread along the curve instead of crowding where it is slow.

**The guard.** By eye on the rendered figure; the drawing is still labelled sampled.

## 11 · A function of t squashed into the middle of a square figure

**What was wrong.** The diagonal trace `x + y` was drawn with the shared, single-scale mapping.
Its range (about 4) is twice its domain (2), so the trace filled an eighth of the width and a
spike at the end was all that read.

**The fix.** A chart, not geometry: `app/src/components/ChebStrip.astro` gives the trace its own
x and y scales, a zero line, the two `t` ends and the factorisation below it.

**The guard.** By eye; the two strips are read on the page. The factorisation under each strip is
the module's text, pinned by `chebyshev-balance.test.ts`.

## 12 · The PH identity check dropped terms when the two speeds differed in degree

**What was wrong.** The classification summed the two squared speeds by walking the *first* array, so
when u was shorter than v (m-coarse, wave-coarse, involute-fit) the higher terms of v were dropped.
The PH identity then failed on 3 of 220 curves that are PH.

**The fix.** Sum over the longer of the two arrays. All 220 now pass.

**The guard.** `tests/js/chebyshev-catalogue.test.ts` pins 220 of 220; a shorter speed no longer
truncates the identity.

## 13 · Figures numbered before the section they sit in

**What was wrong.** The derived PH curve (Fig. 46) was built before the ten rule figures, but its
section comes after them, so the numbers ran 46, then 47–56, with 46 appearing last on the page.

**The fix.** The panels are built in reading order: the rules first (46–55), the bent speed (56), the
derived curve last (57).

**The guard.** By eye; the figure numbers were read from the rendered page in order.
