# The picks — the operator's 58 marked curves, analysed

Written 2026-11-30. Source: the `chosen` flag on each `Note` row, read by
`scripts/picks_analysis.py`, which writes `workbench/picks-analysis.json` and feeds
`/picks/`. Every number is exact: rational stations by trial division, irrational
stations by a Sturm sequence. Nothing here comes from the finder.

A trimmed or tuned plate is its parent seen at a shorter t-range (2% off each end,
`1/25…24/25` or `200/10001…9801/10001`), so it counts once, as the parent. The
operator said so: "for now just treat the trimmed the same; the numbers are there."

## The count

| | |
| ---: | --- |
| marked plates | 65 |
| distinct curves | **58** |
| station curves (integer speeds) | 40 |
| exponent curves (`x = C^p`, `y = S^q`) | 18 |
| at importance 10 | 43 |
| with a cusp | 3 |
| written in `v = (2t−1)²` | 33 |

Degrees of the 40 station curves: 2 ×3, 3 ×3, **5 ×20**, 6 ×1, 7 ×13. Nothing at 4
or 8 — the construction cannot make those.

## What the 40 station curves are

A curve is a scalar times the product of its stations, one product for `x′` and one
for `y′`. Read the stations of the picks and the construction is one shape:

- The `y′` stations are a mirrored **outer pair** `a, 1−a`, an optional mirrored
  **inner pair** `b, 1−b`, and the **centre** `1/2` with a multiplicity.
- `degree = 2 × (stations in the pairs, doubled pairs counted twice) + multiplicity at 1/2`.
- The `x′` stations are either none (the curve is a graph over x; 18 of 40) or a
  mirrored pair, or a repeated centre.

The catalogue's names are that construction in shorthand, and the analysis confirms
the reading exactly:

| name | `y′` stations | degree |
| --- | --- | ---: |
| `wave3` | `1/6, 1/2, 5/6` | 3 |
| `lace-1of8-3` | `1/8, 1/2×3, 7/8` | 5 |
| `lace-1of10-1of4-1` | `1/10, 1/4, 1/2, 3/4, 9/10` | 5 |
| `wave-1of12-1of4-3` | `1/12, 1/4, 1/2×3, 3/4, 11/12` | 7 |
| `lace-1of12-2x1of3-1` | `1/12, 1/3×2, 1/2, 2/3×2, 11/12` | 7 |
| `lace-1of10-4` | `1/10, 1/2×4, 9/10` | 6 |

So `-1`, `-3`, `-4` are the centre multiplicity, and `2x` doubles a pair. Degree 5 is
not a taste for odd numbers; it is the centre multiplicity at 3, or two pairs with
the centre simple.

**Symmetry.** 33 of the 40 have `x′` even in `u = t − 1/2`, so `x` is odd about its
midpoint. 30 have `y′` odd in `u`, so `y` is odd about its midpoint. Both together is
a **point symmetry** about the curve's centre: `t → 1−t` sends each point to its
reflection. Three are vertical mirrors (the arches). Seven are neither.

**Vocabulary.** Outer radii seen: `1/10` ×11, `1/8` ×8, `1/12` ×7, `1/6` ×3, `1/4` ×2,
`1/9`, `1/14`, `2/5`, and `0` (one fit). Inner radii: `1/3` ×8, `1/4` ×5, `1/5` ×5,
`1/6` ×2, `2/5`. Centre multiplicities: ×1 fifteen times, ×3 fifteen times, ×4 once,
absent nine times. The station denominators are drawn from 2, 3, 4, 5, 6, 8, 9, 10,
12, 14 — the book's grids.

**Cusps are almost absent.** Only `c-0060` (two cusps, on flats at 1/6 and 5/6),
`c-0067` (one, at 1/2) and `c-0074` (one, at 1/2×3). A cusp-first builder would have
served 3 of 40.

**The seven outside the construction:** `amper`, `curlicue`, `m-coarse`,
`involute-fit`, `euler-fit`, `logspiral-fit`, `knot-6`. Both speeds irrational and
neither written in `v`. They are imported fits and need their own records, not a
family.

## The 18 exponent curves

`x = C(t)^p`, `y = S(t)^q` with `C = (1−t²)/(1+t²)`, `S = 2t/(1+t²)`. The picks are
the petal family and its swaps: `(1,3)` ×3, `(3,1)` ×2, `(1,5)`, `(5,1)`, `(1,7)`,
`(7,1)`, `(3,3)`, and `(1,1)` ×5. The swap `p ↔ q` is the mirror in `x = y`, so a
pick and its swap are one shape seen twice. Four carry two cuts and no crossings: the
double-ended curves, a cutting choice on the same exponent set.

## What it means for the build

1. **Two emitters, not one.** The station emitter takes outer radius, optional inner
   radius, centre multiplicity and a scalar. The exponent emitter takes `p`, `q`, a
   block and cuts. A single "closed form" story that starts at cusps misses the
   centre of the taste.
2. **The ladder is already in the data.** For 33 of 40, the speed is a polynomial in
   `v = (2t−1)²` times at most one `u`. Substituting `v` halves the degree, which is
   why degrees 7 and 5 are one construction at two multiplicities. The ladder page
   reads its levels from the station list; it does not invent them.
3. **Shape and display are separate axes.** All 40 station picks carry `widthPct 0`,
   `plus 0`, `minus 0`, default profile. Their identity is the station list. For the
   pen this is the useful split: position sets the stations, pressure can set the
   width, and neither must move the other.

## Open

- The picks not on `/plates` are not in this count. They need their uids.
- The 18 exponent curves have no station form; a conversion is `conversion.status:
  pending` in the registry for several of them.
