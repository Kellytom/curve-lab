# DESIGN-int — decisions already taken, and why

Read before changing a control, a page or an ordering. Each line is a decision,
the reason it was made, and its status. **Settled** means do not re-open it
without the operator saying so in words. **Open** means it is a live question.

Dates are the day the decision was made. Where the operator asked for it, the
entry says so.

## Speed numbers (the boxes and their sliders)

- **Two sliders per speed number: mantissa and decade.** Settled 2026-11-14, by
  the operator. The mantissa slider (red) sets the size 0–10, the decade slider
  (blue, 64 px) sets the power of ten −2…6. Reason: large numbers are quick to
  reach; the mantissa alone cannot get to 1000 or 0.01 without the buttons.
  Twenty-four sliders at degree 11 is correct, not a bug.
- **The sign lives in the number box, not the slider.** The slider carries size
  only; the `−` button flips the sign. Reason: a slider through zero would make
  zero sit in the middle, which reads as "set to middle" when the value is
  nothing.
- **Scale buttons stay beside the sliders** (`√2`, `×1.1`, `e`, `×1`, `×10`,
  `×100`). Reason: the decade slider is coarse; these are the exact snaps.
- **The power labels follow the step, written as fractions.** At step ½ the six
  boxes read `t^0`, `t^1/2`, `t`, `t^3/2`, `t^2`, `t^5/2`; at step ⅓ they read
  `t^0`, `t^1/3`, `t^2/3`, `t`, `t^4/3`, `t^5/3`. The worked formula under the
  page and the closing line use the same names. Reason: a box labelled `t^2`
  that carries `t^1` is a lie. Fractions, not decimals, so `t^5/2` never becomes
  the rounded `t^2.5`. Settled 2026-11-14.
- **The exponent step is a slider with named buttons** on the experimental page
  only: 1, ½, ⅓, ¼, plus any value between (0.75 gives `t^0.75`, `t^1.5`,
  `t^2.25`). Settled 2026-11-14.

## The roots panel and the ruler

- **A flat spot is a root.** The wording on the page and in this repo: a root of
  the y speed is where the stroke runs horizontal. Settled.
- **Mirror is on by default.** One click at `1/9` places `1/9` and `8/9`.
  Reason: symmetry has to be put in on purpose; a random row almost never has
  it. Settled.
- **Dots stack for multiplicity.** Three dots at `1/2` is the triple flat, which
  is what makes the long flat middle. Settled.
