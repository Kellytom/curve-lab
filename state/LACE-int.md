# LACE-int — the 1200 series, the decisions behind it, and which may change

Written 2026-12-03, after the first seven tiles. The operator: "record everything and the
reasons why some decisions were made, and which decisions could change. The reason is
because we need 1 to 2 curves, and we need to make them proportional. Sometimes we will
rotate 1 curve so the leg distance could probably be anything (5n) but sometimes we will
rotate 2 curves together that have an additive distance."

This file is the record. `state/DESIGN-int.md` holds the decisions that bind the whole
project; this one holds the lace work, so the two do not argue at cross purposes.

## 1 · What the work is for

A **tile** is one curve, placed on a lattice, that will be **turned and repeated** to make a
lace or doily: four copies at 90° for a square-lattice ring, or one and two curves in
sequence (`1 2 1 2 1 2`) where the join distance is the **sum** of the two leg distances.

Two cases, and they ask different things of the numbers:

| case | what must be exact | what is free |
|---|---|---|
| **one curve, turned four times** | the leg distance is a multiple of 5, so a 3-4-5 turn keeps whole pixels | the leg distance itself: anything of the form 5n |
| **two curves, turned together** | the **sum** of the two leg distances is a multiple of 5 (e.g. 500 + 600 = 1100) | each leg distance, as long as the sum divides by 5 |

So "500 everywhere" is not required by the single-curve case. It is a choice, not a law.

## 2 · The decisions, with the reason each was made

**The lattice is 12 cells wide by h cells tall, and the tile is 1200 wide.**

- Operator, 2026-12-03: "if the families of curves fit roughly on a 12x12 grid, we can go
  with that; obviously some might be shorter (12x5) others might be longer (12x18)."
- **1200 rather than 600**: the cell is 100, so one cell is one decimal place of the design;
  500 has more useful divisors than 250 (2²·5³ against 2·5³). Both divide by 5, so the
  choice was roundness, not correctness.
- The cell is **not square**: 1200/12 = 100 wide, h/12 tall. The lattice is about
  *fractions*, not squares — a control point at 3/12 of the width and 6/12 of the height is
  on the lattice whatever the pixel size.

**The tile is the control box, not the curve box.** The handles must sit on cells; the curve
inside is whatever the handles make. This is why the tile is 1200 × 1366 for amper while its
curve is smaller.

**Legs are on half cells; rows are on whole cells or halves.** wave-1200: legs at 3.5 and 8.5
cells (500 apart), rows at 0, 6, 12. The halves are deliberate — the operator's own words:
"if they are simply 1/2 that is another grid."

**The curve is centred on (0, 0).** Operator, 2026-12-03: "make sure you precenter the curve
on 0 0 ... the centre of the display x y is 0 0." The grid's origin is the display's centre,
and it stays centred when a handle widens it. A quarter turn is therefore one integer step:

```
x′ = −y        y′ = x
```

**Only curves that are nonics already may join the series.** A curve of degree 10, 11, 13 or
15 cannot be a ten-point curve at any placement — the even–odd split says so exactly (the
content degree reaches 5, 6 or 7, and the split of a nonic reaches only 4). A least-squares
fit was tried on all 130 high-rated curves and measured: **median 372 px of 1200 (31 %)**.
Those 56 records were deleted rather than kept as approximations.

**Rotation is exact only at 90° on this lattice.** A rational rotation is a Gaussian integer;
the only roots of unity in ℚ(i) are ±1 and ±i. So four copies close exactly, and three, five,
six or eight do not. A six-fold lace needs the triangular lattice (Eisenstein integers), where
60° *is* a root of unity. This is arithmetic, not a limitation of the code.

## 3 · What has been built

| uid | name | design box | leg distance | rows | curve move from the original |
|---|---|---|---|---|---|
| c-0022j | wave-1200 | 1200 × 360 | **500** | 0/6/12 | hand-built |
| c-0022k | wave3-balance-1200 | 1200 × 373 | 500 | 0/6/12 | 14.2 px |
| c-0010c | m-arch-line-1200 | 1200 × 1071 | 500 | 0/6/12 | 11.4 px |
| c-0026a | w-arch-knot-big-1200 | 1200 × 1071 | 500 | 0/6/12 | 11.4 px |
| c-0001b | amper-1200 | 1200 × 1366 | **600** | 0/6/12 | 32.2 px |
| c-0012d | m-side-wave-1200 | 1200 × 919 | **600** | 0/6/12 | 15.2 px |
| c-0019a | knot-loop-6-1200 | 1200 × 1178 | **750** | 0/6/12 | 16.8 px |

