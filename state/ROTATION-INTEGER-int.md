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
| **−30° expand** | `1 − ω` | `(a + b, −a + 2b)` | ×√3 | −30° |
| **−30° contract** | `(1 − ω)/3` | `((a + b)/3, (−a + 2b)/3)` | ×1/√3 | −30° |

- **30° expand is integer for every integer point.** `2a − b` and `a + b` are whole numbers.
- **30° contract is integer only where the coordinates divide by 3.** On an arbitrary point it
  gives rational thirds, not integers. It is exact as a rational map, but it is not an integer map
  everywhere.
- **The pair is integer for every integer point.** Expand first, then contract:
  `(a, b) → (2a − b, a + b) → ((2(2a − b) − (a + b))/3, ((2a − b) + (a + b))/3) = (a − b, a)`.
  The expand output always satisfies the contract's divisibility, so the composition is whole.
  This is why the pair, not the contract alone, is the safe exact operation.

## The square maps

The square steps are the same kind of object: a 2×2 integer matrix over a divisor.

| operation | multiplier | matrix / divisor | length | angle |
|---|---|---|---|---|
| 90° stable | `i` | `[[0, −1], [1, 0]] / 1` | ×1 | 90° |
| 45° expand | `1 + i` | `[[1, −1], [1, 1]] / 1` | ×√2 | 45° |
| 45° contract | `(1 + i)/2` | `[[1, −1], [1, 1]] / 2` | ×1/√2 | 45° |
| 90° expand / contract | `2i` / `i/2` | `[[0, −1], [1, 0]] / 1` or `/ 2` | ×2 / ×0.5 | 90° |

The **90°** matrix is `[[0, −1], [1, 0]]`; applied to a point it is `(x, y) → (−y, x)`, with no
division. It is orthogonal (`MᵀM = I`, determinant 1), so it rotates the curve with **no
distortion**. The 45° expand and contract are the same non-orthogonal matrix over 1 or 2; their
pair is the 90° stable. The `√2` is a label: the draw is the matrix product.

## Worked example

Start at the integer point `(1, 1)`:

    30° expand:   (2·1 − 1, 1 + 1) = (1, 2)      norm 1 → 3   (×√3)
    30° contract: ((2·1 − 2)/3, (1 + 2)/3) = (0, 1)   norm 3 → 1   (×1/√3)
    net:          (0, 1) = (1 − 1, 1)           60° at scale 1

Every number is whole. Another: `(2, 1) → (3, 3) → (1, 2)`, norms 3 → 9 → 3, and
`(1, 2) = (a − b, a)` is the 60° turn of `(2, 1)`.

The **−30 pair** is the same with the conjugate: `(1, 0) → (1, −1) → (0, −1)`; it is the −60°
stable step `[[0, 1], [−1, 1]]`. The +30 pair and the −30 pair are both exact integer maps.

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

## The ordinary square curves — what survives, and what does not

A 30° **Euclidean** similarity with integer points does **not** exist on the square lattice: a
Gaussian integer `p + qi` has angle `atan2(q, p)`, and 30° needs `cos 30° = √3/2`, which is
irrational. The square's exact integer similarities are 90°, 45° expand/contract and Pythagorean
rational rotations.

That is **not** the same as saying the integer points cannot be moved. The triangular 30° maps
are integer matrices, so they send every square integer point to an integer point: the +30 pair
sends `(1, 0) → (2, 1) → (1, 1)`. The points survive. What does **not** survive is the **square
drawing's shape**: the triangular map is a similarity of the triangular lattice, not of the
square one, so the square projection shears.

The precise statement:

- **The integer points survive** any composition of the integer maps, when the divisions are
  exact. This is the operator's point, and it is right.
- **The shape is a property of the basis.** The same integers drawn in the square projection and
  in the triangular projection are two different shapes. A map preserves the shape only of the
  lattice it is a similarity of.
- **The triangle display uses triangular curves** so that its drawing and its maps share a basis.
  An ordinary square curve can be **redesigned** in `(a, b)` if it is wanted there; reading its
  square points in the triangular basis is the distortion.

My earlier sentence "the ordinary square curves cannot take the 30° integer step and keep their
shape" was too broad. The integer step is possible; the **square** shape is not.

## The operator's +90, −30 expanded, −30 contracted — tested

The operator's clarification is right about the pair:

- **−30 expanded** (triangular) is `(a, b) → (a + b, −a + 2b)`, length ×√3, angle −30°,
  integer everywhere.
- **−30 contracted** is the same map divided by 3, `((a + b)/3, (−a + 2b)/3)`, length ×1/√3,
  angle −30°.
- The **pair** is `(a, b) → (b, −a + b)` — a **−60° stable turn** at scale 1. On `(1, 0)`:
  `(1, −1) → (0, −1)`. Every number is whole, and the pair is a **triangular similarity**: no
  distortion in the triangular projection.

The +90°, however, is a **square** similarity: `(x, y) → (−y, x)`. It is **not** a triangular
similarity (90° is not a symmetry of the triangular lattice). The full sequence therefore mixes
two bases, and the mixed composition is:

    +90 (square) then −60 (triangular) = [[1, 0], [1, 1]]