- **Click the line to add; click a dot to remove that copy; shift-click clears
  the stack.** Settled 2026-11-14, by the operator ("click on the dot again and
  it disappears"). Dots sit clear of the line so the line stays clickable.
- **`fill the numbers` multiplies the roots out** and picks the rung that fits
  (five spots → degree 11, six → degree 13). Reason: the row is the polynomial
  the spots multiply to; nobody should type it by hand.
- **A fractional bow scales both rows** by its denominator, and the status line
  says so. Reason: a common scale leaves the shape alone and keeps every number
  whole.
- **Ruler positions are fractions with denominators 2, 3, 4, 5, 6, 7, 8, 9, 10
  and 12**, mirrored about `1/2`. Settled.
- **Sliders for `copies at 1/2` (0–6) and `bow` (−4…4)** sit under the ruler.
  Settled 2026-11-14.

## Pages

- **`ph-nth-sandbox.html`** — part 1: the degree ladder, a gallery of the seeds
  and whatever the finder wrote.
- **`ph-nth-sandbox-2.html`** — part 2: the **Knotlike curves** section first,
  then everything else.
- **`ph-nth-sandbox-exp.html`** — experimental, **no gallery at all**, exponent
  step defaults to ½. Reason: a curve under test must not sit among the ones we
  keep. Settled 2026-11-14, by the operator.
- **The knotlike section leads with the operator's six pasted curves**
  (`wave3`, `knot`, `bud`, `knot-2`, `wave5`, `hersheys copy`), tagged _yours_,
  then the finds tagged _found_. Reason: the finds are compared against them,
  not instead of them. Settled 2026-11-14.
- **Order inside the finds: most meetings with the partner copy first, then the
  cheapest grid, then the lowest bend.** Reason: meetings is the knot measure;
  among equals the cheap grid is the better curve. Settled 2026-11-14.
- **Moves are stored by name in the generator**, never by hand-editing the page:
  `DEMOTE`/`AFTER` for the block below figure 42, `MOVES` for single moves. A
  render-time sort used to undo them; there is none now — the order the page
  shows is the order the generator wrote.

## Fractional exponents (the experimental page)

- **The ladder runs to 30 numbers per axis** (speed degree 14, position degree
  29) and the experimental page opens there, so step ½ reaches `t^7` — fifteen
  rows instead of six. Reason: halving the step halves the top power, so double
  the rows to get back to it. Settled 2026-11-14, by the operator.
- **No grid and no inflection count off whole powers.** The page prints
  `grid n/a` and `inflections n/a`. Reason: a fractional exponent has no integer
  grid and no polynomial Wronskian, so those numbers do not exist. Settled
  2026-11-14.
- **Bend, closest and openness are measured from the curve** when the step is
  not 1.
- **Negative `t` uses the odd extension** `sign(t) |t|^(k·step)`, and the readout
  says so in words. Reason: a fractional power of a negative number is complex;
  this is a declared choice, not a silent one.
- **Mirror symmetry holds only at step 1.** Measured: mirror gap 0.0000 at step
  1, 0.42 at ½, 0.41 at ⅓, as a share of the curve's size. Reason: the speed is
  a polynomial in `t^s`, and mirroring `u` about ½ is the same as mirroring `t`
  about ½ only when `s = 1`. Do not promise balanced knots at fractional steps.
- **A fractional step cannot be symmetric at all, not merely less so.** Measured
  over 569 random rows at steps 1, ½, ¾, 3/2 and 2: not one came within 1e-3 of
  its own mirror or half turn. The reason is arithmetic, not sampling: symmetry
  needs the parameter point `t = 2^(-1/s)`, which is irrational for every
  rational step except 1. So half powers are for _new shapes_, never for
  balanced knots. Settled by measurement 2026-11-14.
- **The x row may carry its own mirrored roots.** This is the axis that adds
  loops while keeping the mirror exact: both rows are mirrored, so the curve
  stays symmetric. It produced knots with 20 meetings where the best earlier
  family reached 16, so it is the preferred way to widen the search.

## High-order tail terms loosen the knot

The low powers set the knot; a small tail at the top powers (measured on the
operator's find: `t^11` to `t^14`, coefficients of order one) opens it up and
costs the mirror.

| tail scale   | crossings | knot share | mirror gap |
| ------------ | --------- | ---------- | ---------- |
| 0 (the lace) | 13        | 4%         | 0.00       |
| 0.5          | 8         | 9%         | 0.28       |
| 1 (the find) | 8         | 19%        | 0.51       |
| 2            | 7         | **43%**    | 0.55       |
| 4            | 5         | 3%         | 0.16       |
| 8            | 4         | 1%         | 0.44       |

So: doubling the tail takes the knot from 19% to 43%; quadrupling it destroys the
crossings instead of loosening them. The symmetry is gone from the first step —
that is the point of the axis, and it is the only lever found so far that makes a
knot bigger without flattening the whole figure. The find is kept as
`loose-knot-tail14` in the knotlike section.

## Tweaks that keep the mirror

A row is even or odd about t = 1/2, and a tweak keeps the mirror only if it has
the same parity as the row it touches. Measured on the operator's curve: x is
even (reads the same from the far end), y is odd (reads as its own negative).

Patterns that hold the mirror, as additions at the given powers, times a size:

| row      | powers     | numbers        |
| -------- | ---------- | -------------- |
| x (even) | t1, t2     | -1, +1         |
| x (even) | t2, t3, t4 | +1, -2, +1     |
| x (even) | t3 … t6    | +1, -3, +3, -1 |
| y (odd)  | t1, t2, t3 | -1, +3, -2     |
| y (odd)  | t2 … t5    | -1, +4, -5, +2 |

The operator's own habit — +0.1 on one power, −0.1 on the next — is the first
row: it works because the two changes cancel when the row is read backwards.

Multiplying a whole row by `1 + size(t − t²)` also holds the mirror, and it is the
stronger lever (crossings 13 → 19 at size 0.2). Two traps, both hit and fixed:
the product is two powers longer than the row — trimming it to the old length
drops the terms that balance the change, which is exactly the lopsided curve; and
it must be done in powers, not in boxes, because at step 1/2 a box is half a
power and the factor would centre at t = 1/4.

The experimental page carries these as buttons; the primary curve redraws at once
and `window.phNthSymmetry()` reports the mirror gap, which is 0.0000 for every
pattern above at steps 1 and 1/2.

## What a tweak costs in grid

The tweak sizes are fractions, and the fraction decides the integer grid the curve
needs. Measured on the operator's curve at step 1, adding `x: t1,t2`:

| size    | grid after                             | factor |
| ------- | -------------------------------------- | ------ |
| 1       | 6,930                                  | ×2     |
| 1/4     | 22,176                                 | ×6.4   |
| 1/2     | 27,720                                 | ×8     |
| 1/8     | (cheaper than 1/4 in every case tried) | —      |
| **1/3** | **86,625,000,000,000**                 | ruined |

1/3 is not an arithmetic limit but a machine one: a third cannot be written
exactly in binary, so every coefficient becomes a long decimal and the grid
explodes. **Only halves, quarters, eighths and whole numbers are offered**, and
the page says why. The multiply by `1 + size(t − t²)` is the most expensive
(1/2 took the grid to 5,765,760) because the factor is used twice.

The status line reports the grid after every tweak, so the cost is visible rather
than discovered later.

## A tweak is a share of the coefficient, not an absolute step

An absolute size changes every coefficient by the same amount. A share takes a
fraction of the coefficient itself, which keeps a mirrored pair balanced: the pair
has equal magnitude, so a quarter of 16 moves both ends by 4.

Measured on the default curve at step 1, adding `x: t1, t2`:

| share of the 16 pair | tweak  | x becomes  | grid    |
| -------------------- | ------ | ---------- | ------- |
| 1/16                 | +1     | 3, -17, 17 | 6,930   |
| 1/8                  | +2     | 3, -18, 18 | 3,465   |
| **1/4**              | **+4** | 3, -20, 20 | **693** |
| 1/2                  | +8     | 3, -24, 24 | 3,465   |

All keep the mirror exact. The grid is a least common multiple over the whole
position polynomial, so a share can lower it — 1/4 made the curve five times
cheaper — as well as raise it, which 1/16 did. That is the operator's gcd
instinct confirmed: the numbers have to be read together, not one at a time.

The panel offers both levers, an absolute fraction and a share of the x pair, and
the status reports the grid after every tweak.

## A rung hides numbers, it never deletes them

Moving to a lower degree keeps every coefficient above the new rung in a stash and
shows zeros in the new boxes; moving back restores them. Measured: a value of 777
in the top box at degree 29 survives degree 11 and returns on the way up. The rule
is the same everywhere in this project: a view may hide data, never destroy it.

## Half powers: a dial, not a field

Probed 2026-11-14 with `scripts/half_probe.py`; three answers, all measured.

1. **They are not a place to look for knots.** Of 400 random half-power rows, none
   had five or more crossings with a sane aspect. A half-power row is a polynomial
   in `sqrt(t)`, and its geometry collapses toward a flat band: the same numbers that
   give 38% knot at step 1 give 1% at step 1/2, with the legs at 86%.
2. **One half-power term is a useful asymmetry dial.** On a curve with six
   crossings, a value of 1 at `t^1/2` gave **nine** crossings, knot 22%, bend 2.86 —
   unbalanced (mirror gap 0.245) but knottier. At 4 it collapsed to two crossings.
   So: one or two terms in the odd boxes changes the shape deliberately; it is not
   where a search would start.
3. **The balanced tweak patterns are step-safe.** At step 1/2 they land on the
   whole-power boxes (the panel maps powers, not boxes), so the mirror stays exact:
   measured gap 0.0000 with the x pattern, the y pattern, and both, and the knot
   moves 38% → 40%, 41%, 34%. Used on an _odd_ box instead they break the mirror,
   which is the dial above.

**Consequence for the Bezier step:** a half-power row has no polynomial
parameterisation in `t`, so it cannot be span-fitted exactly the way a whole-power
row can. It would have to be sampled and fitted — labelled fitted, never exact. That
is the reason to treat half powers as an experiment on a single curve rather than a
family to catalogue.

## Trigonometry: irrational values are a red flag — 2026-11-18

- **Ratios come from 2, 3, 4 and 5.** The operator's standing assumption
  (2026-11-18): weights, amplitudes and turns use `1, 1/2, 1/3, 1/4, 1/5` and
  integer rates, and tilts use the `3-4-5` triple. Measured: a mobile on those
  keeps grids of **5, 10, 15, 50**. A `5-12-13` tilt adds a 13 and an `8-15-17`
  adds a 17 — exact, but the grid jumps to 4250 and 13260, which is no longer
  simple. Treat a denominator above 5 as a red flag of the same kind as a
  `cos`: allowed if a reason is written down, not by accident.

Settled by the operator: "I don't mind trig that uses rational fractions like 3/4
or 7/24 but we have to stay on the integer grid, and once you go irrational it is
pretty hard to get back to rational."

- **The object is the ratio, never the angle.** `cos θ`, `sin θ` for a general
  angle are irrational, so any point built from them leaves the integer grid and
  cannot come back. What is allowed is a **rational point of the circle**: a
  `p`-triple such as `3-4-5` or `7-24-25`, or equivalently the rational
  parametrisation

      cos θ = (1 − t²)/(1 + t²),   sin θ = 2t/(1 + t²),   t = 7/24

  which gives `(527/625, 336/625)` — exact fractions, on the grid at 625.
- **A curve drawn by sampling `cos`/`sin` is a drawing, not the curve.** The
  roses on `/finder` were sampled that way; the algebra has an exact rational
  form, but the picture does not, and the caption must say "sampled" until it is
  rebuilt from rational points.
- **Trig is not impossible, it is a red flag.** A `sin`/`cos` in a generator is
  the signal to ask: can this be written with `t = tan(θ/2)` and a rational `t`?
  If yes, rewrite it. If no, label the figure sampled and do not claim exactness.
- **The same rule covers every rotation.** A rotation matrix with `cos θ` is the
  same red flag; a rotation by a `p`-triple, `(3/5, 4/5)`, is exact on the grid.
  The repo already has the machinery: `curve_lab/pyth_cubic.py` and the
  `pythagorean-spiral` turn lattice.

## Rotations are Gaussian rationals — 2026-11-18

- **The operation is multiplication by a Gaussian rational** `(a + bi)` with `a, b`
  rational; a rotation needs unit length, `a² + b² = 1`, so every rational rotation
  is a **Pythagorean triple** (`3-4-5`, `5-12-13`, `8-15-17`). The repo already
  uses these in `curve_lab/pyth_cubic.py` and the spiral turn lattice.
- **For a PH curve the speed turns by half the angle.** Rotating a vertical-mirror
  curve by `θ` multiplies its speed by `e^{iθ/2}`, so the rows stay rational only
  when `tan(θ/2)` is rational. `θ` from a p-triple satisfies this: `3-4-5` gives
  `tan(θ/2) = 1/2`, and multiplying the rows by the common factor `√5` makes them
  whole. `45°` gives `tan 22.5° = √2 − 1`, irrational, so **no rational rows exist**
  and no exact `y = x` PH curve can be written.
- **What is reachable:** mirror axes of slope `−3/4`, `−4/3`, `−15/8`, `−12/5` …
  from `q = 1/2, 1/3, 1/4, 1/5`. What is not: `y = x`, `y = −x`, and any axis whose
  half-angle is not Pythagorean.
- **The sandbox shows the family** under "Rational rotation: a mirror you can turn"
  on `ph-nth-sandbox-exp.html`, one panel per `q`, with the 45° attempt drawn from
  floats and labelled not exact.
- **A turn is saved as a new curve, never over the old one** — 2026-11-18, by the
  author. The name takes the postfix `-rotpofr`, where `p/r` is the tangent of
  half the turn: `-rot3of4`. A slash cannot appear in a name because it is the
  path separator; `of` matches the existing `lace-1of8-1of3-3` style.
- **The whole-row turn also scales the curve by `r² + p²`.** Multiplying the
  speed by `(r + i p)` turns the position by `2·atan(p/r)` and scales it by
  `r² + p²` (5 for `q = 1/2`). This is arithmetic, not a defect: no whole-number
  rows give a pure turn. The HUD says the scale in the same line as the turn.

## Optical versus real (matters for the Bezier conversion)

Some controls move the camera and leave the numbers alone. Others change the
numbers. Only the second kind may be exported.

**Optical — the rows are untouched, so these must never reach an export:**
`zoom`, `focus the knot`, `show only the knot` (the `t from` / `t to` window),
`rotate -45`, `hide the grey curve`, `rails`, `character offsets`, the terminals.

**Real — these rewrite the rows:**
the flat spots and the fill buttons, `copies at 1/2`, `bow`, the exponent step,
typing in any box, and `rebuild without the legs`.

Rule for the Bezier step: read `terms` from the record and convert those. Never
convert what the plot shows, because the window can crop the stroke and the
zoom changes nothing at all. If a curve with no legs is wanted, it must come from
`rebuild without the legs` (exact, checked against a Python reference to the
integer) or from different flat spots — not from the window.

Measured note: on the curves tried, the self-crossings run across nearly the
whole `t` range (for example t 0.081 to 0.919), so no shorter exact span holds
them and the rebuild honestly reports the whole curve. Legs are shortened by
moving the flat spots, not by cutting `t`.

## Images: the "no image input" rule was false

Corrected 2026-11-17, by the operator: "it is not true whatever it is".

- **The engine reads images.** Commit `3558a3e` (2026-11-04) recorded that one
  PNG read fails every later turn; what actually failed were very large files.
  The rule was deprecated in `AGENTS.md` on 2026-11-16 but survived in
  `/fhandon` and `state/READING-int.md`, so a command kept telling sessions not
  to look at a figure that had been readable for days.
- **Every copy is gone**, and the limit is 450 KB and 3000 px on the long side,
  downscaled only when a limit is actually broken. A figure is still best judged
  by printed numbers or the DOM; looking at it is allowed, not required.

## Context: no budget, the operator decides

Settled 2026-11-17, by the operator: "take out all constraints about context
budget... the problem was chrome not opencode."

- **Every instruction that constrained context use is removed**: no budget line
  before a task, no percentage, no minute count, no metric pasted into a handoff.
- **The 2026-11-16 meter measured the wrong thing.** It reported OpenCode's
  share, but the pressure was Chrome holding memory on an 8 GB machine. Retiring
  the meter without retiring the budget kept a constraint with no measurement
  behind it.
- **The operator monitors and decides how long a session runs**, and may ask for
  several actions in one session. The agent reports each action as it lands.
- **What survives is honesty, not memory**: never report a narrowed result as
  complete, and "complete" needs a diff or a test.

## Self-crossings: crossing pairs, not meeting points

Settled 2026-11-16, after the page and the record disagreed on
`lace-1of10-1of5-3` (page 5, record 4).

- **The number is a count of crossing pairs**: two parameters `t1 < t2` where the
  stroke passes through the same place. It is scale-free, and it is what the
  galleries sort by and the page prints.
- **Three passes through one point are three pairs.** That curve has 5 pairs at
  3 places, one of them a triple point. If a reader needs places, say _meeting
  points_; never call both "crossings".
- **The stored numbers were stale.** The galleries' `self` values were written
  before the parameter-pair dedupe replaced the distance dedupe, and nothing
  recomputed them: 100 numbers across seven files were wrong. `scripts/crossing_audit.py`
  recomputes them, `--write` puts them back, and `tests/test_crossings.py` keeps
  them honest. Reason: a displayed number that no current routine produces is
  the fault class the 2026-11-16 review named.

## Saved curves: a read that fails must never become a write

Settled 2026-11-16, after the operator's saved buttons were emptied twice and the
operator asked "how can you lose all those curves when we werent even touching
that code".

- **A failed read is not an empty list.** `readSaved()` says whether it read; a
  save refuses to treat a damaged value as nothing. Reason: the old code did
  `saved()` (which returned `[]` on any parse error), filtered it, pushed one
  curve, and wrote — one save deleted every other curve.
- **Every write keeps the previous value.** `ph-nth-curves-backup` holds the list
  as it was before the write, and `ph-nth-curves-mirror` holds the list as it is
  now. Reason: the damage is noticed a session later, so there has to be a value
  to go back to without a browser profile.
- **A damaged value is repaired on load**, from the backup, then the mirror.
  Only a browser that has never held a list is seeded.
- **The repository keeps a list: `workbench/operator-list.json`**, written by
  `scripts/operator_list.py` from the stored records. The page seeds a browser
  with no list from it, and `restore a list` reads any export back in.
  `tests/test_operator_list.py` keeps it current and complete.
- **The check is `scripts/check-saved.mjs`**, six browser checks, because a
  storage rule cannot be proven from the Python suite alone.

## One exact numeric core, and the page reading it

Settled 2026-11-16, from the senior review's first item ("the numeric core
exists three times and disagrees with itself").

- **`curve_lab/measure.py` is the only exact implementation** of grid, bend,
  arc, inflections and closest. `scripts/ph_quintic_metrics.py` is now a facade
  over it, keeping the names a dozen scripts import. Reason: two
  implementations agreed on 74 curves and disagreed on the seventy-fifth —
  `loop-13-15-17-mid-1`, exact grid 36, page 5,148 — and a third copy would
  have found a seventy-sixth.
- **The disagreement is a double limit, not a coding slip.** The page scales a
  row to whole numbers and squares it; a coefficient of 1.03e8 squares to
  1.06e16, past 9.0e15 where a double stops counting by ones. No amount of
  care in the JavaScript fixes that; the exact answer has to be carried.
- **A stored curve's numbers come from its record.** The record now holds the
  exact grid and bend, and the page prints them, labelled "(exact, from the
  record)", while the loaded rows are still untouched. The first edit returns
  the page to its own arithmetic, which is honest for a curve being made.
  Reason: the page must not claim an exactness it does not have, and a record
  must not be re-derived by a viewer.
- **`scripts/exact_numbers.py` audits every record against the core**, and
  `--write` puts the exact number back. `tests/test_exact_numbers.py` runs the
  audit in the suite, so a wrong number is a red test, not a curve that looks
  different from its figure.

## Exact form before cubics — 2026-11-17

Settled 2026-11-17, by the operator: "i am trying to avoid cubic beziers until
later... that is the last step before transfer to inkscape and glyphs 4".

- **The working representation is exact polynomial data** — the speed pair, the
  position polynomials, or a ratio of two polynomials. A cubic Bézier chain is
  the **export step** (PLAN S5), not the form the work is reasoned in. A card
  may print a cubic fit's measured miss as a number; it does not draw the cubic
  chain.
- **A PH curve's offset is exact and rational**: `O = C + d·(−y', x')/σ`, with
  `σ = u² + v²` a polynomial. `curve_lab/ph_offset.py` implements it in
  `Fraction`; there is no Bézier control data and no weight in the card.
- **Measured on `integer-105`** (`u = 2 − 5t + 6t²`, `v = 4 − 20t + 20t² − 2t³`):
  pitch 105, and at 105 the curve has exactly **two** lattice points, the ends.
  The first interior hit is the midpoint at **t = 1/2, grid 3360** — 32 times
  the pitch. The next stations are 25,515 (t = 1/3), 76,545 (t = 2/3), 143,360
  (t = 3/4) and so on, one at a time.
- **A rail hits the lattice only when d is chosen for the hit.** At
  d = 41/1120 the rail's first hit is the same grid 3360, at the same t; at
  d = 3/100 it is 688,800. The reason is arithmetic: the unit normal at the
  station is (40/41, −9/41), so d must carry the factor 41. A branch is its own
  curve, not a parallel offset, so it can be built on the lattice independently
  — the rails are the only side curves whose hits are dictated by the parent.
- **A station is not a mirror line.** The midpoint station translates to
  (0, 4130) on grid 3360, and the two rails land at (120, 4103) and
  (−120, 4157). But the curve is not symmetric (half-turn gap 37% of its size,
  vertical-mirror gap 49%), the tangent at the station is 12.7° off vertical,
  the inflection is at t = 0.5051, and x = 0 meets the curve four times. A true
  mirror axis needs a symmetric curve: the Pythagorean integer cubic family is
  half-turn symmetric with its midpoint at (c, 0) on scale 1, but it is not PH,
  so its rail is fitted. A symmetric PH curve is the third option.
- **A symmetric PH candidate was found** (2026-11-17, **not adopted**):
  `u = 1`, `v = (2t − 1)²`. Both speeds are even about 1/2, so the curve is a
  half turn about its midpoint (2/5, 1/3), the tangent there is exactly
  horizontal, and the vertical line through it crosses the curve once. Grid 15
  puts the station at (6, 5); one shift by −2/5 puts it at (0, 5); both rails at
  d = 1/15 land at (0, 6) and (0, 4) on the same grid; the + rail's first
  interior hit is grid 5. It is the first curve here with both an exact rail and
  a mirror station, and it changes the primary curve, so the choice is the
  operator's.

## Browser JS, Node as a tool — 2026-11-17

Settled 2026-11-17, by the operator: the page layer should be JS, but "dont get
too dependent on node except for good reason (the code is already debugged)".

- **Live page maths is JS**, in small self-contained modules that load as a
  plain script or through `require`; no bundler, under 200 lines each.
- **Node is a verification tool**, not a build dependency: it runs the browser
  modules' tests and the Playwright page checks. No generator moves to Node to
  be Node.
- **Python stays where it is debugged** — the engine, the records, the audits,
  the generators that write static cards. A calculation moves only when a page
  must compute it live, and then the Python twin is deleted in the same commit.
- **One number, one source**: a live number from the JS module, a stored number
  from the record. No third implementation.
- **No floats on an exact path**; the 1e16 case (`loop-13-15-17-mid-1`) is the
  mandatory test when a grid or crossing function moves.
- The first slice: `exact.js`, `poly_exact.js`, `ph_offset.js`, pinned to the
  Python numbers by `tests/js/ph_offset.test.js`; `scripts/test.py` runs
  `node --test`; `scripts/code_count.sh` prints the language split at handoff.
  The full plan and order is `state/PORT-int.md`.

## Book plates — 2026-11-17

The short-term deliverable: PNG plates for a book, SVGs kept beside them for the
later Inkscape step. The operator's rules, in their words: **white background,
no text on the image, clipped to the edge of the curve**, a plain gallery with
no input fields.

- **This overrides the figure-label rule for these plates.** A book plate has no
  title, axes or legend inside the image; the gallery and the manifest carry the
  name and the note. Every other figure still follows the label rule.
- **The name is `<descriptor>-<variant>-t-exp-c-<serial>`**, for example
  `swan-1-t-exp-c-0001`. The serial is allocated once in `book/plates.json` and
  never reused, so a re-export keeps the name and a LibreOffice link survives.
- **The size is decided by the bounding box of spine plus both rails.** The
  canvas aspect is that box, so the curve fills 97.6% of the long side; a margin
  of 1.2% keeps the stroke from being cut. Long side 3000 px, stroke 0.35% of
  it, 300 dpi in the PNG so LibreOffice inserts at 254 mm rather than 790 mm.
- **The rails are character rails, not parallel offsets** (operator,
  2026-11-17): a ±d base at the record's width percent, bowed by its `plus` /
  `minus` strength and its `bow`, `s` or `taper` profile. The construction is
  the sandbox's (`workbench/ph_nth_panels.js`, `characterRail`), reproduced in
  `workbench/plate_math.js`. A parallel rail is a later feature and is not
  drawn. When the base offset would fold, the width is halved; at the 0.2%
  floor the plate is spine-only and says so.
- **The inline data is checked.** The lab's curve data is written into the page;
  the generator refuses an empty list, a count mismatch or a row of zeros, and a
  test compares the inline copy with the file. Reason: the 2026-11-16 fault, when
  a damaged read emptied two thirds of the saved curves.
- **A folded base offset is never drawn.** If `|d·κ|` at the record's width
  would fold, the width is halved until it does not; at the 0.2% floor the
  plate is spine-only and the caption says so. Two of the 27 saved curves land
  there: `involute-fit` and `inflect-2`.

## Starring is a download, not a server write — 2026-11-17

The operator stars designs in the lab and wants them in the book gallery. The
lab runs in the browser; its stars live in `localStorage`; the exporter runs in
Node and cannot read a browser. The bridge is a **downloaded file**:
`workbench/starred.json`. The lab allocates each star a serial (from 0301) once,
stores it with the settings, and downloads the file; the exporter reads it if
present and adds the plates under the top section. There is no write endpoint on
the server, and a missing file is a prompt, not an error. This is the same
pattern as the saved-curve list: the browser cannot be the database.

## Symmetry is measured, not guessed — 2026-11-17

The operator's note: the saved curves are not all internally symmetric, so the
lab groups them. The measurement is on the spine, at 400 stations:

- **half turn** — `C(1/2+s) + C(1/2−s) = 2C(1/2)`;
- **mirror** — the same about the vertical line through the midpoint, so the
  x values add to `2x(1/2)` and the y values are equal;
- **none** — neither, within 0.5% of the bounding-box diagonal.

**The operator's category is stricter than the axis test.** Among the seed,
only `u-bowl` and `wave-coarse` count as symmetric; the 60 **found** curves take
their measured symmetry. The measured kind stays in the data and the readout
prints both, so the difference is visible: `v-sharp` is a measured mirror but
the operator's category is asymmetric. The lab now offers **88 curves**
(28 seed/new + 60 found) and **62 are symmetric** under this rule. The record
lives in `workbench/real-curves.json`, with `source` (seed, new, found),
`symmetry` and `category` per curve.

## Central designs are at least two curves — 2026-11-17

The operator's definition: a central design has **at least two curves joined at
their legs** (or end to end). Two forms so far:

- **The leaf** — curve a below, the flipped curve b above, both pairs of feet on
  the same two points. Measured tip angles: arch/arch 90°/90°, S/arch 90°/0°.
- **The chain** — curve a then curve b, end to end, **not flipped**. A shallow-leg
  curve and a steep-leg curve can meet at a shared foot; the join angle is the
  difference between a's end tangent and b's start tangent. That difference is
  the design's decision, not a fault: it is a corner unless the angles match.
- The book plates are single curves (spine plus character rails), not central
  designs.

## Square and frame: the leg bisects the corner — 2026-11-17

The operator's construction, 2026-11-17: measure the curve's chord (the
end-to-end distance on x, with the legs at the same y), make an invisible square
of that side, and put one curve on each edge. North is the x-flip, east the
quarter turn, west the mirror. `curve_lab/square_assembly.py` and
`workbench/plate_math.js` implement it; `scripts/square_try.py` is the static
proof and `workbench/square-frame.html` is the lab.

- **One rule: the leg bisects the corner.** A square corner is 90°, so the leg
  is 45°. The angle is reached by scaling the curve _across its chord_, so the
  ends stay on the edge and the square stays closed at the measured side.
- **Measured joins:** an arch at a 45° leg joins continuously (0° kink); an S
  at 45° joins at 90° (a miter); an arch as drawn leaves 16°.
- **The frame is the same rule with `n` chords a side.** The side is
  `n × the chord`, so 3 copies fill one side and 5 make a finer, lace-like
  scale. The frame and the central cross are built **separately** and only
  overlaid — a picture in a frame. Do not merge them into one curve set.
- **The page is a lab, not a plate.** Curve, curves per side, leg angle, print
  size, fill, alternate flips and the cross, all live. The page measures in
  points (1/72 in).
- **The stroke floor is exactly 1 point** at every size from 1 to 4 inches:
  `strokeFor` returns `max(1, 0.0035 × width in points)`, so the percentage
  rules above 3.97 in and the floor holds below it. A scaled-down plate never
  loses its line.
- **Squares and rectangles only, for now.** The operator parked other polygons
  on 2026-11-17. The same corner rule holds when they return: a pentagon's
  corner is 108° (leg 54°), a pentagram point 36° (leg 18°) — but the box is
  not square and the counts are per axis, so it is a separate piece of work.

## Astro is the app — 2026-11-17

Settled 2026-11-17, by the operator: the final result is Astro; no React; local
file support; it must work on Next and other servers. `app/` runs Astro 5.18.2
with the Node adapter on **:4321**. Astro 7 was refused by this machine's Node
22.4.1 (it wants >=22.23.4); Astro 5 accepts it, and a global 5.18.2 is
installed. The page imports `workbench/plate_math.js` and
`workbench/real-curves.json` — no second maths. The save is
`app/src/lib/stars.js`, plain Node (validate, temp file, rename), called by a
thin Astro route; a Next or Hono route can call the same function. The lab's
"save to workbench" writes `workbench/starred.json` from the page, and the
download stays as the fallback. Migration order and the Python bridge are in
`state/ASTRO-int.md`. The old generated pages remain until each is ported and
deleted in the same commit.

## The book gallery is the Astro page — 2026-11-17

Settled 2026-11-17, when A2 landed. The generated `book/index.html` is retired.

- **The gallery is a server page**, `app/src/pages/book.astro`, reading
  `book/plates.json` and `workbench/starred.json` on every request. Reason: a
  star saved to `workbench/starred.json` shows up without a rebuild, and the
  listing cannot drift from the file the way a generated page can.
- **One caption, one module.** `workbench/plate_compose.js` holds the compose
  call; the exporter and the gallery both require it. Reason: the caption is
  the plate's name in the book, so two copies of the wording is the fault class
  the register already names.
- **Every star is listed, even before its PNG exists.** A star with no exported
  plate says `PNG not exported yet` on its card. Reason: dropping it would make
  the gallery quietly disagree with the file it claims to list.
- **The PNGs are served from `book/plates/`**, not copied into `app/public/`:
  `app/src/pages/api/plate/[id].js` checks the id against the plate-name pattern
  and the resolved path against the plate directory. Reason: 5.8 MB of plates
  would otherwise exist twice, and two copies drift.
- **The exporter writes SVG, PNG and `render.html` only.** No page is generated
  from it. A missing `starred.json` is still a prompt, not an error.

## Searching and naming

- **Symmetry is built in by choosing roots, never by hoping.** A row from
  mirrored roots is symmetric by construction; a random small-integer row
  essentially never is (1,500 draws, 0 hits).
- **Names state the construction**: kind + every mirrored pair + the middle
  count. `lace-1of9-3` = a lace (four or more self-crossings), pair at 1/9 and
  8/9, three roots at 1/2. `2x` marks a repeated pair. Settled.
- **The finds are split by batch.** Part 2 keeps the earlier family; the
  experimental page's foot carries only the newer batch, tangliest first, odd
  shapes included. Reason: a page for looking at new shapes should not be a
  second copy of the kept collection. `found-curves.json` marks each row
  `batch: first` or `batch: new`. Settled 2026-11-14, by the operator.
- **The "x row roots" axis turned out to be the bow, sampled finer.** A row like
  `[7, -25, 25]` is `7(1 - 3.57 t(1-t))`, a bow of 3.57 — between the old
  hand-picked 2 and 4. So the gain came from trying bow strengths that were not
  on the list, not from a new construction. The bow slider now reaches ±12 for
  that reason.
- **Finds land in `workbench/found-curves.json`**, which the galleries read at
  load. A row proportional to an existing seed is skipped.

## Process

- **No internet, no CI, no push without the operator saying so.**
- **Generated pages may be read.** Reading the built page is how a claim about
  the page is checked; the DOM is the evidence, not the generator's list.
- **A number in a report is measured, not recalled.** Counts, positions and
  order come from the DOM or from a script's printed output, with the command
  named.

## Frames start as thumbnails — 2026-11-19

Settled by the operator: "you can keep track of these pngs as simple thumbnails
basically. dont worry about the final pngs yet."

- The 90 `illus-` frames are **600 px thumbnails**, copied from the bordered set
  so the plates can be seen, ordered and named. `workbench/frames.json` records
  `thumbnailPixels` and says so in its note.
- The book-plate rule (3000 px, 300 dpi, 1.2% margin) still governs the **final**
  export and is not applied here. Re-rendering at print size is a separate step,
  after the set is chosen.
- A thumbnail is never called a plate. The `/frames` page says "plates" for the
  list and "thumbnail" in the data; the file's note carries the distinction.

## The app has one shell — 2026-11-19

Settled by the operator: "every page in astro should look like this: same css:
[title] · the hub · the book gallery · this page is the [title]", and "don't put
a link to the same file in the header; all industry standard best practice".

- **One header component**, `app/src/components/AppNav.astro`, rendered by every
  page right after `<body>`: the brand, the draft mark, the page's own name (the
  sentence "this page is the lab"), then a `<nav aria-label="Main">` list.
