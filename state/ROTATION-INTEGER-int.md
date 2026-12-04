# ROTATION-INTEGER-int — a 30° turn is an integer map, not a float rotation

Operator, 2026-12-04:

> "this is not simply a rotation 30 degrees but with an expansion or contraction, so an integer
> point say (1,1) is transformed to another integer point. there is no floating point or
> irrational number. the expansion and contraction trick is just to get rid of curve distortion."

The correction is accepted, and it is the whole point. A 30° turn here is **not** a Euclidean
rotation by a float `√3/2`. It is an **integer map of the triangular lattice** whose linear factor
is an expansion or a contraction. The expansion/contraction is what keeps the points whole and the
curve undistorted. This file records the arithmetic, the worked example, and the one limit: the
map belongs to the triangular lattice, not the square one.

## The claim in one line

On the triangular lattice, **30° expand then 30° contract** is the integer map

    (a, b) → (a − b, a)

which is a **60° turn at scale 1**. No floating point, no irrational number. Six copies at 60°
intervals close a ring.

## The lattice and the maps

Write a lattice point as `a + bω`, with `ω² = −1 − ω` and `1 + ω` a 60° turn. Its squared length
is the Eisenstein norm `a² − ab + b²`.

| operation | multiplier | map | length | angle |
|---|---|---|---|---|
| 60° stable | `1 + ω` | `(a − b, a)` | ×1 | 60° |
| 60° expand | `2(1 + ω)` | `(2a − 2b, 2a)` | ×2 | 60° |
| 60° contract | `(1 + ω)/2` | `((a − b)/2, a/2)` | ×1/2 | 60° |
| **30° expand** | `2 + ω` | `(2a − b, a + b)` | ×√3 | 30° |
| **30° contract** | `(2 + ω)/3` | `((2a − b)/3, (a + b)/3)` | ×1/√3 | 30° |

- **30° expand is integer for every integer point.** `2a − b` and `a + b` are whole numbers.
- **30° contract is integer only where the coordinates divide by 3.** On an arbitrary point it
  gives rational thirds, not integers. It is exact as a rational map, but it is not an integer map
  everywhere.
- **The pair is integer for every integer point.** Expand first, then contract:
  `(a, b) → (2a − b, a + b) → ((2(2a − b) − (a + b))/3, ((2a − b) + (a + b))/3) = (a − b, a)`.
  The expand output always satisfies the contract's divisibility, so the composition is whole.
  This is why the pair, not the contract alone, is the safe exact operation.

## Worked example

Start at the integer point `(1, 1)`:

    30° expand:   (2·1 − 1, 1 + 1) = (1, 2)      norm 1 → 3   (×√3)
    30° contract: ((2·1 − 2)/3, (1 + 2)/3) = (0, 1)   norm 3 → 1   (×1/√3)
    net:          (0, 1) = (1 − 1, 1)           60° at scale 1

Every number is whole. Another: `(2, 1) → (3, 3) → (1, 2)`, norms 3 → 9 → 3, and
`(1, 2) = (a − b, a)` is the 60° turn of `(2, 1)`.

The `√3` appears only when the lattice point is **drawn**, in the projection

    (a, b) → (a − b/2, (√3/2)·b).

That projection is the isometry of the triangular lattice. It is not part of the arithmetic and no
position is computed from it.

## Why this removes distortion

The integer map is an exact **similarity of the triangular lattice**: it rotates by 30° and changes
the lattice scale by √3. A curve whose ten control points are integer `(a, b)` points is mapped to
another curve of the same shape at that scale. The expand and the contract are reciprocal, so the
second step returns the size to 1:1; the net is a 60° turn, not a shrunken copy. Because the points
stay integers and the projection is the lattice isometry, the drawn curve is not sheared or
stretched. The expansion is a change of the lattice coordinates (`× (2 + ω)`), not a float scaling
of pixels.

## The ordinary square curves — the limit

A 30° integer similarity **does not exist on the square lattice**. A Gaussian integer `p + qi` has
angle `atan2(q, p)`; a 30° angle needs `cos 30° = √3/2`, which is not rational, so no integer
`p, q` gives it. The square lattice's exact integer turns are the 90° turn, the 45° expand/contract
`(1 + i)` and `(1 + i)/2`, and Pythagorean rational rotations (`3-4-5`, `5-12-13`, …). There is no
30° among them at any scale.

