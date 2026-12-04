# SPEC — the rotator lab (`/rotator-lab/`)

**Status, 2026-12-03:** the chain table, the square and triangle displays, and the save are
built. The 1200 tiles are the input; the seven regularized `-500r` tiles are the default.

**The operator:** "we are going to start rotating and chaining curves together... make it a
separate lab 'Rotator Lab'." Then: "Each curve gets a letter, and over 26 gets 2 letters. There
is a table with the ability to input essential information on each curve relative to the
others." And: "dont worry if they dont close... that is a serious option, and just has to be
indicated." And: "some of the curves will have to be rotated to conform to the x axis... use
best practice to keep track of the rotation and the original."

**The page:** `app/src/pages/rotator-lab.astro`.
**The maths:** `app/src/lib/chain.ts` (the letters, the steps, the walk, the closure).
**The triangular tiles:** `workbench/triangle-list.json`, made by
`app/scripts/make-triangle-tile.mjs`; the first is `c-0001d tri-arch-500`, ten `(a, b)` points.
**The regularizer:** `app/src/lib/regularize.ts` (level the feet, 500 apart, keep the original).
**The record plan:** `app/src/lib/rotator-record.ts`; the route `app/src/pages/api/rotator-lab.ts`.
**The test:** `tests/js/chain.test.ts`, `tests/js/regularize.test.ts`,
`tests/js/rotator-record.test.ts`; the live check `app/scripts/check-rotator-lab.mjs`.

## The table

The table opens with the **eight curves of the four-pair ring**, one row per curve, so each
can be flipped or retuned on its own. It is lettered by position: A, B, … Z, AA, AB. Each row
holds:

| field | meaning |
|---|---|
| **curve** | one of the 1200 tiles, by uid |
| **name** | the curve's own name, prefilled from the tile and editable |
| **faces** | right or left: the side the curve is convex toward, against its own chord |
| **change** | the turn **after** this curve: 45° or 90° on the square display, 30° or 60° on the triangle |
| **turned** | the cumulative turn after this row (60, 120, 180, 240, 300, 360 for the six 60° copies) |
| **size** | expand, contract or stable |
| **S/E** | reverse the start and the end |

The name is automatic at first and then the operator's: changing the curve refills it; typing
in the name box keeps it, and the record stores the typed name. Every variable on the row is
kept; a name is not a display label only.

The row's step is the step **after** that curve: A's 45° expand carries the pen into B. The
chain is walked once, then repeated by its **net transform** until it closes; the number of
repeats is chosen in the `repeats` menu (`auto` uses the closing count, or 1–12).

**Facing is measured, not guessed.** `orientationOf` takes the point of the sampled curve
furthest from its own chord and asks which side it is on. The table prints the measured face
beside the one asked for. Choosing a face sets the reverse so the curve matches it; a manual
reverse can override it and the mismatch is then shown.

## The two displays

**Square.** 45° and 90°, as Gaussian maps:

| step | matrix / divisor | map | size |
|---|---|---|---|
| 45° expand | `[[1, −1], [1, 1]] / 1` | `(x, y) → (x − y, x + y)` | ×√2 |
| 45° contract | `[[1, −1], [1, 1]] / 2` | the same, divided by 2 | ×1/√2 |
| 90° stable | `[[0, −1], [1, 0]] / 1` | `(x, y) → (−y, x)` | ×1 |
| 90° expand / contract | the quarter-turn matrix over 1 or 2 | ×2 / ÷2 | ×2 / ×0.5 |

The **90° matrix is orthogonal** (`MᵀM = I`, determinant 1), so it rotates the curve with no
distortion. A 45° turn that keeps the size is **not** offered: it is not a whole-number map.

**Triangle.** 30° and 60° in Eisenstein coordinates `(a, b)`, with `ω² = −1 − ω`:

| step | matrix / divisor | map | size |
|---|---|---|---|
| 60° stable | `[[1, −1], [1, 0]] / 1` | `(a, b) → (a − b, a)` | ×1 |
| 60° expand / contract | the same matrix over 1 or 2 | ×2 / ÷2 | ×2 / ×0.5 |
| 30° expand | `[[2, −1], [1, 1]] / 1` | `(a, b) → (2a − b, a + b)` | ×√3 |
| 30° contract | `[[2, −1], [1, 1]] / 3` | the same, divided by 3 | ×1/√3 |
| −30° expand | `[[1, 1], [−1, 2]] / 1` | `(a, b) → (a + b, −a + 2b)` | ×√3 |
| −30° contract | `[[1, 1], [−1, 2]] / 3` | the same, divided by 3 | ×1/√3 |

A 30° turn that keeps the size is **not** offered: it is not a whole-number map. The triangle
tab has its **own curve set**, designed in `(a, b)`: `tri-arch-500` (uid `c-0001d`) is ten
Eisenstein control points whose screen control points are a symmetric arch. The drawing applies
`(a, b) → (a − b/2, √3/2 b)`, the isometry of the triangular lattice, so the curve is not
distorted. The square tiles belong to the square display; they are not reinterpreted as
triangular coordinates (that was the distortion).