All seven open from their uid with ten points and no page errors. The column's **leg
distance is the design box's across-distance** (500, 600 or 750), and it is a multiple of 5,
so a 3-4-5 turn on that vector stays whole. The **straight chord between the feet** is longer
when the feet sit on different rows, and the rotator lab prints that chord: `m-arch-line-1200`
is 500 across and 625 up, so its chord is **800.391**, and its pair sums are not multiples of
5. The 5-grid rule belongs to the chord a Machin pair will carry; the 90° turn needs no
division and is exact for every tile. See `state/SPEC-rotator-lab-int.md`.

**The regularized series, 2026-12-03.** The seven tiles were re-placed so every chord is
**level and exactly 500**, centred on 0 0, and snapped to 50 (half a 100 cell). The map is a
similarity written without trigonometry: `x' = (500/L2)(dx·qx + dy·qy)`,
`y' = (500/L2)(−dy·qx + dx·qy)` with `d = E − S`, `L2 = d·d` and `q = p − midpoint`. Each new
record keeps `params.nonic.original` (the ten points before), `params.nonic.regular` (the
chord, the angle, the matrix, the leg, the grid and the snap move) and an **identity**
`transform`: the rotation is provenance, not a display turn. The largest snap was 30.4 units.

| uid | name | turned | snapped |
|---|---|---|---|
| c-0022b | wave3-balance-500r | −180.00° | 18.9 |
| c-0001c | amper-500r | −15.89° | 26.3 |
| c-0010d | m-arch-line-500r | −128.66° | 24.7 |
| c-0012e | m-side-wave-500r | +123.14° | 30.4 |
| c-0019b | knot-loop-6-500r | +122.48° | 27.1 |
| c-0026b | w-arch-knot-big-500r | +128.66° | 24.7 |
| c-0010bb | pringle-500r | −100.57° | 20.9 |

`/lace/` prefers a `-500r` tile for its parent curve. The old 1200 tiles are kept: they are
the "before" of the rotation and the source of every `original` block.

## 4 · The decisions that could change, and what each would cost

| decision | why it might change | the cost if it does |
|---|---|---|
| **leg distance per curve (500/600/750)** | **superseded 2026-12-03**: the regularized series scales the whole curve so every chord is 500 (a similarity, so no stretch), at the cost of rotating each curve and snapping it | the old tiles remain; the new ones are 500 for all |
| **the tile is the control box** | a reader may want the tile to be the *curve's* box | the handles then leave the cells, which is the whole point of the lattice |
| **1200 wide** | 600 halves everything if the numbers feel large | every leg distance halves; the ratios are unchanged |
| **halves allowed on rows** | a stricter lattice wants whole cells only | the middle row moves off the exact half; each curve changes by a few px |
| **square-lattice symmetry (4-fold)** | a six-fold doily is the other classic lace | needs the triangular lattice; every coordinate is rewritten in a new basis |
| **curves above degree 9 stay out** | a lace may want a 11- or 15-degree curve | needs a higher-degree lab (11, 13, 15 points), a real build |
| **the curve is centred, not the design box** | a rotation about the design's centre instead | the curve then sits off-centre inside each petal |

## 5 · What is built, and what is not proved yet

- **The rotation is built: `/rotator-lab/`** (2026-12-03). It is now a **lettered chain
  table**: A, B, C…, each with a curve, a face, the turn after it, expand/contract/stable
  and a reverse. The chain is walked once and repeated by its net transform; open is a
  first-class result and is stated. The maths is `app/src/lib/chain.ts`; the save plan is
  `app/src/lib/rotator-record.ts`; the clean description is
  `state/SPEC-rotator-lab-int.md`.
- **Two displays.** Square holds 45°/90° (Gaussian); triangle holds 30°/60° (Eisenstein).
  The 15° wedge is the third display, combining a 45° square step and a 30° triangular
  step (24 wedges), and is not built yet.
- **The proof is point by point.** `tests/js/chain.test.ts` applies the step matrices and
  checks the net angle/scale and the closure; `regularize.test.ts` checks the feet, the
  500 chord and the kept original. `app/scripts/check-rotator-lab.mjs` reads the page's
  own state in a browser: the square A/B chain closes at 90° in four repeats, the triangle
  holds six 60° copies (60/120/180/240/300/360) and closes in one, and an open chain is drawn
  and indicated.
- **The curves are regularized** (see §3): every `-500r` chord is level and 500, with the
  original and the rotation stored. The **12 × 12 control-point redesign** is still
  unfinished; the operator: "that is unfinished but we can start on the rotator code with
  what we have."
- `scripts/check-nonic-lab.mjs` is still red on four checks: it measures dots by their
  model attributes while a fitted view draws them transformed. The page is right by hand.
