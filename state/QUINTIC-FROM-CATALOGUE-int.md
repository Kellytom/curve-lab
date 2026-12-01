# From a catalogue curve to a chain of Beziers — the algorithm

The theory is the procedure: where to cut, and how the control points are placed.
Numbers belong to measurement, not here.

## In plain words

A curve here is a pen moving from one end to the other. It has a speed sideways
and a speed up, both short formulas. Wherever one of those speeds is zero the pen
turns or goes flat; wherever the bend flips over the curve changes which way it
curves. Those moments, plus the middle and the two ends, are where we cut.

Each piece between cuts goes one way only: it does not double back and it does not
change its bend inside. On each piece we place the handles of a Bezier curve. The
ends stay exactly where the curve's ends are, and the inner handles point the way
the curve is moving there, with lengths set by the piece. The six-handle and
eight-handle versions do the same, and their extra handles also take the bend into
account.

Two neighbouring pieces are built from the same point of the same curve, so they
meet moving the same way. Nothing has to be smoothed afterwards.

The nine, seven, five and three versions are built on the same cuts, so their
joins line up and one can replace another without moving a join. On a symmetric
curve only one side is built; the other side is the mirror.

The technical description follows.

## The words

| standard term | project word | means |
| --- | --- | --- |
| degree of a polynomial | — | highest power: cubic 3, quintic 5. |
| speed polynomial | speed | `x'(t)`, `y'(t)`: how fast the point moves. |
| stationary point | **station** | a moment when a speed is zero. |
| root of multiplicity 2 | doubled station | the speed touches zero and turns back. |
| inflection | — | where the curve stops bending one way and starts bending the other. |
| control point | — | one of the numbers that defines a Bezier curve. |
| cubic / quintic / septic | — | 4 / 6 / 8 control points. |
| node | join | a cut point, shared by two pieces. |

Degree is always qualified: the catalogue's "degree 5" is the **speed** degree; the
**position** is one higher.

## 1. What the curve is

A point moves over `t` from 0 to 1 with a sideways speed and an upward speed, both
polynomials with integer coefficients. The position is their integral.

The speeds vanish at the **stationary points**. A repeated factor is a flat spot.
The degree is the sum of the multiplicities. That is the whole construction.

## 2. Where to cut

The cut points are the curve's own points, not chosen fractions:

1. **the roots of `x'`** in (0,1) — the moments the point stops moving sideways;
2. **the roots of `y'`** in (0,1) — the moments it stops moving up;
3. **the roots of `x'y'' − y'x''`** in (0,1) — the inflections;
4. **t = 1/2** — the symmetry point, when the curve has one;
5. the endpoints 0 and 1.

The roots are exact: the speeds are integer polynomials, so rational roots are
found by division and the rest by Sturm's method to the working precision. Sort
the list and remove duplicates.

Between two consecutive cuts the piece moves one way in x and one way in y and has
no inflection inside. That is the standard segmentation every drawing tool uses:
it makes each piece monotone, so no piece doubles back and no piece changes its
bend inside.

The symmetry is used here: build the pieces on one side of `t = 1/2`, mirror their
control points, and the other side is exact.

## 3. The control points

On a piece `[a, b]`, let `h = b − a`. Write `f`, `f'`, `f''`, `f'''` for the
position and its derivatives at the piece ends. The control points are the standard
Hermite-to-Bezier conversion — the same one every vector editor uses, not a fit:

**Cubic, 4 points**

```
P0 = f(a)
P1 = P0 + (h/3) f'(a)
P2 = P3 − (h/3) f'(b)
P3 = f(b)
```

**Quintic, 6 points**

```
P0 = f(a)
P1 = P0 + (h/5) f'(a)
P2 = P0 + (2h/5) f'(a) + (h²/20) f''(a)
P3 = P5 − (2h/5) f'(b) + (h²/20) f''(b)
P4 = P5 − (h/5) f'(b)
P5 = f(b)
```

**Septic, 8 points**

```
P0 = f(a)
P1 = P0 + (h/7) f'(a)
P2 = P0 + (2h/7) f'(a) + (h²/42) f''(a)
P3 = P0 + (3h/7) f'(a) + (h²/14) f''(a) + (h³/210) f'''(a)
P4 = P7 − (3h/7) f'(b) + (h²/14) f''(b) − (h³/210) f'''(b)
P5 = P7 − (2h/7) f'(b) + (h²/42) f''(b)
P6 = P7 − (h/7) f'(b)
P7 = f(b)
```

The higher the rung, the more derivatives the ends carry. The cubic carries the
first, the quintic the second, the septic the third.

## 4. The joins

Two neighbouring pieces are built from the same curve, at the same cut. They
therefore share `f`, `f'`, and — at the higher rungs — `f''` and `f'''` at that
point. The join is smooth in the same order as the control points: the cubic chain
is C1, the quintic C2, the septic C3, without any correction step.

## 5. The chains share their nodes

The four chains (nine, seven, five, three) are built on the same cut list. Node
`i` of the cubic chain is the same point as node `i` of the quintic chain, so one
rung can be exchanged for another without moving a single join.

The order of work is fixed:

1. compute the cuts (§2);
2. for each rung, fill the control points on each piece (§3);
3. emit the chain.

## 6. Checks, each able to fail

| check | passes when |
| --- | --- |
| cuts | every piece is monotone in x and y, and has no inflection inside |
| endpoints | `P0` and the last point equal the curve's endpoints exactly |
| derivatives | the Bezier derivative at each end equals `h·f'` exactly |
| joins | neighbouring pieces share the point and the derivatives they were built from |
| nodes | the cubic, quintic and septic chains have the same node values |
| symmetry | a mirrored chain equals the original to rounding |

That is the algorithm. Measurement of how close a chain sits to the curve is a
separate step, in a separate file; it does not belong in the theory.