**The mixed sequence is a shear, not a 30° rotation.** The +90° square matrix followed by the
−30° expand and −30° contract (the −60° triangular stable) is
`[[0, 1], [−1, 1]] · [[0, −1], [1, 0]] = [[1, 0], [1, 1]]`: `(1, 0) → (1, 1)`,
`(0, 1) → (0, 1)`, a right angle becomes 45°. The integer points survive; the shape does not.
The 15°/30° mixed pattern is therefore the **two-layer third display**, not a single curve's
step. The p-triple 7/24 expand is an integer square map; its same-angle contract leaves rational
points (`(1, 0) → (527/625, 336/625)`), a unit rotation at 32.52°, not integers. The 45° and 30°
pairs are special: their double angles (90°, 60°) are lattice symmetries and the divisor cancels.

## The walk and the closure

- The first curve starts at the origin. Each later curve's start meets the previous curve's
  end after the previous row's turn and scale.
- The square default is eight rows alternating A/B: 45° expand then 45° contract is 90° a
  pair, so four pairs make one turn, end at the origin, and close in **one repeat**. The
  triangle default is **six copies at 60° stable**: the "turned" column reads 60, 120, 180,
  240, 300, 360, the end is the origin, and it closes in **one repeat**.
- The net transform after the walk is a similarity `A`. The chain repeats by `A`; it closes
  when `A^k` is the identity for some `k ≤ 12`.
- **Open is a first-class result.** The page draws the repeats asked for and states the net
  turn, the scale and whether those repeats close. It never forces a ring. `closed` in the
  record means the **drawn** repeats form a ring; a chain that can close at 6 but is drawn 3
  times is stored as open.
- The readout prints the net angle, the net scale, the **net matrix over its divisor**
  (`[m0, m1; m2, m3] / d`), the repeats and the percentage of joins that meet.
- **A chain whose repeated lattice points are not integers is refused.** The page checks
  `allInteger`; a standalone contract can leave rational points (the pair is the exact step),
  and the page says "rational points: a contract needs its expand" and will not save. The route
  also refuses rational `latticeRings`.

## The input tiles, and the unfinished 12 × 12 work

The seven `-500r` tiles are the regularized series: each was rotated so its chord is level,
scaled so the straight distance between the feet is 500, and snapped to the half-cell grid
(50). The rotation and the original ten points are kept on the tile record:

- `params.nonic.original` — the ten points before the rotation;
- `params.nonic.regular` — the chord, the angle, the matrix, the leg, the grid and the snap move;
- `library.transform` — **identity**: the rotation is provenance, not a display turn.

A **triangular** tile is different in kind: its `params.nonic.points` are `(a, b)`, and its
stored `path` is the projection `(a − b/2, √3/2 b)`, so `/plates` and `/figures` draw the
same curve the lab draws. `params.nonic.lattice: "triangle"` says which basis the integers are
in. The first is `c-0001d tri-arch-500`; `workbench/triangle-list.json` lists the set.

The **12 × 12 control-point redesign** (redefining the curves so they fit the grid by changing
the control points) is unfinished. The current regularizer levels and scales the existing
tiles; it does not redesign them. That is the next curve-side job.

## Rules, each with a check

- [x] Letters are A…Z then AA, AB. Check: `chain.test.ts` (`letterOf`).
- [x] The square steps are the exact Gaussian maps; the triangle steps are the exact Eisenstein
      maps. Check: `chain.test.ts` compares the points.
- [x] A 45° or 30° size-keeping turn is refused with its reason; 15° is refused as a mixed step.
      Check: `chain.test.ts`.
- [x] A 45° expand followed by a 45° contract is 90° at ×1 and closes in 4 repeats. Check:
      `chain.test.ts`; the live check reads the page's state (2 rows, 4 repeats, 8 curves).
- [x] The triangle display uses the triangular tile set and closes in one repeat: six 60°
      stable copies of `tri-arch-500`, cumulative 60/120/180/240/300/360. Check:
      `check-rotator-lab.mjs` (6 rows, 6 paths, 1 repeat, 0°).
- [x] An open chain is drawn and indicated, not refused. Check: `check-rotator-lab.mjs` makes
      the chain open, reads "open", draws 3 repeats and counts 9 paths.
- [x] Every tile's two feet are level, 500 apart and on 50. Check: `regularize.test.ts` and the
      seven `-500r` records' `regular` block.
- [x] The save keeps the table, the screen rings and the lattice rings; the name is a key.
      Check: `rotator-record.test.ts`; a dry POST returns the record.
- [x] The page has one `<main>`, the half-inch margin and no page error. Check:
      `check-pages.mjs /rotator-lab/`.

## What is not built

- The 15°/24-fold **third display** (square and triangle combined).
- More triangular tiles: only `tri-arch-500` exists; the table uses it eight times. The
  triangular family needs the same design pass as the square tiles.
- The **12 × 12 control-point redesign** of the tiles.
- Loading a saved chain **by uid into the table** uses the embedded saved list; a chain saved
  after the page was built needs one reload, which the dev server does on the next request.