on `(1, 0) → (1, 1)` and `(0, 1) → (0, 1)`. The angle between those two images is **45°**, not
90°; the map is a **shear**, not a similarity. The integer points survive, the shape does not.
The "30°" is the angle of the linear map, not a 30° rotation of the curve.

So the honest reading is:

- The **−30 expanded + −30 contracted pair** is exact, integer and undistorted **on the
  triangular lattice**.
- The **+90** is exact, integer and undistorted **on the square lattice**.
- The **composition** is a shear in both projections; it cannot be a single-curve 30° step.
- A mixed 30°/15° pattern is the **third display**: a square layer and a triangular layer, each
  transformed in its own basis and drawn in its own projection. The layers are exact; the
  combination is a construction, not one curve's transform.

## The p-triple — tested

The same distinction settles the 7/24 example.

- **Expand by 24 + 7i** is an integer square similarity: `(x, y) → (24x − 7y, 7x + 24y)`,
  length ×25, angle 16.26°.
- The **same-angle contract** with the reciprocal scale is that map divided by 625.
- On `(1, 0)`: expand `(24, 7)`; the pair gives `(527/625, 336/625) = (0.8432, 0.5376)`. The
  shape is a unit rotation at **32.52°** (slope `336/527`, not `14/24`), but the final points are
  **rational**, not integers.
- The **expand alone** is integer; the **pair** is a unit similarity with a denominator. It is
  shape-exact but not an integer map for arbitrary points.

Why 45° and 30° are special: their **double** angles (90° and 60°) are lattice symmetries, and
the divisor cancels in the composed matrix (2 for the square, 3 for the triangular). A general
p-triple's double angle is not a lattice symmetry, so its pair keeps the shape but not the
integer points.

## The lab guard

The page checks every repeated lattice point with `allInteger`; a chain with rational points
says so and refuses the save. The route also refuses rational `latticeRings`. This is the
"no floating point" rule enforced where the table can produce a standalone contract: the pair
(the full stable step) is exact everywhere; a contract alone is exact only on its sublattice.

## What can be offered, without lying

| display | exact steps at 1:1 | half-steps (scale) |
|---|---|---|
| square | 90° stable; 45 expand + 45 contract = 90 | 45° expand ×√2, 45° contract ×1/√2 |
| triangle | 60° stable; 30 expand + 30 contract = 60 | 30° expand ×√3, 30° contract ×1/√3 |

- **A 30° step at 1:1 is not a single-lattice similarity.** The 30° steps are half-steps with a
  scale; their pair is the 60° stable. A 30° **stable** does not exist on either lattice.
- **A 15° step at 1:1 is not a single-lattice similarity.** It is the difference of a 45° square
  step and a 30° triangular step; the composition is a shear, and the 15° pattern is the
  two-layer third display.
- **A general p-triple expand** is a valid integer expand; its same-angle contract is rational,
  not integer for arbitrary points. The 45/30 half-symmetries are the integer exceptions.
- **A contract alone** is exact only on the sublattice where its divisor divides; the expand is
  what puts the points there. The pair is exact everywhere.

The dropdown can therefore offer, on the square display, 45 expand / 45 contract / 90 stable, and
on the triangle display 30 expand / 30 contract / 60 stable — with the pair explained as the full
step. It cannot honestly offer a 30° stable or a 15° stable on one curve.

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

## The third display — built 2026-12-04

`/rotator-mixed/` and `app/src/lib/mixed.ts` implement the steps:

- **60°** — one triangular stable row, six equal copies at 1:1.
- **30°** — `90° − 30E − 30C`: the 90° square step, then the triangular 30° expand and 30°
  contract. The net is `[[1, 0], [1, 1]]`, a shear at 1:1; the base is sheared once and the
  twelve 30° copies are the same size.
- **15°** — `90° − 45° − 30°`: the 90° square, the −45° square, the −30° triangular. The net is
  `[[2, 0], [1, 3]]`, a shear at ×√6; the base is sheared and scaled once and the twenty 15°
  copies are the same size. Twenty copies at 15° cover 300°, so the arc is open; 24 close.

The ordinary square curve is read as `(a, b)` and drawn with the triangular projection. The
sheared bases keep whole-number points; the copies are equal-size screen rotations of the
base. The live page has an **individual-curves table**: every copy with its letter, base, name,
face, angle, size and S/E reverse. The frozen 2026-12-04 copy without the table is
`/rotator-mixed-exp/`. The page prints the net matrix over its divisor. The rotations are **calculated at draw
time**; no rotation table is saved, because the formula is the record and a saved set would be
a second copy that can drift. The page is static, for screen or print.

## What this does not claim

- It is not a float or irrational rotation.
- It does not put an ordinary square curve onto the triangular lattice without changing its shape.
- The 30° contract **alone** is exact only on the sublattice where `2a − b` and `a + b` divide by
  3; the expand + contract **pair** is exact on every integer point.
- The expansion is not a cosmetic scale: it changes the lattice coordinates by the integer factor
  `2 + ω`, and the contraction inverts that size change.

Related: `state/LACE-int.md` (the 1200 tiles and the regular series), `state/SPEC-rotator-lab-int.md`
(the two displays), `state/DESIGN-int.md` §2026-12-04.