- **The current page is not a link to itself.** It is left out of the menu and
  the page's name is stated in the header instead. No `aria-current` on a link
  that would reload the page you are on.
- **A skip link** to `#main`, and every page has exactly one `<main id="main">`,
  so the menu is not the first thing the keyboard has to walk through.
- **Colours only from `curve-lab-theme.css`**; `app/public/vendor/app-shell.css`
  holds the layout and is linked after Pico and the theme on every page. A page
  that sets its own background is the out-of-date case.
- The check is `app/scripts/check-pages.mjs`: 12 pages, one header, one main,
  the draft mark, no self-link.

### The hub opens as stills — 2026-11-23

The operator: "for the hub, take a screenshot of each window and use that png to load, and
lazy load the real thing in the window... put 'loading...' in small print below the window."
Then, after the live window proved slow: "just use the pngs. we dont need to see the pages live
inside the cards."

- **Four stills, and that is the card.** `app/public/hub/<page>.png`, one per app page. The
  page is never loaded inside the card; the still is a link that opens the real page in a tab.
  Four live iframes made the hub render four heavy pages before it appeared.
- **The small print says so:** "still picture · open in a tab for the live page".
- **The stills are generated**, never drawn by hand: `node scripts/hub_shots.mjs` (needs the
  app on 4321). Rerun it after a page's look changes; `tests/test_hub_stills.py` fails when a
  still is older than its page.
- **The guard** is `app/scripts/check-pages.mjs`: four windows, four stills, and no live frame
  on the hub.

## Figures are files, not inlined SVG — 2026-11-19

`/illuminations` inlined 238 bordered drawings into one document: **82,689,119
bytes**, 0.96 s to build and send, every visit. Each figure is now
`/illuminations/fig-N.svg`, served with `Cache-Control: public, max-age=604800`
and a strong ETag, and the page asks for it with `loading="lazy"`.

- Measured after: the page is **307,907 bytes** (268× smaller) and 0.069 s.
  One figure is about 465 KB and is fetched once, then kept.
- The gallery build is memoised, keyed by the mtime of the registry and the
  notes, so a data edit rebuilds it and an unchanged page does not.
- The same rule applies to any future page with many drawings: a file per
  drawing, not one enormous HTML response.

## One star per curve — 2026-11-19

The finder stored stars by name and by id, so a curve starred under an old name
and again under its new one counted twice, and a mirrored curve that was also
featured was drawn in two sections.

