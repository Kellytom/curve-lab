# SPEC — the zeta spiral (`/zeta-spiral/`)

**Status, 2026-12-08:** the walk is drawn and the rating row is on the page.

**The page:** `app/src/pages/zeta-spiral.astro`.
**The maths:** `app/src/lib/zeta-spiral.ts` (`rsTheta`, `rationalSpiral`, `rationalTurn`).
**The test:** `tests/js/zeta-spiral.test.ts`.

## What it is

The Riemann–Siegel theta is the turning clock of the critical line. The page divides
`t ∈ [0, 21.022040]` into steps, replaces each step's true turn by the closest rational
turn `p/q`, and **steps the clock's arrow**: the walk. Every station is a rational point;
the rational turn is a p-triple unit vector; sine and cosine appear only in the theta
function that says how far to turn, never in the construction.

`rationalSpiral` returns both objects: `points`, the arrow's tip at each station (unit
vectors, exact rationals), and `walk`, the arrow's step accumulated from the origin. The
page draws the **walk**, because that is the curve that swings down, reverses at 2π and
climbs back; the arrow tips alone trace a circle and show no direction change.

## Rules, each with a check

- Every walk station is a rational sum of rational unit vectors. Check: the test's
  rational-unit assertions on `points`.
- The turn's error is printed per step and the worst is printed on the figure. Check:
  `turns[].errorDegrees < 1`, and the figure's note.
- The clock's angle at the two zeros is −99.1° and +102.6°. Check: the test's near().
- The figure is labelled inside, at 100% width, with the half-inch margin from the shell.
  Check: `check-pages.mjs /zeta-spiral/`.
- The page carries a rating row (`FigureChoice`, id `zeta-spiral`) because the curve is
  not a registry record and cannot be starred on `/plates/`. Check: the row's save is the
  same `/api/figure-notes` path proved on `/cubic-chains/`.

## Open

- **Is this the S?** The walk is the arrow's path; it turns down, reverses, and climbs,
  but it also loops. If the operator means the zeta curve `Z(t)` plotted against `t`,
  that is a different construction (the partial sum, with each term's cosine replaced by
  a rational rotation) and it is not built.