Therefore:

- An **ordinary square curve** cannot take the 30° integer step and keep its shape. Reading its
  `(x, y)` numbers as `(a, b)` changes the metric — that is the distortion. A float 30° rotation
  keeps the shape, but it is not this integer map and its points leave the integer grid.
- The 30° expand/contract pair belongs to **triangular-lattice curves**. The 45°/90° pair belongs
  to square curves. The 15° third display will combine a 45° square step and a 30° triangular step
  as two layers; that is a later piece.

## The ring

Six copies at 60° intervals: the 30° expand + 30° contract nets 60° at 1:1, so every copy is the
same size and the six legs meet. The 60° stable step is the same net in one step; the pair is the
same 60° turn done in two integer steps. The rotator lab's triangle display already has six 60°
copies of `tri-arch-500`, and its "turned" column reads 60, 120, 180, 240, 300, 360.

## One copy, two steps — the pair is not two petals

The operator's sentence is a transform of **one curve**:

    curve → 30° expand → 30° contract → the same curve at 60°, 1:1

The intermediate expanded curve is not a separate copy. If a table lists **copies**, the pair
belongs to one row's transform; splitting it into two rows draws the intermediate copy at ×√3 and
makes the petals alternate sizes. The net is the 60° stable map, so the six-petal ring uses one
60° stable step per copy. The pair is the two-step explanation of why that one step is exact, not
a second ring.

## The contract alone is not integer on every point

The 30° expand is integer everywhere. The 30° contract is integer only where `2a − b` and `a + b`
divide by 3; on the tri-arch's own feet, for example,

    (−250, 0) → (−500/3, −250/3)

which is exact as a rational point but **not** an integer point. The pair is integer everywhere
because the expand's output always satisfies the contract's divisibility. So a standalone
"30° contract" row is a rational half-step, not the integer pair. The lab's six 60° stable copies
avoid the issue; a standalone contract needs either the pair or a congruence check on the curve.
The same applies to the 60° contract (`÷2`) and the 45° contract (`÷2`): the contract is exact on a
sublattice, and the expand is what puts the points there.

## The square analogue

The square display has the same structure one rung down:

| half-step | pair | net |
|---|---|---|
| 45° expand ×√2 | 45° contract ×1/√2 | 90° stable at ×1 |
| 30° expand ×√3 | 30° contract ×1/√3 | 60° stable at ×1 |

That is why the square's 45 expand then 45 contract is a 90° turn. The current square table lists
those as **two rows**, so the copy between them is at ×√2: the petals alternate big/small. That is
a legitimate 1-2 design, but it is not the same as six equal copies. If equal copies are wanted,
each copy takes the **full step** (90° stable on the square, 60° stable on the triangle), not the
two half-steps as two rows.

## The 15° third display needs a scale budget

15° = 45° − 30°, but the sizes do not add: a 45° expand is ×√2 and a 30° expand is ×√3, and
√2/√3 is not 1. Combining a square step and a triangular step is a **two-layer** construction, and
the sequence must be chosen so the scales multiply to 1 over the 24 wedges. The angle is free; the
size is a separate equation. That is why the third display is not just a fourth menu item.

## The √3 is a label, not the map

The table and the readout print ×√3, ×√2 and degrees. Those are **descriptions** of the integer
maps. The point transform is the integer matrix over its divisor; the `√3` appears only in the
drawing projection. The lab's `angle` and `scale` are float readouts, and its closure check is a
float check; the arithmetic of the steps is integer. Do not let a readout become the map.

## What this does not claim

- It is not a float or irrational rotation.
- It does not put an ordinary square curve onto the triangular lattice without changing its shape.
- The 30° contract **alone** is exact only on the sublattice where `2a − b` and `a + b` divide by
  3; the expand + contract **pair** is exact on every integer point.
- The expansion is not a cosmetic scale: it changes the lattice coordinates by the integer factor
  `2 + ω`, and the contraction inverts that size change.

Related: `state/LACE-int.md` (the 1200 tiles and the regular series), `state/SPEC-rotator-lab-int.md`
(the two displays), `state/DESIGN-int.md` §2026-12-04.