- **`app/src/lib/star-list.js`** dedupes a stored list by the curve id (a name
  resolves through the page's own name→id table). A star whose name no longer
  maps is kept, never dropped.
- **Sections never overlap**: `app/src/lib/finder-sections.js` removes each
  group from the next, so "Symmetric" wins over "Best so far".
- **A removal is named.** Un-starring sends the name in `removed`; the page and
  the server both require it, so a partial list can no longer delete a star.

## Static checks are the gate — 2026-11-19

Settled by the operator: "a library? a methodology that is actually enforceable,
not just md?" — and "i consider typescript a BIG framework. but do it".

- **TypeScript through Astro.** `app/tsconfig.json` extends `astro/tsconfigs/base`;
  `npm --prefix app run check` runs `astro check`. It found 42 errors the first
  time, including the class that cost three sessions: a name used outside its
  scope in a page script.
- **ESLint with `no-undef`** checks `src/lib`, `src/scripts`, `tests` and
  `scripts`. It is the same fault at the plain-JavaScript edge.
- **A page carries no rules.** Its `<script>` is one import; the logic lives in
  `app/src/scripts/*.js` (linted) or `app/src/lib/*.js` (linted and unit-tested).
  `names-desk.js`, `finder-stars.js`, `illuminations.js` and `lab.js` follow it.
- **`draftState`** is the tested rule for a browser draft: it counts only when it
  is newer than the record's save, and never when it is empty. A saved name can
  no longer be hidden by yesterday's text.
- The rule behind all of it: **a rule that cannot fail a command is a wish.**

## Naming: quadrature, rotation, phasor — 2026-11-19

Settled by the operator: these numbers are not "imaginary", and the term is
banned from new prose and code. "Euler transform" was proposed and refused: it is
already a series transform in combinatorics, and "Euler angles" are a different
(3D) rotation convention, so it would add confusion rather than remove it.

The field's words, and the ones to use here:

- **complex number** — the numbers themselves (`a + bi`). Standard, neutral.
- **Gaussian rational** — a complex number with rational parts; **Gaussian
  integer** when both parts are whole. This is the object the project uses.
- **Gaussian rotation** (or **unit complex multiplication**) — multiplying by a
  unit Gaussian rational, i.e. a rotation by a rational angle. A p-triple is its
  integer generator.
- **quarter turn** — the 90° case, `× i` or `× (−i)`. Fully integer, closes in
  four steps.
- **quadrature component** — the part 90° out of phase (the engineering term, as
  in I/Q signals). Use it where "the imaginary part" was meant as "the component
  at a right angle".
- **phasor** — a unit complex number read as amplitude and phase. Use it for the
  prime mover travelling the circle, and for the pendulum stack, where the field
  already says "phasor" for exactly that.

The physical reading is worth keeping in the prose: a rotation is a rotation, the
circle is a circle, and the 90° part is a quadrature. Nothing in the geometry is
hypothetical.

## The prime mover, and who owns git — 2026-11-19

- **Curves may be driven by a circle, not a linear t.** The operator's reframing
  is in `state/PRIME-MOVER-int.md`: `PMx, PMy` travel the unit circle over
  `PM ∈ [−2π, 2π]`, the points come from p-triples (7-24-25 from (25, 0) to
  (24, ±7)), the points are reused, and the + and − walks are different sets.
  A new family says which driver it uses; the root family stays linear.
- **A fixed p-triple never closes at 2π.** Niven: rational cosines belong only to
  0°, 60°, 90°, 120°, 180°, so a repeated triple misses by a little more each
  step. The file names the three honest routes (state the gap, change the last
  triple, or use quarter and half turns) and requires the choice to be declared.
- **DeepSeek2 owns git.** It commits and pushes when `prepush` is green and
  reports the hash; DeepSeek1 decides, reviews and writes the handoff. One
  committer at a time, so two sessions cannot interleave a history.

## Data: SQLite through Prisma is the record — 2026-11-19

Settled by the operator after the naming loss and the desk save that never ran.

- **SQLite through Prisma** holds what a human edits: names, importance,
  rotation, pieces, border uid, stars, plate stars, users and sandbox saves. A
  save is a transaction; a bad uid is refused before a row is written.
- **The JSON files are seed and export.** `curve-registry.json` seeds the
  database; `curve-notes.json` and the star files are written on save and pushed
  to GitHub every five minutes, so a dead disk loses minutes, not data.
- **Snapshots are automatic** on dev start, before a build and before a
  migration: `.backup`, `PRAGMA integrity_check`, the last 20 kept, `npm run
  restore`. WAL is on.
- **The user directory is not public.** It is the one store deliberately kept
  out of GitHub.

## 2026-11-19 — the prime mover's method: remove the blind part, then station by the circle

Settled, with the reasons, so the argument is not had twice.

**1. A curve's circular part is invisible to a walk on the circle.** On any point with
`x² + y² = 1`, every term `c(x² + y²)` is the constant `c`. So an equation's circular part
cannot show up in a figure drawn on the walk: the character is the remainder. This is why
"take the circle out" is a method and not a decoration — it removes exactly the part the
walk cannot see.

**2. Removing a radial part cannot reshape a parametric curve.** For `x(t), y(t)`, any
removal acts along the radius, so the direction at each station is unchanged. A figure
that shows a different outline has changed the direction somewhere, which the circle
cannot do. The honest reform is therefore a **re-stationing**: `t = Y/(1+X)`, exact and
rational, so the curve lands on the lattice without a new shape claim.

**3. A rosette from a linkage is exact only when the closure is rational.** Closing a
four-bar joint is a circle–circle intersection; it is rational exactly when the closure
quadratic has a rational square discriminant. The parallelogram family satisfies this for
every rational crank direction; a general Grashof crank-rocker does not, so its figure
stays sampled and says so.

**4. Every algorithm's figure carries its formula.** A drawing without its equation cannot
be analysed: the reader cannot tell whether the reform is simpler. This is a rule for the
page, recorded because the table-only version of Fig. 9 was rejected by the operator.

**5. The reformed curve is stored as a re-stationing, not as `z·(P − C)/P`.** Settled
2026-11-19, when the row was entered as `c-0272`. The rule in §12 of the spec writes the
reformed point as `z·(P − C)/P`, but `P = x² + y²` is zero wherever the lace curve passes
the origin, so that curve has poles there and cannot be a record. The form that can be
stored is the re-stationing: the _same_ curve sampled at `t = Y/(1+X)`, each station an
exact rational with its own rational point of the circle. Reason: it is the only form of
the reform that is exact everywhere, and it keeps the honest claim — a radial removal
cannot bend the curve, so the outline is unchanged. `scripts/circle_split.py`
(`reformed_record`) derives it, `scripts/add_circle_reform.py` enters it, and
`tests/test_circle_split.py` checks the row, the note and the drawing against one
derivation.

## The desk: one row per curve, a new curve beside its parent — 2026-11-21

Settled by the operator: "we might have 5 different versions from one spine, and that is good",
then "i want to choose the name if i want a new curve... and see it show up next to the old
curve in /plates ... all with UIDs".

- **A tuning row holds the four values for one uid.** _Save_ merges it: only the four values
  and the turn are replaced, so a chosen name, a construction and every field the tune does
  not own survive. A save is one transaction, then the JSON copy, then the plate.
- **A new curve is a record, not a row.** It takes the next letter uid on its spine
  (`c-0002` → `c-0002a`), copies the geometry, records `params.variantOf`, and gets its own
  page. It is rendered at once, so it sits beside its parent on `/plates`.
- **A variant of a variant stays in the original series** (`c-0002a` → `c-0002b`), because the
  spine is taken from `params.variantOf`.
- **A name is unique** across registry names, aliases and uids, compared without case. A
  collision is refused and names the owning curve; it is never quietly suffixed.
- **The order is by uid for now.** `c-0002`, `c-0002a`, `c-0003` puts a variant next to its
  parent. The ten stars will take over the order later; that is not built.
- **The character rail is one law, not a choice.** `distance = base × (1 + strength ×
  profile)`, with the fold guard capping the whole width. A local pinch cap was tried on
  2026-11-21 and reverted: it is a second construction, and at the same saved number it drew a
  band about four times too wide. The operator: "you cant cheat and use another way to make
  the character rails."
- **The cap is solved directly, not by halving** (settled 2026-11-21). The rule is
  `distance × peak ≤ 0.9`; the used width is the largest safe width, so the band never narrows
  as the slider rises. Halving made it jump (`c-0002`: 2.2 % → 1.15 % at the next step).

## A band is never broken; the inside of a turn is cut, the outside stays wide — 2026-11-22

**Superseded 2026-11-23:** the inside cap is withdrawn; the rail keeps the ask and crosses
itself (see _The rail crosses itself; the plate dots and hides the loop_). What still holds:
the band is never broken, and the outside keeps the asked width.

Tried and withdrawn the same day: breaking the band at every sharp turn ("it breaks too many
places"). Tried and withdrawn too: one width for both sides, which made the whole band a
hairline whenever one side was tight. What stands is the operator's own explanation:

> "figure out which side is buckling and make that thin, and the outer rail can be wider ...
> the curves look like they all curve faster or slower in one direction only, so the curve on
> the inner side should be close to the spine, the curve on the outside can be wider."

- **The geometry decides the side.** At each station the signed curvature says which normal
  side holds the centre of curvature; that rail is the inside. Only it can fold: its offset
  runs toward the centre. The outside rail moves away and cannot.
- **The cut is per station, as a ceiling on the same law.**
  `distance = min(base × (1 + strength × profile), 0.9 / κ)` on the inside; the outside keeps
  `base × (1 + strength × profile)`. No new construction, no break, no taper.
- **The ceiling is continuous.** The per-station distances are smoothed along the arc at
  0.25 per unit length (`pinchCap`), the same rule the path rail uses (register 45), so the
  edge does not step where the sampled curvature does.
- **A saved width can only lower the plate.** The plate draws
  `min(saved width, preset width)`, so an over-wide saved curve like `c-0006` (8 %, plus 6)
  lands on the measured preset; the desk keeps the saved number.
- **The tuner is told.** `group()` and `pathGroup()` return `width` (the narrowest drawn
  gap), `widthPlus`, `widthMinus`, `buckles` and a `buckleNote` naming the cut side;
  `/tune/<uid>` prints it, and draws the wide side a second time at 1.5× in amber as a guide.

## The outside rail's self-crossings are cut points — 2026-11-22

**Extended 2026-11-23:** every crossing on _either_ rail is a dot now, and the small loop is
hidden and recorded in `book/print/rail-holes.json` (see _The rail crosses itself_).

The operator: "find the intersection points of the outside curve with itself on curves like
c-0273 to c-0337 and mark with a dot. that is a future cut point".

- **Where the outside rail crosses itself, the rail has to be cut** before it can be a printed
  side curve: a band that closes a loop on itself cannot be one stroke.
- **The plate marks each crossing with a red dot** (`#b03a2e`, 1 % of the long side). The dots
  are a working mark, not part of the book plate; they come off when the set is cut.
- **The points are written to `book/print/cuts.json`** in model coordinates, one entry per
  curve, found by `selfIntersections` in `workbench/plate_math.js` (a cell grid keeps it near
  linear on a 1600-point rail). Measured today: 276 curves, 864 points.
- **The band fill is `nonzero`,** so a rail crossing itself fills as one solid shape instead of
  bevelling out the overlap.
- **A corner's outside offset is a miter.** Smoothing the normal over a few stations rounds the
  common corners; the very sharpest still show a barb, because rounding a cusp's offset needs
  an inserted arc around the corner. That is the next step if the operator wants it.

## The rail crosses itself; the plate dots and hides the loop — 2026-11-23

**Supersedes the inside cap** in _A band is never broken_ below.

The operator: "removing the inside cap and the roundSpikes bevel from the character rails,
letting each rail cross itself at a tight turn, marking every crossing with a red dot, hiding
the small loop as an invisible span, and recording the spans in `book/print/rail-holes.json`."

- **One law, no second construction.** `distance = base × (1 + strength × profile(t))` at every
  station, on the curve's own normal, with no smoothing. The cap shortened the rail wherever the
  spine turned; the smoothed normal was the `roundSpikes` bevel. Both replaced the curve the
  operator asked for with a different one.
- **A fold is shown.** `distance × κ > 1` means the rail loops through itself. The group reports
  `fold`, `buckles` (fold > 0.9) and a note naming the crossing. Nothing is cut.
- **Every crossing is a dot.** Both rails, both sides. On the full set: **299 curves with a
  crossing place**, each marked `#b03a2e` at 1 % of the long side, the same working dot as
  before; the points are in `book/print/cuts.json` in model coordinates.
- **The loop is hidden.** The span between the two passes of a crossing is removed from the
  drawing — the band is filled run by run, so the lobe is empty paper — and recorded in
  `book/print/rail-holes.json`: **263 curves**, with the rail indices and both endpoints in
  model coordinates.
- **Only the loop, never the long way round.** A span is hidden only when it is at most 35 % of
  the rail's arc. `c-0273`'s minus rail crosses itself with its other pass at the far end
  (99.7 % of the arc); hiding that would delete the rail. The share limit is the rule that keeps
  the two apart.
- **A partial run merges.** `--only` replaces only the curves it measured, in both indexes
  (register 37's rule). Before this, a three-curve run wrote a three-curve index over the set.
- **The tuner is told.** `/tune/<uid>` prints the fold value and says the plate dots the
  crossing and hides the loop.

**Measured:** 393 plates; 299 with a crossing, 263 with a hidden span; the preset law elsewhere
is untouched — the median drawn gap on an unedited curve is still the 1 % target, and no rail is
narrower than the ask.

## The unsaved preset is a measured 1 % gap — 2026-11-22

- **A curve with no saved width is drawn at a 1 % gap**, plus 2.5, minus 0.1, bow. A saved
  width always wins; those are the operator's own curves.
- **The number is measured, not chosen.** The operator, after reviewing the set: "the more or
  less correct ones for a starting set of variables are: c-0022 to c-0043 ... the last one
  c-0001a is good", then "half are too thin and half are too thick ... you should have
  algorithms to figure that out already and fix it before i even see it. right? check the
  thickness". The reference curves measure a drawn gap of **1.9 %** (`c-0001a`) and **2.3 %**
  (`c-0161`) of the curve's own size, so the preset solves for **2 %**; the operator then asked to "reduce the width to 1% on the ones i have not edited", so the target is **1 %**.
- **The solve is per run.** The bow is small near the curve's ends, so a run there would draw
  thin at a curve-wide base. Each run solves its own base: `base = target / median(bow
  factor)`, then the run is recut at that base so it cannot fold. A run that cannot carry the
  target is dropped, and the curve is left to the uniform guard or the spine.
- **Measured after:** every one of the 371 plates draws a median gap between **1.96 % and
  2.01 %** (10th to 90th centile) and a widest gap between 2.24 % and 2.45 %.
  `tests/js/plate-gap.test.mjs` fails if a preset plate leaves that window.
- **History:** 6 % was the old guard's asked width, drawn at about 1.5 % after halving; then
  1.5 %, 2 %, 4 % on the same day, each a fixed number that produced thin curves where the
  guard bound and slabs where it did not. The fixed number is retired for the measured gap.

## An outline keeps its precision — 2026-11-21

- **The registry copies a sampled outline at six decimals, never two.** Two decimals is coarser
  than the step between samples on a curve of size 1–3, and it turns a smooth curve into a run
  of axis-aligned steps: `c-0143` (y = x² as a t² cover) drew as a staircase, not a parabola
  (2026-11-21, operator: "please fix underlying graph"). Identity still rounds to two decimals;
  the drawing does not. `scripts/repair_registry_paths.py` repairs, `tests/test_registry_paths.py`
  keeps it.

## A path rail's cap is continuous — 2026-11-21

The path rail keeps the one law: `distance = base × (1 + strength × profile)` over the refined
walk, with the rule that the distance stays below half the local radius. What changed is how the
rule is applied: a continuous ceiling that moves at most 0.25 per unit of arc length, not a
per-station value. The per-station cap jumped wherever the curvature did — on `c-0273` the
distance moved 4 % of the curve's size in one step and the edge made 105 sharp turns — and the
plate hid it by printing the spine only. The operator: "go for it", 2026-11-21. All 129 `path`
records, with the 56 `polyline` ones, now print two rails; the page draws the same band.

## The wonks are working shapes, not collection curves — 2026-11-21

The operator settled this before: the **wonks** are the raw halves, the kept curves are the
**doubles** (the "dwonkies", `double-…`, about 59 records). The 27 wonk records were therefore
taken out of the collection — registry, plates, figures and database — with
`scripts/remove_curve_records.mjs` (`--match '^wonk-[0-9]+$'`), which reports every file and keeps
a registry copy in `state/backups/`. The wonk **desk rows stay**, so `/hybrids-wonk` keeps its
source; the doubles are untouched.

## The plates page shows the chosen curves, and says why — 2026-11-21

The operator: "put the curves with stars? just dont put the ones with 1 star... that is why we
need the explanation below the curve."

- **A curve is shown when its rating is 2/10 or more.** A new curve (a variant) joins a kept
  parent even before it is rated; 1/10 and unrated are out. The rating is `importance`, edited in
  the database note, not the old boolean `starred` flag.
- **Every card prints a provenance sentence.** For a base: "Chosen at 5/10 · found in the finder."
  For a variant: "Variant of c-0001 (amper, 5/10) · width 1 % · ...". When a note was saved with
  the curve, that note is the proof; otherwise the formula, family or source is named.
  `app/src/lib/provenance.js`; guarded by `app/tests/provenance.test.mjs`.
- **Order is by uid for now**, so a variant sits beside its parent. The ten stars will take over
  the order later.
- The 2-star curves are included by the explicit rule; a 2-star curve that does not belong is
  demoted to 1 and leaves the page. That is the operator's decision, not a hidden filter.

## Every curve states its stars — 2026-11-21

The operator: "add the stars to every curve either stored or none if unstarred so far."

- **One explicit value per curve**: the rating 1–10 saved in the database note, or `none` while
  it is unstarred. `loadRegistry` sets `record.stars` (`number | null`); the export
  `data/curves.json` carries `stars` on every row. `none` is the absence of a rating, not a 0.
- **One source**: the note's `importance`. The registry seed does not gain a second copy.
- **Printed everywhere a curve appears**: `/figures` (all curves), `/curves/<uid>`, `/tune/<uid>`
  say `stars 5/10` or `stars none`; `/plates` carries the rating in its provenance sentence.
  `app/src/lib/provenance.js` (`starsOf`, `starsLabel`); guarded by `tests/test_curve_stars.py`.

## Ten stars are the rating, stored in place — 2026-11-21

The operator: "ten stars i can click and store."

- On `/tune/<uid>` a row of ten stars and a **none**. A click stores at once through
  `POST /api/curve-stars`, which writes the note's `importance` (0 = none) in one transaction
  and refreshes `data/curves.json`. The page label and every other page follow; 2/10 or more is
  on `/plates`.
- The status says `saving stars…`, `stars saved`, or `stars not saved: …`; a failure repaints the
  previous value. Clicking the star that is already set clears it to none.
- The rating has one source: the note's `importance`. The star row is the editor; the pages are
  readers.

## Marginalia: the docs carry the curves at a quarter scale — 2026-11-21

The operator: "documentation design that uses all these curves at about 1/4 size: ornamentation
in nice places on the page (astro starlight ... customize ... template ...)".

- **The name is Marginalia.** The theme is a recorded Starlight customisation, not a rewrite:
  `app/src/theme/marginalia/README.md` is the template record, the CSS and the `Head` override
  are the whole change, and the config adds two lines.
- **Every curve is an ornament at a quarter of the text width.** One single-stroke SVG per
  curve (the spine only), generated by `scripts/marginalia.mjs`; the set is gitignored and the
  tracked manifest is `ornaments.json`. The gallery `/ornaments/` is four-up, so each is exactly
  that quarter.
- **The placements:** the page title (25 % of the column), an `h2` companion, a blockquote's
  corner, the footer's flourish, the sidebar's foot. Each page gets four curves by a hash of its
  path, so a page is stable and the whole set is used across the docs.
- **Masks, not pictures:** the ornaments take the page's ink in light and dark from one file.

## Side curves are per-construction partners — 2026-11-21

The operator: "use only per-construction partner." The similarity and the width offset are not
the rule.

- **A side curve is the same construction with one parameter reduced**, about the construction's
  own centre (the origin): the mobile's arm length `r → r − d` (equal radii: `P_d = (1 − d)P`),
  the hybrid's middle weight `k → k − d`, the double's half radius `r → r − d` before the mirror.
  No normal estimate and no curvature cut: the curve is smooth because of how it is built.
- **The gap is the construction's, and it is measured.** For the mobile it is `d·|P|`, zero where
  the construction passes its centre — not a constant width. That is honest, not a defect.
- **The sandbox is the rule's home**: `scripts/side_curves.mjs` → `/workbench/side-curves.html`.
  Each of the three families states its parameter and formula; the width rail is a faint
  reference.
- **The migration is per family, never a silent switch.** The 212 PH rows need their speed or
  family parameter; the finder paths their generator parameter. Until a family's rule exists,
  the plates and the tune page keep the character width rail, labelled as the reference.

## No parallel curves as a general side curve — 2026-11-21

The operator: "NO PARALLEL CURVES AS A GENERAL RULE. PARALLEL CURVES LOOK TOO MECHANICAL,
EXCEPT FOR SCROLLWORK, AND A FEW SELECT CASES."

- **The side curve is the per-construction partner.** A parallel offset is not the general
  route: it is too mechanical, and at high curvature it is where an offset is least valid
  (the normal changes fastest, and the edge wobbles or folds).
- **Exceptions: none in the current set** (operator, 2026-11-23). Scrollwork was the example, but
  no selected curve needs a parallel curve; the parallel route is kept for special diagram plates
  only — see _A parallel rail is for a special diagram_ below.
- **The character/width rails are legacy on the general set.** The plates and the tune page
  keep them only as a labelled reference until each family's partner rule lands. Nothing is
  stripped from the curated book plates silently; the migration is per family.
- **The standard tools, not hand-rolled geometry:** d3's centripetal Catmull-Rom for the drawn
  curve; the repository's Levien parallel-Bézier port (`app/src/lib/parallel-bezier.ts`,
  `curve_lab/parallel_bezier.py`) for the scrollwork/fitted exception. The overlapping-dot
  stroke is a thin drawing layer; the geometry is the construction.
- **The sandbox is the rule's home:** `/workbench/side-curves.html` has no parallel curve. It
  draws the spine and its two per-construction partners — a smaller construction on the right
  (parameter − d_R) and a larger one on the left (parameter + d_L) — closed at each end by one
  cap line through the spine endpoint, with a 3 pt colour legend, the parameter and formula per
  family, and the measured gap. d3's centripetal Catmull-Rom draws the curves; the scales, axes
  and cap lines are d3's too (the library is served at `/api/d3js` from the installed bundle);
  the overlapping dots are only the stroke.
- **The row family's parameter is the speed scale.** The 212 row curves are PH in the speed
  pair (u, v); scaling the speed by (1 ∓ d) scales the position by (1 ∓ d)² about the origin —
  the same construction, one parameter, no offset. `c-0001` is the sandbox's worked row.

## A parallel rail is for a special diagram, not the set — 2026-11-23

The operator: "none of the curves selected so far technically need parallel curves. we solved
that and it is stored in grid-8 or somewhere, and will only call that up when we need a special
diagram, eg jesus reading a scroll in the temple for the 5th joyful mystery: not jesus, but the
scroll, the temple, and other signs that indicate the mystery.. that is coming...."

- **The set is closed on parallel.** No curve among the selected 393 takes a parallel side curve;
  the select list is empty. The character band stays as the labelled legacy reference until each
  family's partner rule lands (see _Side curves are per-construction partners_).
- **The method is solved and stored elsewhere.** The operator names the `grid-8` project
  (`~/developer/grid-8`) as where the parallel-curve solution lives. Read it there when a diagram
  needs one; do not rebuild it here.
- **The use is diagrammatic, not decorative.** A special plate states the mystery through its
  objects — the scroll, the temple, the signs — not the figure. That set is still to come.

## The PNG flag and the study labels (2026-11-23)

The operator asked for a flag on every curve saying whether its PNG should be gitignored, and
for the temporary and in-progress curves to be database rows with a label.

- **`Curve.pngIgnored` (default true)** — the plate and figure PNGs are derived; the record, the
  generator and the index are the record. `scripts/set_png_flag.mjs <uid> keep|ignore` flips one row and applies it;
  `scripts/curve_pngs_git.mjs` makes git follow the flag:
  an ignored PNG is untracked (`git rm --cached`), a kept PNG is force-added. A PNG with no row
  is a fault, so no figure can escape the rule.
- **`Curve.status`** (kept / in-progress / temporary / proposed) and **`Study`** for a curve
  that lives on a study page only. A study names its page, so `/extra-curves/` proposals and the
  Tschirnhausen pieces on `workbench/side-tests.html` are rows, not loose drawings.
- **Why the study table and not fake records.** A proposed curve has no stored geometry; putting
  it in the collection would make it a plate. The Study row carries the label and the flag, which
  is what the operator asked for, and leaves the collection honest.
- **Measured when it landed:** 394 curves, 17 studies; 764 PNGs untracked, 766 on disk; the
  register's `CurveFlagsTest` runs all three checks.

## The gothic cut is exact t values — 2026-11-23

The operator: "we will not use percent in the end, but you can leave it for now. we will use
rational fraction values of the parametric. if that is t, then t".

- **The cut is `t = 1/2 ∓ q`.** q comes from the menu (`1/40 … 1/6` each side); the percent of
  the half (`2q`) is the echo, never the source.
- **The drawn cut is the nearest stored station.** The record keeps both `t` (drawn) and
  `tRequested` (asked), plus `q`, so a station rounding is visible, not hidden.
- **A variant writer must copy all three.** The first probe saved `share`, `t`, `axis` and the
  apex but not `q` / `tRequested`; fixed in `planVariant` and recorded in
  `state/PROBLEMS-gothic-int.md`.

## Crossing pairs and crossing places (2026-11-24)

Two numbers, two meanings, and both are used on purpose:

- **A crossing pair** is two parameter intervals whose strokes meet. Three passes through one
  point are three pairs. `curve_lab/crossings.py` counts pairs (the coupler, bezier knots).
- **A crossing place** is one point, however many passes meet there. `character_search` and
  `lattice_circle_mobile` count places because their reader sees a place. Dedup is by the rounded
  meeting point.

The registry's `features.crossing_pairs` is the pair count, kept honest by
`scripts/crossing_audit.py`. A page that says "crosses itself 5" is quoting pairs; the count of
places is smaller whenever a triple point exists. Do not replace one with the other in a refactor.

## c-0022 wave3: the rows are the family; the figure had lost its mirror — 2026-11-26

The operator, 2026-11-24: the parent "looks wrong ... before any trimming".

The stored speed rows are `u = [1, 0, 0, 0, 0, 0]` and `v = [-5, 46, -108, 72, 0, 0]`.
`v = 72(t − 1/6)(t − 1/2)(t − 5/6)`, which is the exact `wave3` definition pinned in
`tests/test_ph_root_search.py`; the position is the integral of `(u² − v², 2uv)`. **The record
is right: the rows are the wave3 curve.**

The figure was wrong. `centralPaths` asked `plate_math.branchesOf`, which reads only a stored
`path` or `branches`; a rows record has neither, so it returned an empty list, `half[0]` threw,
and the catch drew `pointsOf(record)` alone — one half-curve with no mirror. That bare half is
what looked wrong. The old diamond figure is the curve **and its mirror across the chord** (the
leaf rule in §Central designs are at least two curves); the rows now fall back to
`pointsOf(record)`, the leaf is restored, and c-0022 reports `failed: false`, margin 25 %,
centralCount 2. `app/public/figures/index.json` now has 0 failed entries.

The **plate** stays a single curve — spine plus character rails — per §Central designs above, so
it is not expected to be the diamond. The diamond is the figure's central design.

Guard: `tests/js/figure-rows.test.ts` — a rows record with no stored path still gets two central
paths, not the error fallback, and the figure index carries no failed record.

## The drawing tool is Inkscape, driven by an extension; the six points are the record — 2026-11-26

The operator settled the outer-curve question that had been open ("the outer control curve, which
renders the inner quintic Bezier"): the work happens **inside Inkscape**, not in Blender or
GeoGebra, and the exact object is the **six control points `P0…P5`**, not the drawn path.

- **Inkscape is the drawing surface** because the artist works a freehand guide curve there. A
  quintic Bézier is six points; SVG and Inkscape's path engine are cubic only, so the extension
  renders the quintic as a cubic chain and reports its measured deviation. The chain is the
  picture; the six points are the mathematics.
- **One scalar, Fullness α.** Endpoints stay fixed, the four interior points move from the chord
  toward the guide: `Pi = (1 − α)Li + αGi`. A single slider is the whole control, so a shape
  cannot be produced by two different parameter sets by accident.
- **The inner curve is a sibling path, not a replacement.** The guide stays pale/dotted for
  re-editing; Apply writes a normal path beside it. Live preview is required, because the value
  of the tool is dragging α and watching the shape, not typing numbers.
- **Blender and GeoGebra are exports, not surfaces.** Blender receives a clamped NURBS with
  `order_u = 6`, which is the same curve as a single-span quintic Bézier; GeoGebra receives the
  Bernstein expression and the six points as named objects. Both are written at the same time as
  the SVG so no precision is lost to the cubic display.
- **Assigned to DeepSeek2**, per the 2026-11-21 split (they own the curve flow to Inkscape and
  back, the reduction code and `/reduce/`). The job is written in
  `archive/notes/deep-to-side.md`; a sibling decision belongs in `state/PORT-int.md` — an
  Inkscape extension is Python by the host's API, and that is the one place the TypeScript rule
  does not apply.

## The quintic lab's grid: twelfths by default (2026-11-29)

The operator: "the reason i chose 1/12 is because that is what we used elsewhere; if
it makes the formula clean lets default to 1/12". So the lab snaps to **1/12 of 1024**
— the house lattice — and the formula's coefficients are read from the resulting
twelfths (`(1/12,1/6)`, `(3/4,5/12)`). The gcd line only _reduces_ within that lattice
(1/12 → 1/6 when every numerator is even); a different denominator (ninths,
sixteenths) is an explicit choice for a particular curve, never the default. The
reason is consistency: the Inkscape side, the fullness fractions (p/12 × m) and the
studio's other pages all speak twelfths, so a curve written in ninths would need a
translation at every hand-off.

## The exact lattice arithmetic (2026-11-29)

Three facts are now code, not conversation (`app/src/lib/quintic-lattice.ts`, tests
`tests/js/quintic-lattice.test.ts`):

- **A hit at t = p/q is a congruence.** B(p/q) = (1/q⁵)·Σ C(5,i)p^i(q−p)^(5−i)P_i, so
  the hit is an integer point iff that sum is 0 mod q⁵ in x and y. The coefficients' gcd
  is 1, so the control sets that hit form a sublattice of index **q¹⁰**: one curve in
  q¹⁰ hits at t = 1/2 (1024), one in 59,049 at t = 1/3. The sufficient trick — multiply
  all six points by q⁵ — is the _large_ sublattice, not the exact one.
- **A C³ join is integer arithmetic.** Q0 = P5, Q1 = 2P5−P4, Q2 = P3−4P4+4P5,
  Q3 = −P2+6P3−12P4+8P5; the last two points are free. No division, no square root, so
  integers stay integers (G³ does not: unit normals need a root; PH is the only exact
  offset route).
- **Stepping is addition.** Scale the points by N⁵ and the six forward differences step
  the curve exactly at k/N, with no multiplication after setup.

Also encoded: `scripts/display-grids.ts` — 1024 (729 units/px, whole pixels at halves,
quarters, eighths, sixteenths), 1152 (648, adds thirds, ninths, twelfths), 1296 (576),
1536 (486, no ninths).

## The naming plan is applied once, to the archive and the public tier — 2026-11-29

The operator: "apply the naming plan". `scripts/photo-naming.ts` stays read-only (it proposes);
`scripts/photo-rename.ts` is the half that moves the bytes, with the rules in `scripts/lib/photo-rename.ts`.

- **One path map, one pass.** Every index is rewritten from the same old→new map: the manifest's
  `out_path`, the aliases' `p`, the hashes' `p`, the tag index's `p`, `duplicates.csv`, and the public
  manifest's `src` and `out`. A path cannot be moved twice, because the map is built before anything moves.
- **A name is one file's.** A clash gets `-2`, `-3` in plan order, compared without case because APFS
  compares without case; a file that keeps its name holds it, so a renamed neighbour cannot take it.
- **Two phases, so a swap is safe.** Every file goes to a temporary name before its final one
  (`A→B, B→A` loses neither).
- **The sidecar travels.** `name.png.tags.json` is renamed with its file; the tag stays beside the
  picture it describes, and no sidecar is left naming a file that no longer exists.
- **The public copy follows the stem, not the extension.** `.png` (palette) and `.jpg` (colour) are the
  derivative's own choice, so the new name keeps it. The thumbnail is **re-keyed, not rebuilt**: the
  cache key is sha1 of the public path, so a rename is a rename rather than 6,025 `sips` calls.
- **The manifest is the record.** The pre-rename files stay beside it as `*.pre-rename`; the plan file
  itself is not rewritten — it is the proposal, and the archive is now the answer.
- **The plan is what it is.** It was written 2026-11-27 with 39,378 rows; the archive has since grown
  to 137,526 kept files, so the rest keep their names. Regenerating the plan over the whole archive is
  a new proposal that needs the operator's word, not a repair.

**Measured at the run:** 39,378 files moved (15.18 GB in place), 42,017 manifest rows, 41,828 alias
rows, 25,150 hash rows, 210 tag rows and 218 duplicate rows repointed; 39,351 public copies renamed and
6,025 thumbnails re-keyed.

## `/reflect` writes the memory; `/ltreflect` surveys it — 2026-11-30

Operator: "make a command / reflect solely for improving the memory of the project", then,
when the first version reflected only on the session: "/ ltreflect could do that".

- **`/reflect` is session-sized.** It harvests the facts the conversation produced that can be
  cited, gives each exactly one home, closes the gaps it filled, refreshes the line counts, and
  commits the memory files alone. No code, no feature, no gate.
- **`/ltreflect` is project-sized.** It measures drift with the checkers that already exist,
  counts the memory places, names the state files that neither `READING-int.md` nor the map
  mentions, tests the map's paths and the pointers' commits, and probes one question per
  interrogative. It closes at most three gaps: a survey that fixes everything is a diff nobody
  reads.
- **Rejected: one command with a `project` argument.** The two jobs have different bounds —
  eight files against twelve tool calls and five files — and the operator named the split.
- **Both are global doorways.** Operator: "/ reflect does not show up". Project commands load
  only from the session's project directory, and the session runs from `~`, so
  `~/.config/opencode/commands/reflect.md` and `ltreflect.md` each delegate to the project copy
  and run on `build`. Inside the repo the project copy wins (OpenCode's precedence), and command
  files reload when saved, so no restart is needed. `/memory` has the same doorway; no other
  command needs one.

## Memory is looked up by its interrogative — 2026-11-30

Operator: "what i meant by grammar was the lookup by who what where when why how etc...add a
gaps comment: eg 'memory is missing for...'"

- **Six keys, each with a home and a hole.** Who → `ASKS-int.md`/`DESIGN-int.md`; what →
  `project.md`, `DESIGN`, `ACHIEVEMENTS`, `REGRESSIONS`; where → the map; when → the commit log;
  why → `DESIGN`; how → the map, then the source. A hole is named the same way every time.
- **Every answer ends with one gap line**, `gaps: none` or `gaps: memory is missing for …`. A
  real gap is appended once to `state/MEMORY-GAPS-int.md`, the command's only write, so a gap
  outlives the conversation that found it.
- **Rejected: a list of question shapes.** The earlier table keyed on _why_, _what is proved_ and
  _what broke_, and had no row for a definitional question; "what is the project" had to be
  routed by hand on its first use.
- **Freshness carries a clock.** Fault of the same day: a line read `2026-11-30` when the cited
  files were `2026-11-18 07:36`. The clock now comes from `stat` or `git log`; a date alone
  cannot say whether a fact moved this morning.

## Dependency alerts: the overrides do the work — 2026-11-30

- `zod` 3.25.76 → 4.6.7; overrides pin `effect` 3.22.1, `deepmerge-ts` 8.0.2 and
  `katex` ^0.19.1. Gate green (0 errors, 103 + 6 tests pass) and `npm audit` 0.
- GitHub listed the four alerts as open for a while after the push. The dependency graph
  recomputes on its own time; `gh api repos/Kellytom/curve-lab/dependabot/alerts?state=open` then
  returned `none open` at 14:15. **Do not re-pin to chase a stale graph.**
- No CI run is expected on a push: `native.yml` is `workflow_dispatch` only, by the operator's
  decision of 2026-11-17, which its header states.

## 2026-11-30 14:37 · mirrors, degrees, and the septic→quintic reduction

- **A mirror halves the knobs and does not lower the degree.** About the mirror point, with s = 2t − 1,
  a mirrored degree-n curve is x = s·X(s²) and y = Y(s²). It costs n + 1 numbers for one control half,
  and reaching degree 5 costs n − 5 conditions, so exactly **6 stay free at every odd n**; to cubics,
  **4**. Measured by `node scripts/mirror-two-quintics.ts`: general case keeps degree 7 in x and 6 in y;
  with the top powers zeroed the half is degree 5 to 6.5e−13. Not put in `ACHIEVEMENTS-int.md` because
  that file is written by `scripts/recheck.py`, and adding a row means adding code.
- **A mirrored septic is exactly two quintics iff the s⁷ coefficient of x and the s⁶ coefficient of y
  are zero.** Nothing else is needed: the second half is the reflection, so the whole curve is one
  quintic plus its mirror. Same rule one degree down gives two cubics (4 free numbers).
- **The quintic is not exactly two cubics today.** `hermiteChain` is a G1 Hermite chain through the
  quintic's own stations and tangents, with a measured miss; it is exact only when the curve's own
  degree is 3.
- **`z` is the half turn, and it is a mode not a button.** `MirrorKind` gains `z` in
  `app/src/lib/quintic-lab.ts`; it negates both coordinates about the mirror point, so Q1→Q3 and
  Q4→Q2. The whole-quintic-from-a-mirrored-half path skips `z`, because that path inverts an edge mirror.
- **Rejected: S = "quadrant 1 to quadrant 4".** That is the existing `top`/`bottom` mode, not a third
  one; in the square's symmetry group only the half turn sends Q1→Q3 with Q4→Q2. Written down because
  the wrong version was proposed once and would have shipped a duplicate control.
- **Z and S are the same half turn at opposite pivots; `diagonal` is the other reading, also built.**
  Operator, 2026-11-30: "implement s1 and s2, use better names". So all three are modes on the one
  **Mirror** select, and the visible labels say what they do, never "S1"/"S2":
  `z` = half turn about the end the "Mirror starts" control names; `s` = the same half turn about the
  other end (that is the whole difference — `mirrorAxis` returns the far end for `s`); `diagonal` =
  flip across the 45° line `y = −x` through the pivot, which sends Q1→Q3 and leaves Q2, Q4 alone.
  The second half's place in the polygon is not a per-mode rule: if the pivot is the stroke's first
  point the copy runs first, otherwise it runs last. Only an edge mirror can build one whole quintic
  from a half (`mirrorIsEdge`), because that shortcut inverts an edge mirror.

## 2026-11-29 20:31 · what "interesting" means, in the operator's words

`/think` asked what "interesting" meant and the memory could not answer, because the
said roll stopped on 2026-11-23. The operator had answered it six days later:

> "before i see all these curves which are oK, i want to see the most compicated quintic
> curves possible. That means the most loops, the most cusps, and the most tight curves
> combines with easy curves. these are what i would call classic or interesting. keep that
> in mind for agents your memory everywhere. we hae the basic curves already. we need the
> interesting ones,."

What it settles:

- **Interesting is a property of the shape, not of the search.** Most loops, most cusps, and
  tight bends placed beside easy ones. A curve that is merely new, or merely smooth, is
  "ok", not interesting.
- **The finder cannot rank it.** `scripts/ph_finder.py` scores crossings, symmetry, flat
  points and grid coarseness. It counts neither loops nor cusps, so a list ordered by its
  scores is not ordered by what the operator asked for.
- **Symmetry is a building tool, not the test.** The only curve the operator has called
  interesting by name is `c-0134 mobile-exact-helmet-45-5`, which has no mirror (9.97 %,
  `state/ASKS-int.md` row 7). The one aesthetic complaint on record rejects shapes that
  look like animals or people: "too anthropomorphic or zoomorphic" (2026-11-23 14:40).
- **The vocabulary is a canon, not a list of shapes.** "classic designs, roman, greek,
  french" (2026-11-26 23:45) names where the archetypes come from.

The quote lives in `data/said.json`, message of 2026-11-29 20:31. That file is personal and
gitignored, so this section is the durable home: the words are repeated here so the fact
survives the data. Recorded 2026-11-30, after `/think` could not answer it.

### The four words for the same target, and the one that is not

The operator uses **classic**, **archetypal** and **base** for one thing: the
well-known starting shapes. They are interchangeable in his own sentences, so a
search for one must search all three.

- "put in a drop down with all the base or classic quintics" — 2026-11-28 11:46.
- "use classic curves if you have to… i assume a parabola, hyperbola, an s and a c
  at least" — 2026-11-26 23:35. That is the list: a parabola, a hyperbola, an S, a C.
- "interesting curves, classic designs, roman, greek, french" — 2026-11-26 23:45,
  the sources the shapes come from.
- "find the classic and archetypal curves" — `project.md:9`, the aim itself.
- "classic or interesting" — 2026-11-29 20:31, so the two words sit in one sentence
  but are not synonyms: classic is the known shape, interesting is the complicated
  one.

**Original** is a different word and must not be searched with them. It means the
curve before an operation — before the cut, the offset or the mirror — as in "the
original curve" and "the original stem" (photo naming). Searching _original_ for
archetypes returns the wrong file.

`/memory` carries all four in its expansion table so a question phrased in either
vocabulary finds the same home.

## 2026-11-30 · search finds the file; the sentence answers

> "be careful not to rely too much on search, but look at the meaning of the
> conversation or file"

Two failures in this session, both the same mechanism, both from trusting a match:

- `reflect` matched "it **reflects** committed docs" — an agent describing its own
  build, counted as a hit about symmetry.
- `base` matched "the **base** files" (the shared memory) and "a **base** curve"
  (the starting shape) in the same sweep. Two meanings, one word; ranking files by
  the count answers neither question.

The memory is prose written by agents, and agents reuse ordinary words. A match
count ranks files by vocabulary, not by what they say. So the rule is the same in
three places: `grep` finds the file, the sentence decides whether it is evidence,
and an ambiguous word is named in both senses before it is used.

- `/memory` §3: a hit whose word is incidental is thrown away, and a word with two
  meanings is disambiguated aloud.
- `/think` §2: only the paragraph around a quoted line counts as evidence.
- `AGENTS.md` §Reading discipline: the same sentence, so every command inherits it.

## 2026-11-30 · symmetry-first search is a different box, not a variant

Operator, 2026-11-30: "symmetric search is the promising idea for half the curvwes".
He is right, and the number is 85 %. Of the 412 registry curves, 220 carry a speed
polynomial; 187 of those are symmetric within 0.5 % of size, and 55 are half-turn
symmetric. Measured from `curve_lab/features.py:symmetry`, positions integrated from
`speedX`/`speedY`, on 2026-11-30.

The finder cannot see them. `scripts/ph_finder.py:159` discards every candidate with
fewer than two self-crossings, and a symmetric arch, S or C has none. Its own 56
curves are therefore 0 % symmetric. So a symmetry-first search is not a variation
of the crossing-first search; it explores the region that search excludes by
construction. Rank symmetry first, and the finding is a different population, not a
reordering of the same one.

## 2026-11-30 16:15 · recommendations to weigh before the memory spec

The operator asked whether anything should be added before he writes a simple
spec for `/memory`, `/reflect` and `/think`. These are **recommendations, not
decisions**: the spec may overrule any of them, and until it does they are what
the files already do.

1. **Keep the read/write split.** `/memory` refreshes the data and writes no
   memory file; `/reflect` folds and records; `/ltreflect` audits; `/think`
   writes nothing. It is the cleanest line in the system, because a recall
   command that edits the record it reports from can no longer be trusted.
2. **Keep a bound on each command.** Today: `/memory` 5 tool calls, `/ltreflect`
   12 calls / 5 files / 3 gaps, `/think` 10 calls / 3 problems. A bound is what
   stops each of them becoming a second handoff nobody reads.
3. **Say who folds the `/said/` roll.** 250 main-chat messages and 146 sidechat
   rows are folded but still `open`, waiting to be ticked against a commit. That
   debt is real, and no spec that ignores it will look honest in the register.
4. **Decide where the commands live.** The project copies are in git; the
   doorways in `~/.config/opencode/commands/` are not. `mem-refl-think/LOG.md` is
   the only durable record of the doorways.
5. **Name the failure the spec fixes.** A feature that is missing, or a wrong
   answer that was seen? Every correction this week came from a wrong answer the
   operator caught, so the second is the better material.

**Added now, because it is a fault and not a preference — a staleness tripwire.**
`scripts/check_memory_staleness.py` (test 40, `MemoryStalenessTest`) fails when:

- a said roll's newest message is more than two days behind the newest commit —
  the exact shape of the 2026-11-30 fault, when the roll stopped on 2026-11-23
  and every question asked after that date looked unanswered;
- a `freshness:` line carries a date but no clock, or cites a path that does not
  exist — the fault recorded in `AGENTS.md`, a line reading 2026-11-30 when the
  cited file was 2026-11-18 07:36.

The asked rolls are on this machine only, so the check skips them in a clone and
still checks the freshness lines.

## 2026-11-30 16:22 · Dev: the three commands become one loop

> "you should be able to combine /memory / reflect and / think to figure out what to
> do next without me telling you. Try to implement the loops and combinations and
> markdown files you share between memory reflect and think to reach that goal.
> Self-sustaining development. Speed iteration success... Call this system Dev."

Dev is the loop those three already form, with the choosing step written down:

    memory → think → choose → work → reflect → tick

Each arrow is a file, so a session ending mid-loop loses nothing:
`state/DEV-NEXT-int.md` (one action, with its source and its proof),
`state/DEV-QUEUE-int.md` (ranked candidates), `state/DEV-SHARPEN-int.md` (the areas the
operator names), `state/DEV-LOG-int.md` (every choice and result).

**One home per command.** The process text lives in `dev/commands/<job>.md`. The slash
commands in `.opencode/commands/` and the doorways in `~/.config/opencode/commands/`
are stubs that point at it, and `scripts/dev.py spec <job>` prints the same file. So
editing the command edits the system, whichever way it is run — his sentence, "if we
modify the slash command the system is modified too", is a file layout, not a promise.

**The choice is mechanical; the judgement is not.** `dev.py next` only picks a row
that exists, in a fixed order: an open sharpen row, then the queue, then an open ask,
then an open gap. `dev.py tick` refuses to close a row without a commit hash or a path
that exists. The model decides whether the chosen row is right; it cannot invent one.

**Sharpen** is an area plus a measure plus a proof, in his form `sharpen:septic math`.
A slash command cannot see a colon prefix, so `$ARGUMENTS` is the whole area and
`/sharpen` writes the row. An area with no measure is allowed and honest: finding the
measure becomes the first action.

**`/md`** copies the previous reply as raw markdown to the clipboard and to
`~/notes/replies/`, because the operator pastes replies into Sublime.

## 2026-11-30 16:41 · /ponder finds the solution; /dev builds it

> "redefine / dev the way i defined it: focused only on finding solutions. dont be
> confused by the short name. you can keep /dev for later development, what i wanted
> was something we will call / ponder which iterates through the memory / think /
> sharpen and / reflect until the solution is clear.... then we can act."

Two loops, two jobs, and the names no longer mislead:

- **Ponder finds.** One question, at most five rounds, each round memory → think →
  sharpen → reflect. It ends when the solution is one sentence with a falsifier; the
  falsifier is mandatory, so "it seems right" cannot close it. It writes
  `state/PONDER-int.md` and then one queue row. No code, no commits to source.
- **Dev builds.** It takes the queue row ponder produced, or the operator's words,
  and does the work in a run of at most five proved actions. It does not decide what
  should be built. If the queue holds no settled action, it stops and says so.

The sharpening sits inside ponder as the re-aim step, and its row still outranks the
queue in the next Dev run — one register, two readers. `reflect` is the memory's
write side in both loops; ponder records the reasoning, reflect records the decision.

## 2026-11-30 · the finder's degree is a formula, and it decides what can be found

Operator, 2026-11-30: "it seems like it is spinning its wheels because there is no mention
of quintic or septic curves which are the backbone of any improvement."

`scripts/ph_finder.py` builds a curve as the integral of `u²−v²` and `2uv`
(`speed_to_curve`), so the **position degree is `2·DEGREE + 1`**. The file sets
`DEGREE = 2` at line 42, which is a **quintic**; `DEGREE = 3` is a **septic**. The finder
has only ever run at 2, so no septic can come out of it, whatever the ranking does.

That makes "the best way to find interesting curves" a degree question first and a
ranking question second. A ranking change can reorder quintics; it cannot produce the
septic backbone. The comparison that means something is a top twelve **per degree**, not
one mixed list: the 412-curve registry mixes degrees, and the earlier top-twelve
comparison did not say so.

Queued for Dev by ponder `P-20261130-best-way-find-interesting-curves-3`; falsifier in
`state/PONDER-int.md`.

## 2026-11-30 · the catalogue is the asset, not the finder

Operator, 2026-11-30: "i dont care about the curve finder as it is set. i care about the
many high rated curve we laboriously catalogued over weeks; those are often 5,7,9 degree."

`workbench/operator-list.json` holds **179 saved curves** — 25 at degree 5, 26 at degree 6,
51 at degree 5 in the six-coefficient form, 75 at degree 7, one at degree 9, one at degree
11 (degree here is the degree of the stored speed polynomial). That list, built through
`/names` over weeks, is the thing worth improving. The finder is not: a run of
`ph_finder.py --top 6 --degree 2` on 2026-11-30 took **501 s and produced 0 curves**, so its
gates exclude its whole coefficient range at the degree it claims to search.

The grading set for the operator is therefore ten catalogued curves: four at degree 5,
five at degree 7, one at degree 9, cusps first within each degree. `scripts/grade_set.py`
writes `workbench/grade-set.json`; `/grade` renders it. The question put to the operator is
only "which are interesting" — the one thing the loop cannot decide.

## 2026-11-30 · the algorithm is in the catalogue: stations first, then the quotient

Operator, 2026-11-30: "there is ALGORITHMIC ONLY solution; the finder can be improved, i
just dont want to be limited by the previous results. i would rather you think for 1 hour
and never run anything and find the solution. you can find the solution just by looking at
the existing high rated curves."

He is right, and the saved curves say it outright. Take the two speeds as polynomials and
ask where each vanishes:

| curve              | degree | `x'` zero at | `y'` zero at            |
| ------------------ | ------ | ------------ | ----------------------- |
| `wave-1of6-1of4-1` | 5      | 1/6, 5/6     | 1/6, 1/4, 1/2, 5/6, 3/4 |
| `wave-1of6-1of4-3` | 7      | 1/4, 3/4     | 1/6, 1/4, 1/2, 5/6, 3/4 |
| `lace-1of8-1of4-1` | 5      | 1/2 (double) | 1/8, 1/4, 1/2, 3/4      |

**A cusp is a shared zero; a flat is a zero of one speed.** The stations in the name are
those zeros, exactly. So the catalogue was not found by enumerating coefficients — it was
**built by choosing stations and factoring the speeds**:

1. choose the cusp stations `t_i ∈ ℚ` and let `g = ∏(t − t_i)`;
2. choose small integer quotients `a(t)`, `b(t)`, with `x' = g·a` and `y' = g·b`;
3. integrate exactly in `Fraction`; every cusp is at a station by construction;
4. accept on the measured features (loops, grid, bend), not on coefficient luck;
5. name the curve by the stations it was built from.

The cost is the station choices times a tiny quotient space — for a degree-5 wave,
`a` is a constant and `b` a cubic, so a few hundred candidates instead of the finder's
15,625, and **every candidate is cusped**, which the finder's enumeration almost never is.
Degree then buys cusp count instead of luck: two cusps are built at degree 5 (the catalogue
has three such curves), three need degree 7, four need degree 9 — the operator's "9th
degree may be necessary" is the degree at which four cusps can be placed.

Census of the 179 saved curves, by shared zeros in `[0,1]`: degree 4 — 25 curves, none
cusped; degree 5 — 51 curves, 3 with two cusps; degree 6 — 26, none; degree 7 — 75, 5 with
two; degree 9 — 1, degree 11 — 1, neither cusped. So the cusped curves are the rare,
deliberate ones: the construction is the exception the finder never reproduces.

## 2026-11-30 · the closed form: a curve is a product of its stations, nothing searched

Operator, 2026-11-30: "pleasae do not go anywhere near 15,625 candidates to enumerate or
anything like it for a solution. elegant only."

The quotients are not searched. They are a scalar and a power of `(1 − 2t)`. Checked exactly
against three saved curves (`Fraction` arithmetic, no search):

```
wave-1of6-1of4-1   x' =  36 · (t−1/6)(t−5/6)
                   y' = 1152 · (t−1/6)(t−1/4)(t−1/2)(t−3/4)(t−5/6)

wave-1of6-1of4-3   x' =  16 · (t−1/4)(t−3/4)
                   y' = 1152 · (1−2t)² · (t−1/6)(t−1/4)(t−1/2)(t−3/4)(t−5/6)

lace-1of8-1of4-1   x' =   4 · (1−2t)²
                   y' = 2048 · (t−1/8)(t−1/4)(t−1/2)(t−3/4)(t−7/8)
```

So every speed is **a scalar times a product of linear factors at rational stations, times a
power of `(1−2t)`**. The stations are symmetric about 1/2. A curve is therefore written down,
not found:

    x'(t) = A · (1−2t)^(2m) · ∏ (t − c)      for the cusp stations c
    y'(t) = B · (1−2t)^(2n) · ∏ (t − s)      for the full station set s, c ⊂ s

- a **cusp** is a station in both products;
- a **flat** is a station in one;
- a **double factor at 1/2** raises the degree without adding a station — that is how a
  degree-7 curve keeps five stations and still bends;
- **degree** = stations + 2·(doubled factors) + 1, which is where 5, 7 and 9 come from.

There is no candidate list: choose the station set and the two powers, integrate in
`Fraction`, and the curve is exact. The operator's eye chooses the stations; the formula
does the rest.

**Supersedes the wording above** ("choose small integer quotients"): the quotient is not a
free polynomial. It is `A·(1−2t)^{2m}`, fixed by two numbers.

## 2026-11-30 · the page fills the window; the type control changes the type, not the margin

Operator, with `docs/margins.png`: "please fix the silly margins: put a +- button in every
astro css so wiwiwig what i want is what i get: 1/2 margins and type that gets bigger or
smaller depending on my needs."

**Settled.** `main` fills the window: no `max-width` ceiling, no `margin-inline: auto`.
The half-inch margin is `max(12px, 3.125vw)` of padding, and a narrow inner column
(`max-width: 65ch`) inside it is a second margin, so it is gone too. The header carries
`A− / 100% / A+`, which sets `--type-scale` (70% to 200%); `main` is zoomed by it and its
padding is divided by it, so the type grows and the rendered margin stays 3.125vw. The
width is **not** divided: `width: 100%` already resolves against the zoomed viewport, and
dividing it makes the document scroll sideways below 100% (measured at 70%).

Reason: a ceiling and a centred column are margins the reader did not ask for, and a
physical margin that moves with browser zoom is the fault the 3.125vw rule already fixed.
The control gives the reader the size without touching the margin.

**The same rule covers the generated document twins.** The operator pointed at
`/mem-refl-think/001-finding-curves.html` as the example (2026-11-30): it had the 3.125vw
padding but a `max-width: 65ch` column inside it and no control. `scripts/mem_refl_think.py`
now writes the full-width box, the same three buttons and the same stored key, so the
`/think` pages behave like every other page.

## 2026-11-30 · a star is a like; `**` chosen is the pick

Operator, 2026-11-30: "add a 'chosen' button with a special ascii mark and we will mark them."

The plates page already used the word "chosen" for the book's set (2 stars or more), so that
sentence now says "the book's set". The operator's mark is **chosen**, written `**` — ASCII,
because `☆` is already the star and a like is not a pick. One click writes one line to
`workbench/chosen.json` (`uid`, `name`, clock) through `/api/chosen`; a second click takes it
off; a uid that is not `c-NNNN` is refused before anything is written. The file is the record,
so a reload, a restart or a script sees the same picks.

## 2026-11-30 · the mark is a Note flag, and a click either saves or says it did not

Operator, 2026-11-30: "i go to the plated page, click to choose the curve, the button
highlights, and nothing fills in the choice." Two faults, both mine.

**The button highlighted on hover, not on save.** The mark lived in a side file
(`workbench/chosen.json`) with its own API route, so it was outside the save path every
other desk uses: a `Note` row, validated by zod, upserted in a transaction, mirrored to
`workbench/curve-notes.json`, backed up and synced every five minutes. Now the mark is
`Note.chosen` — beside the name and the importance it belongs with — saved through
`/api/curve-notes`, and `/plates` reads it from the database on every request.

**A failed save was invisible.** The old script set a `title` and nothing else, so a click
that never reached the server looked exactly like one that did. Now the button shows the
intent at once, the save runs, and on failure the button goes back to its old state and the
page prints "not saved: …" in red. The counter only moves once the server has answered.

Two things this cost, recorded so they are not repeated: the database had the column before
the Prisma client did (`prisma generate` must run, and the dev server restarted, or every
query fails with `Unknown argument`), and the page was down for a few minutes while the
machine sat at load 24 from a leftover enumeration job.

## 2026-11-30 · a variant uid is a curve: c-0022a, not c-0022 plus noise

Operator, 2026-11-30: "i cannot click c-0022a wave3-balance-trimmed."

The save path's uid rule was `^c-\d{4}$`, written when every curve was c-0001. The
catalogue holds ten variants — seven `a`, two `b`, one `c` — so a name, an importance or a
mark on any of them was refused by validation before it could be saved. The rule is now
`^c-\d{4}[a-z]?$`, in the same one place (`app/src/lib/curve-notes.ts`), so the letter is
part of the key and not decoration.

The twin audit (`app/src/lib/duplicates.ts`) still carries the old rule; that is recorded in
`TODO.md` because it is a separate action, not this one.

## 2026-11-30 · the picks: 58 curves in two forms, and a trimmed plate is its parent

Operator, 2026-11-30: "those are chosen. there are more not on this page but that should
give you enough to analyse", and "for now just treat the trimmed the same; the numbers are
there, it is just easier to see the trimmed."

65 plates carry `**`; **58 distinct curves**, because seven marked plates are cut or tuned
variants of another marked curve (`c-0001a`, `c-0022a`, `c-0028a`, `c-0057a`, `c-0057b`,
`c-0057c`, `c-0058a`). A trimmed plate is the parent seen at a shorter t-range, so it is
counted once, as its parent. The cut range is 1/25…24/25 or 200/10001…9801/10001 — 2% off
each end — so the trims are the parent with the degenerate ends removed, not new shapes.

The 58 split by record, not by taste:

| record | count | how it is stored                                                                         |
| ------ | ----: | ---------------------------------------------------------------------------------------- |
| rows   |    40 | integer speeds `speedX`, `speedY`; a curve is a scalar times the product of its stations |
| path   |    18 | `x = C(t)^p`, `y = S(t)^q` with cuts and ends; the petal/balloon family                  |

Degrees among the row curves: 3 at 2, 3 at 3, **20 at 5**, 1 at 6, 13 at 7. Degree 5 is the
mode. Cusps are rare: only four of the 58 contain one; the picks are the smooth, even,
mirror-symmetric band (most row curves have `speedX` odd about t = 1/2, so x is symmetric).
43 of the 58 carry importance 10.

**What this means for the build:** two emitters, not one. `cusp_family.py` covers the 40
station curves; the 18 path curves need an exponent emitter (`p`, `q`, block, cuts). A
single "closed form" story that starts from cusps would miss 58 of 58 picks' centre.

## 2026-11-30 · the catalogue record carries the quintic chain, all four go in the report

Built `scripts/catalogue_quintic.py` and `workbench/quintic-from-catalogue.json`. Two
decisions are worth keeping, because the next session would otherwise argue them again.

1. **The record is the quintic chain, and that is not a shortcut.** The shared contract
   `curve-lab.quintic/1` pins `degree: 5` and allows exactly six points per span, so a
   septic (eight points) or nonic (ten points) span cannot be written in it at all. The
   file therefore carries the quintic chain for every converted curve, and the cubic,
   septic and nonic chains go to `workbench/quintic-from-catalogue-report.json` with
   their nodes, their exactness and their measured miss. "The four chains" is a property
   of the construction, not of one file.
2. **A curve with decimal speeds is fitted, not exact.** Seven picks are imported fits
   whose `speedX`/`speedY` hold decimals (`involute-fit`, `euler-fit`, `logspiral-fit`,
   and the four others). There is no rational-root theorem to apply and no exact rung,
   so their cuts come from `numpy.roots` and every rung reports `exact: false` with a
   measured miss. 37 of the 40 have whole-number speeds and are exact from the rung at or
   above their position degree; 6 are exact already at the quintic rung.

The 18 exponent curves stay out of the record: a rational curve is not a polynomial, and
the contract forbids the `weights` a rational span would need. They are named in the
report rather than approximated silently.

## 2026-12-01 — the even–odd split: symmetry halves the degree, and the steps are linear conditions

The operator's correction that produced this: "WE DEAL IN ALGORITHMS AND FORMULA NOT
POINTS AND SPEEDS AND DATA", and "i assume it is better to use nonics because we can
divide them exactly in half".

- **The identity.** With `w = 2t − 1` and `u = w²`, every polynomial is
  `p(t) = E(u) + w·O(u)`, with `deg E ≤ ⌊n/2⌋` and `deg O ≤ ⌊(n−1)/2⌋`. It is a
  change of variable: `E` and `O` rebuild `p` coefficient for coefficient.
- **The test.** The curve is its own mirror image about `x = c` exactly when `E_x` is
  constant and `O_y = 0`; about `y = d` when `E_y` is constant and `O_x` is the odd
  part. Either condition can hold alone: `c-0010` m-arch has `E_x = −4/15` constant
  and `O_y` of degree 1, so it is not mirrored.
- **The step.** Degree at most 9 is `E, O` at most degree 4; degree at most 7 is
  `E, O` at most degree 3. So 9 → 7 is two linear conditions (the `u⁴` coefficient of
  each part is zero), and a nonic meeting them is the same curve as a septic. Going
  down is choosing a member of a linear sub-family, never fitting samples.
- **The reason it matters.** The old work lowered degree by conversion and measured
  the deviation, which is why a small number could pass for success. The split makes
  the exact cases exact and names the inexact ones.
- **Where it is proved.** `tests/test_split.py` (exact `Fraction` arithmetic) and
  `redo.md` §3–§5.

## 2026-12-01 — the store grid is a ruler, not the curve's arithmetic

**The question (operator):** if the ten control points sit at simple large numbers (500,000;
400,000; 150,000) and the curve's points then fall on rational places because of the large grid,
the grid is worth keeping for offsets later. If the numbers are never used, throw them away.

**Decision.** Keep the control points on the store grid (72,900 units to the pad pixel, 74,649,600
across) as the design record. Do not rely on that grid for exact curve points or exact offsets:
neither follows from it, and no grid size delivers them.

**Why, from the formula.** With integer control points the power-basis coefficients are integers
too (`a_k = C(9,k)·Σ ± C(k,j)·P_j`), so the record is exact and cheap; that is the part worth
keeping. But a point at `t = p/q` has denominator dividing `q⁹`, so it is rational, not whole —
on the worked example `y(1/2) = 1,017,775,125/32` even where the curve is symmetric. An offset
needs the unit normal, `(y′, −x′)/√(x′²+y′²)`, and that root is irrational unless `x′²+y′²` is
the square of a polynomial — a **Pythagorean-hodograph** curve. Checked on the same curve: at
`t = 1/3`, `2/5` and `3/7` the squared speed is not a perfect square, so its offsets are
irrational at those points and no rescaling of the grid changes that. 500,000 store units is
6.86 px: the large numbers are the ruler, not evidence of exactness.

**What follows.** A curve whose rails must be exact has to be PH by construction (the p-triple
machinery, `curve_lab/ph_*.py`); a general nonic's rails are approximations and its record says
so. Keep the points; do not build offset work on them.

## 2026-12-04 — a 30° turn is an integer map with an expansion, not a float rotation

The operator:

> "this is not simply a rotation 30 degrees but with an expansion or contraction, so an integer
> point say (1,1) is transformed to another integer point. there is no floating point or
> irrational number. the expansion and contraction trick is just to get rid of curve distortion."

**Settled.** On the triangular lattice `(a, b) = a + bω`, `ω² = −1 − ω`:

- 30° expand `2 + ω`: `(a, b) → (2a − b, a + b)`, length ×√3, integer for every point.
- 30° contract `(2 + ω)/3`: `((2a − b)/3, (a + b)/3)`, length ×1/√3, integer only where the
  coordinates divide by 3.
- The pair **expand then contract** is `(a, b) → (a − b, a)`: 60° at scale 1, integer for every
  point. Worked: `(1, 1) → (1, 2) → (0, 1)`.

The `√3` is only in the drawing projection `(a − b/2, √3/2 b)`; it is never in the arithmetic.

**Consequences.** The pair is a transform of **one copy**, not two petals; the 60° stable step is
the same net in one step, and six of those make the six-fold ring. A contract **alone** is a
rational half-step on a sublattice, so the lab's table must not treat it as an exact integer step
without the expand. The square display has the analogue: 45° expand + 45° contract = 90° stable at
×1; the current two-row square pair draws the middle copy at ×√2, which is an alternating-size
design, not six equal copies. The 15° third display combines a 45° square step and a 30° triangular
step, and its scale budget is a separate equation.

**The limit.** There is no 30° integer similarity on the square lattice: `cos 30° = √3/2` is
irrational, so no Gaussian integer gives it. The ordinary square curves keep the 45°/90° family;
the 30° family belongs to the triangular curves. Reading square coordinates as `(a, b)` is the
distortion, not the integer map.

Full arithmetic, worked examples and the table-mode consequences:
`state/ROTATION-INTEGER-int.md`.

## 2026-12-04 — the matrix form, the shear, and the rational guard

Every step is a **2×2 integer matrix over a divisor**; the curve is the product applied to its
points, never a float rotation.

| step                            | matrix / divisor                                    |
| ------------------------------- | --------------------------------------------------- |
| 90° square stable               | `[[0, −1], [1, 0]] / 1` (orthogonal; no distortion) |
| 45° square expand / contract    | `[[1, −1], [1, 1]] / 1` or `/ 2`                    |
| 30° triangle expand / contract  | `[[2, −1], [1, 1]] / 1` or `/ 3`                    |
| −30° triangle expand / contract | `[[1, 1], [−1, 2]] / 1` or `/ 3`                    |
| 60° triangle stable             | `[[1, −1], [1, 0]] / 1`                             |

**Tested, 2026-12-04.** The −30 expand + −30 contract is the −60 stable `[[0, 1], [−1, 1]]`,
integer and exact. The **+90 square then −60 triangular** is
`[[1, 0], [1, 1]]`: a shear, a right angle becomes 45°; the 30° is the map's angle, not a
similarity. The **p-triple** 7/24 expand is integer, but its same-angle contract on `(1, 0)`
gives `(527/625, 336/625)` — a unit rotation at 32.52°, rational, not integer. The 45° and 30°
pairs are special because their double angles (90°, 60°) are lattice symmetries and the divisor
cancels. The **ordinary square curves' integer points survive** the triangular maps (the 30 pair
sends `(1,0) → (2,1) → (1,1)`), but the **square drawing shears**; the shape is a property of the
basis, and the triangle display uses its own triangular curves.

**The lab guard.** `allInteger` checks every repeated lattice point; a chain with rational points
says "a contract needs its expand" and the save is refused. The route refuses rational
`latticeRings`. The readout prints the net matrix over its divisor. The full arithmetic and the
tested counterexamples: `state/ROTATION-INTEGER-int.md`.

## 2026-12-04 — the mixed display: 60°, 30° and 15° end to end

`/rotator-mixed/` is the third display, built on `app/src/lib/mixed.ts` over `chain.ts`:

- **60°** — one triangular stable row `[[1, −1], [1, 0]] / 1`; six equal copies end to end at
  1:1; the joins are 120°.
- **30°** — the 30° expand + 30° contract pair; twelve copies end to end at 30°; the joins are
  150° (180 − 30); the pair's sizes alternate ×√3 and ×1.
- **15°** — the square 45° layer (8) and the triangular 30° layer (12), each end to end; the
  joins are 135° (180 − 45) and 150° (180 − 30); the 15° is the difference of the two layer
  turns. A one-layer 15° turn would join at 165° (180 − 15), but no single-lattice 15° step
  exists.

The **individual-curves table** lists every copy (6/12/20) with the letter, layer/base,
editable name, measured face, copy angle, size and S/E reverse; the name, face and S/E are the
operator's, the layer/angle/size are the step's. Reversing a copy redraws it.

The **sheared versions** — `90° − 30E − 30C` (12 equal) and `90° − 45° − 30°` (20 equal), the
collapsed spirograph — are frozen at `/rotator-mixed-exp/` (`app/src/lib/mixed-exp.ts`) for
later use. The live page is the end-to-end border the operator asked for.

**No saved rotation table.** The rotations are calculated at draw time; the formula is the
record and a saved set would be a second copy that can drift. The page is static, for screen
and print. The seven regularized `-500r` tiles and `tri-arch-500` are the curve menu.

## 2026-12-05 — the tangent drives the shape; roots are the phase, scale is the amplitude

The operator: "what is it that gives it character?" and, of the sandbox's own
suggestions, "most it produced something that look like a line".

**Settled.** The drawn shape is the integral of the velocity's _direction_, not its
length. For a PH curve `θ = 2·arg(p + iq)`, so the roots of `q` are horizontal
tangents and the roots of `p` are backwards ones; `p² + q²` sets only the pace.
Character is the accumulated (unsigned) turning, not the net turn. And roots alone
do not make a knot: with `p = 1` a monic `q` gives a straight line, while the same
roots scaled by 600–2,600 give 3–5 crossings (`c-0057` is ×2,592). Repeating a root
adds degree and no crossings.

**Consequence.** A design is driven by three things — the flat spots, the amplitude,
and `p`'s degree — and the response is not monotone, so the survey measures rather
than predicts. Full rules and the measured numbers: `LTMemory-int.md` §What drives a
curve's character.

## 2026-12-08 — the chain comes from the formula as written, not from its integral

The operator, 2026-12-08: "i must insist that we keep to the original formulae, not integrals or
speed curves unless there is no other way!"

**Settled.** A cubic chain is built from the record's formula **as it is written**:

- a position polynomial (`x = Q − P, y = Q + P` for the septic and solved-crossing families);
- the stored Bernstein control points (`params.nonic/quintic/points`);
- the family formula (`x = C^p·P`, `x = X(1 − Y²)`, `Σ A·ρ·R^t`, the gothic drawing's own record).

A **speed pair** `(u, v)` is integrated only when the record stores nothing else, and the JSON then
says so in its `tier`/`pipeline`. The stored rows are not the curve: `redo.md` §8 dropped "calling
the stored rows the curve", and R7 measures the gap — for **40 of 40** polynomial curves the rows
do not integrate to the printed formula.

**The derivative is never the formula — corrected 2026-12-09.** The operator: "the derivative is by
definition derivative, meaning coming from something else." A PH figure (14b–14d, fig13, mixed14,
figs 47–55, 57) is a curve whose derivative factors as `x′ = u² − v²`, `y′ = 2uv`; the speed is
`u² + v²`, a perfect square. The pair is **derived from the curve** and is a property of it, not
the source. Choosing `u, v` first is a construction method, but the curve it produces is the
position `x(t), y(t)` — the exact integral — and that is what the card prints. An earlier version
of this paragraph said those figures "print their formula _as_ a speed pair", which inverted the
order: a derivative is always of something. The Chebyshev pairs (`T2,T3`; `T3,T4`; `T4,T5`;
`T4,T7`; `T3,T5`) are positions too, and generally not PH, because `a⁴ + b⁴` is never a square.

**Measured 2026-12-08, before the fix:** 62 of the 145 exports were built from a speed pair, 56 of
them catalogue curves.

**How it was fixed the same evening.** `workbench/picks-formulae.json` already held the 40 printed
curves as `x(t)`, `y(t)`, origin, `t ∈ [0,1]`. `workbench/pick-formula-uids.json` links **47**
records to their printed formula — exact name first, then the shape compared in exact proportions
(each curve normalised to its own box, two-way Hausdorff; the real matches measure **0.000%**, the
nearest non-match **19%**, so the 0.5% cut is not delicate). A chain whose record is linked is built
from the printed formula and says `derivedFrom: "formula"`; the printed text is in its JSON. The
counts are now **118 formula, 11 control, 7 drawing, 9 rows**.

**The nine that seemed to have no formula were the second fault.** Every record's printed formula is
in `data/curves.json` (`formula.plain`, built by `app/src/lib/formula.js` as the exact integral of
its rows); the chain builder had only been reading `workbench/picks-formulae.json`. Reading the
record's own formula gave **127 formula chains and 0 rows chains**. And the claim that justified the
whole alarm — "for all 40 the rows do not integrate to the printed formula" — is false: exact
fractions give **37 of 40 equal**, with only `involute-fit`, `euler-fit` and `logspiral-fit` (decimal
fits) differing. `redo.md` R7 is corrected in place, and the lesson is `AGENTS.md` THE SECOND RULE:
a mathematical claim is computed before it is written down.

**The page was the deep half of the fault.** Fixing the description generator changed nothing on
`/plates` because the generated sentence had been **written into 212 database notes** in an earlier
run, and the page printed the note. `app/scripts/clean-generated-notes.mjs` removed exactly that
block (backup: `workbench/curve-notes.before-generated-clean.json`; no operator text was in it), and
the plate now prints the curve's **formula**, computed exactly from the record's own data by
`app/src/lib/formula.js` when the Note's `formula` slot is empty. `loadRegistry` also reads that slot.
A generated sentence must never be written back into the operator's note: the note is their words,
the description is generated on the page.

**The warning is data, not prose.** Every record with a speed pair (220 of them) carries
`speedNote`: "DO NOT USE FOR BEZIERS — these rows are the curve's derivative, not the curve…".
`scripts/warn_speed_rows.ts` sets it and `--check` fails when a rows record loses it; the chain
tests require every commercial chain's source and compare `state/CHAIN-SOURCES-int.md` with the
files, so a chain built from the wrong object cannot appear quietly.

**The rest of the chain work, recorded so it is not learned twice.**

- A rational curve (the hybrid, its double, the walkers, the mobiles) is exported on the projective
  chart `u = t/(1+t)`: one chart covers `t ∈ [0,∞]`, its mirror `[−∞,0]`, and the chart's control
  points are the power coefficients divided by `C(n,k)`. Weights stay positive, so the projected
  controls bound the drawing.
- The cubic through a rational span takes its handle lengths from the weight ratio
  (`n·w₁/w₀`), not `n`; otherwise a fit near a heavy control is slack.
- There is **no control-net bound** for a rational span; the exported error is measured at 65
  points per span and the split rule uses half the tolerance. The polynomial chains keep the
  proven bound.
- The SVG artboard is written in **millimetres** (`viewBox="0 0 w h"`). Store-grid coordinates
  (10⁷) in a viewBox pushed the path about 45% above its own frame in the browser — the fault the
  operator saw as "incorrect pictures" on the squiggles and the pringle. The exact store-grid
  controls stay in the JSON.
- The export list must read **both** registers: `Note.chosen` (catalogue curves) and
  `FigureNote.chosen` (figures on other pages). The zeta walk was missed because only the first was
  read.
- On the ledger, no curve is drawn twice, and `[CZ]` means a **zoom** (a shorter interval or a
  window), not an equal chain: `c-0001a` (own curve with offsets), `c-0057b` (full curve re-saved)
  and Fig. 57 (same geometry, own speed pair) are not copies.
- `/exp-survey/` stores a choice as one `FigureNote` row whose `source` is the candidate's roots
  spec; `/exp/` rebuilds from it. A second store (`exp/starred.json`) is a fault, not a fallback.

## 2026-12-16 — the vine desk: exact circles, growth warp anchored at the foot, fixed foliage, Born-style weights

Settled for the `/vine/` branch (operator, 2026-12-14 to 2026-12-16):

- **Circles only for now.** The vine is circular arcs and circles only, from one rational circle
  point `t = 1/3 → (4/5, 3/5)` and its exact swaps/sign flips; rational turns are 3-4-5, 7-24-25
  and quarter turns; the volute shrinks its radius by 4/5 each quarter turn. No ellipses, conic
  sections or higher-degree polynomials in this branch yet.
- **Black and white 2 pt lines; rectangles tall/wide/square**, bottom or side entry; no page
  margin declared (the shell owns the half-inch rule).
- **Growth warp must not reverse the vine.** The operator: the vine "is not reversed ... starts in
  the same place" and "the expansion begins at the beginning of the vine and expands as it grows
  ... if it is growing upward, the expansion occurs at the top". Presets put the Möbius pole on the
  upward axis ahead of the top tip (`0 + 5000i`, `0 + 3000i`, `0 + 2000i`) and subtract the image
  of the foot so the foot stays `(0,0)`; side poles that made it lopsided were rejected.
- **Leaves and berries have fixed sizes for now; counts may grow with curves.** Every leaf is
  54×18 (outline radius 90); every berry is a radius-8 2 pt circle at a volute end. Warping maps
  the strokes and leaf base but rebuilds each leaf at fixed size along the local conformal tangent
  rotation; berries keep fixed radius. Leaves and berries are independent toggles; berries were
  restored after being lost in the black-and-white conversion.
- **Harmony and variety.** Harmony is the shared alphabet (seed, rational turns, 4/5 volute law,
  one leaf size, one berry size, 2 pt line); variety is the ordered choices (branch node, tangent
  turn, arc, volute size/count/turn, warp, frame/entry). `/vine/` explains this in plain English
  first, then technically, with diagrams H1/Q1 and T1–T4.
- **Quantum-style weights are probabilities, not physics.** For each branch `q = cosθ + i sinθ`,
  amplitude `ψ = 1 + q`, Born weight `|ψ|²/Σ|ψ|²` exact in Gaussian rationals; the five shares sum
  to 1. They are a deterministic priority for extra curves/leaves/berries.
- **Next session:** bifurcation, chaos and catastrophe code on this branch.

## 2026-12-08 — the fitted three are quarantined, and their construction is a priority

The operator, on learning that the involute, the Euler spiral and the log spiral are polynomial fits:
"we spent days on those using pythagorean triangles chained to each other to approximate those.
those numbers cant be right... take them out of this page, make a separate page just for those
(euler-log-chains.html), and add to todo as a priority to recover all the calculations we made".

**Settled.**

- The three (`c-0015`, `c-0017`, `c-0018`) are **off `/cubic-chains/`** and have their own page,
  `/euler-log-chains/`, which says what they are: a fit stands in the place of an exact chained
  Pythagorean construction, and the chain follows the fit.
- Their chains say `tier: "fitted"` and carry the note; `/cubic-chains/` links to the page where
  they are carried (`CARRIED_ELSEWHERE` in `app/src/lib/cubic-exports.ts`).
- **The recovery is a priority** in `TODO.md`: the construction — rational turns from p-triples
  walked in sequence, rational miters, cubic seams (`pythagorean-spiral/`, `curve_lab/pyth_chain.py`,
  `curve_lab/euler_polygon.py`, `curve_lab/spine.py`, `scripts/discrete_clothoid.py`) — becomes the
  record's formula and the fit is kept only as a comparison, labelled a fit.
- The reason the exposed evidence matters: these are the only three of 40 row curves whose rows do
  not integrate to their printed formula, and that was the clue that the formula, not the rows, is
  the object.

## 2026-12-08 — the ledger groups by the formula, and only chosen curves are drawn

The operator: "the formulae are exact, the beziers are fitted for all of them, right?" and "did i or
did i not say to take Fig. 134 — mobile-k3-equal (c-0269) off? it is a sin function", then "move
Fig. 133 — u-bowl-gothic (c-0008a) to the same one with the euler spiral and log".

- **Two facts, kept apart.** The **formula** is exact for every chosen curve except the three fits;
  the **cubic chain** is a fit for every curve whose degree is above 3, because four control points
  cannot reproduce a degree-7 Bézier. The ledger's groups therefore name the _formula_ (polynomial,
  rational, sampled/drawing), each with one sentence saying that the chain's error is on the card,
  and a curve of degree three or less is the only case that reads 0.0000%.
- **The data says it too.** Each export's JSON carries `formulaKind` (polynomial, rational, fit,
  sampled, drawing) beside `tier` (the chain) and `derivedFrom`. A fit is decided by measurement:
  the record's rows do not integrate to its printed formula (the three), never by a decimal in the
  row or a `-fit` name.
- **Only chosen curves are drawn.** The ledger listed every `c-` file on disk, so `c-0269` (the
  two-vane mobile, a cos/sin formula) and `c-0008a` stayed after their choice was removed. The
  groups now filter on `Note.chosen`; a file on disk is not a choice.
- **The gothic arch is carried with the fitted three.** `/euler-log-chains/` holds the four curves
  whose chains are not drawn from an exact one-object formula: the involute, the Euler spiral, the
  log spiral (fits, to be replaced by the chained Pythagorean construction) and `c-0008a` (a cut
  middle and a mirrored arm, whose chain follows the desk's drawing).

## 2026-12-08 — the doubles and the gothic arch come from the formula too

The operator: "the formulae are right there. just use the formulae."

- **A double** is the named half of its hybrid, cut between the record's two `t` values, then that
  half mirrored in `y = x`: `c-0289`, `c-0298`, `c-0303`, `c-0310`, `c-0312` are built that way again
  (21–31 spans a side, 0.042–0.047% of the short side). Their stored paths were 1.8–9.7% of the
  figure away from their own formula (up to 25% the other way), so the path was the fault; it is now
  **re-drawn from the formula** by `scripts/redraw_double_paths.ts` (222 points each) and their
  plates are re-rendered from the new paths. The plate, the figure and the chain show one curve.
- **The gothic arch** `c-0008a` is one arm of its parent's printed formula on
  `t ∈ [0, 0.5 − share/2]`, reflected in the vertical line through the apex (8 + 8 spans, 0.0000%):
  the desk's drawing is no longer the chain's source.
- **Only the zeta walk remains a drawing** among the exports: its stations are exact rational
  points and the chain is the page's centripetal Catmull-Rom through them.

## 2026-12-17 — one repository, two workflow tracks (no repository split)

The operator: "consider if we should split the repo in 2 parts to avoid going over
context... we wont split the repo actually but just divide the workflow so that
context is not a problem... we reached 100% recently."

- **Decision:** keep one repository, app, database and check surface. Assign every
  `state/repo-status.json` area to one of two workflow tracks: `core` (engine,
  shell, database/record, catalogue/book/finder, rotation, Chebyshev, desks, photo,
  dormant legacy) or `variety` (variety main curves, variety vine, vine desk,
  variety turtle, variety solver, path analysis, rejected shape/RNG history).
- **Why not split the repository:** active areas share the exact core, shell,
  database and variety maths (`exact-rational.ts`, `svg.ts`, `chaos.ts`,
  `catastrophe.ts`, `mobius.ts`, `collision.ts`); pages link by URL and uid, not
  imports. A split would duplicate/version those pieces and add a second push
  and CI surface. The actual cost was the startup read load.
- **Implementation:** `state/TRACKS-int.md` records the chooser, short opening and
  session hygiene; `state/READING-core-int.md` and `state/READING-variety-int.md`
  are each capped at 140 lines and checked by `scripts/check_repo_status.mjs`
  (exactly two tracks, every area tracked, every area id named in its track list).
  `state/READING-int.md` keeps the full Tier 0/Tier 1/Tier 2 index for memory,
  plan, design and cross-track work; `/focus`, `/fhandon` and `/fstart` follow the
  short opening instead of reading all Tier 0 files every session.
- **Pruning:** `state/PRUNE-QUESTIONS-int.md` is the question list for labeling
  unclassified or oversized files and folders active/dormant/archive/rejected/
  external/local-generated; no deletion happens until the operator answers.
