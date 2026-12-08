# PROBLEMS — the zeta spiral (`/zeta-spiral/`)

## 1 · The S was missing: the page drew the arrow, not the walk (2026-12-08)

**What was wrong.** The operator: "the s curve is missing". `rationalSpiral` returned
only the arrow's tip at each station — unit vectors on a circle. The figure drew those,
so it showed a loop on the circle with no direction change; the reversal at 2π that the
page's own section explains was not in the picture.

**The fix.** The lib now also accumulates the arrow: `walk`, the step from the origin,
which turns down, reverses at 2π and climbs back. The page draws the walk; `points` stays
for the rational-unit checks.

**The guard.** `tests/js/zeta-spiral.test.ts` still checks the arrow points; the walk is
checked by the figure's reversal mark and by eye.

## 2 · The two zero labels collided (2026-12-08)

**What was wrong.** With the walk drawn, the marks for 14.134725 and 21.02204 sat within
a few pixels of each other at the end of the walk, so "−99.1°" printed over "second
zero, 102.6°".

**The fix.** `mark()` takes the label's own offset; the first zero's label goes left and
down, the second's right and up.

**The guard.** By eye on the rendered figure at 656 px.
