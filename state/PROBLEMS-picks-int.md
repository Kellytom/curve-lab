# PROBLEMS — the picks page

Every fault `/picks/` has had: the operator's words, what was actually wrong, the fix
and the guard. The clean description stays in `SPEC-picks-int.md`; this file is the
history, and nothing here is deleted because a later change made it awkward.

## 2026-12-01 — the page explained nothing in pictures

**The ask.** "add illustrations to the picks, detailing and explaining high school level.
use d3js or other standards for graphs, and hand pick our curves to show what you mean."

**What was wrong.** The page was eleven tables and prose written for someone who
already knew what a speed polynomial, an inflection and a Hermite chain are. A reader
without calculus could count the curves but could not see one. Nothing on the page
drew a curve.

**The fix.** Seven figures, drawn at build time in `app/src/lib/picks-figures.ts` with
d3's scales and shapes: the pen, the two speeds and their zeros, the cuts and their
reasons, the pieces, the handles of one span, the four rungs with their real misses,
and the mirror. Four curves are hand-picked to carry the argument: `c-0010` m-arch
(degree 3, the simplest arch), `c-0022` wave3 (a mirror and six pieces), `c-0028`
lace-2-eight-3 (degree 6), and `c-0072` lace-1of12-2x1of3-1 (degree 8, exact only at the
nonic). Every number printed under a panel is read from
`quintic-from-catalogue-report.json`.

**The guard.** `tests/js/picks-figures.test.ts`: the title and uid are inside each
figure, both axes are labelled and ticked, every projected point is inside its plot
frame, y is flipped once, the mirror reflects the curve to 1e-9, and the printed miss
equals the report's value.

## 2026-12-01 — the first build of the figures, and four faults it had

Found while drawing, before the page shipped. Each is now guarded by a test or a
browser check in `tests/js/picks-figures.test.ts` and `app/scripts/check-picks.mjs`.

1. **A cut written as a fraction broke three figures.** The report writes an exact
   cut as `"1/6"`, and `Number("1/6")` is `NaN`, so the sampled curve index became
   `undefined` and the figure threw. Fixed by `cutValue()`, which reads the slash.
   Guard: "a cut written as a fraction is read as a number, not NaN".
2. **The chains were drawn as polygons through their control points.** The page
   joined P0…P5 with straight lines, which draws the control polygon, not the curve.
   Fixed by `bezierPathOf()`, which samples each span before drawing it.
3. **Both speed charts drew their curve in the left box.** The chart's x scale was
   built from 0, not from the panel's left edge, so the right-hand curve sat on top
   of the left one. Fixed by adding the panel offset.
4. **A plotted sequence was a jagged line.** The 11 stations of Fig. P1 were joined
   straight, which is the fault the house rule names ("curves, not jagged lines").
   Fixed by drawing the curve from a dense sample and keeping the 11 dots as stations
   (and by `curveCatmullRom` where a smooth join is asked for).

## 2026-12-01 — the page used two banned names

**The words.** The operator, 2026-11-30: "you are not permitted to use the word ladder
or descent or fold by itself." The page said "The ladder is already in the data", "A
ladder page does not need to invent levels", and "a trimmed plate is folded into its
parent".

**The fix.** "The steps are already in the data", "a page of steps does not need to
invent levels", "a trimmed plate is counted once, as its parent".

**The guard.** No check can catch a banned word on its own; the rule is read on every
edit, and the two AGENTS files carry it.

## 2026-11-30 — the chains table was added to the page

Not a fault: the catalogue build added "The chains to Inkscape". Recorded here because
the page gained a section and the spec's layout order changed with it. The earlier
page, before that section, had no chain data at all.
