# SPEC — the chosen curves to Inkscape, end to end

**Purpose.** One document that carries the whole path from a picked catalogue
curve to a path Inkscape can hold, plus every file it touches. It is written to be
built from, not read for interest.

**Status.** Decided 2026-11-30. The method, the vocabulary and the order of work
are frozen. Nothing here waits on a choice.

## 0. Where everything lives

The repository root is `/Users/thomaskelly/developer/curve-lab`. **Every path in
this file is relative to it**, and every file the build creates stays inside it.

- A session must run in this directory. A session started in `~` sees only the
  global commands; `/focus` moves it here.
- The record is `workbench/quintic-from-catalogue.json`, inside the repository, so
  a normal commit and `scripts/sync-data.sh` both see it.
- Two files necessarily live outside: `~/.config/opencode/opencode.jsonc` (client
  settings) and `/Users/thomaskelly/AGENTS.md` (the house rules). Neither is
  project work.
- The Inkscape extensions are copied into the Inkscape profile by
  `scripts/install_inkscape_quintic.sh`; their sources stay in `inkscape/`.

## 1. What done means

1. Every one of the **58 chosen curves** has a record in
   `workbench/quintic-from-catalogue.json` in the `curve-lab.quintic/1` shape,
   carrying as many of the four chains as its own degree allows.
2. The record passes
   `.venv/bin/python scripts/check_quintic_contract.py workbench/quintic-from-catalogue.json --strict`.
3. Inkscape's extension places any of the 58 from the record.
4. The chains are smooth by construction: cubic C1, quintic C2, septic C3, with
   the same node values in every chain.
5. `/picks/` lists the 58 with their chains, so the result can be seen.

## 2. The inputs

| input | where | what it holds |
| --- | --- | --- |
| the picks | `Note.chosen = 1` in `app/prisma/dev.db` | 65 marked plates |
| the mirror | `workbench/curve-notes.json` | the same flags, committed |
| the curves | `workbench/curve-registry.json` | 412 rows; `speedX`, `speedY` integer arrays; `kind`: `rows` or `path`; `params` for paths |
| the analysis | `workbench/picks-analysis.json` | the 58, trimmed plates reduced to their parents, with degree, stationary points, symmetry, grid |
| the analysis script | `scripts/picks_analysis.py` | regenerates the file above |

**The parent rule.** A trimmed or tuned plate is its parent seen at a shorter range
(`params.variantOf`, or `params.cut.of`): 65 marks become **58 curves**. Seven are
reduced to their parent: `c-0001a`, `c-0022a`, `c-0028a`, `c-0057a`, `c-0057b`, `c-0057c`,
`c-0058a`.

**The census the build depends on.** 58 curves: **40 station curves** (integer
speeds) and **18 path curves** (`x = C(t)^p`, `y = S(t)^q`). Degrees of the 40:
5 ×20, 7 ×13, 3 ×3, 2 ×3, 6 ×1. Of the 40: 30 are reflections in a vertical line,
3 are half-turns (`m-arch`, `w-arch`, `lace-1of10-4`), 7 have no symmetry. Six are
at position degree ≤ 5 and convert exactly: the three at degree 3, plus `wave3`,
`amper`, `knot-6` at degree 4.

**Degree, always qualified.** The catalogue's degree is the **speed** polynomial's;
the **position** is one higher. A catalogue "degree 7" curve has position degree 8.

## 3. The method

### In plain words

A curve here is a pen moving from one end to the other, with a speed sideways and a
speed up, both short formulas. Wherever one speed is zero the pen turns or goes
flat; wherever the bend flips over the curve changes which way it curves. Those
moments, plus the middle and the two ends, are where we cut.

Each piece between cuts goes one way only. On each piece we place the handles of a
Bezier curve: the ends stay exactly where the curve's ends are, and the inner
handles point the way the curve is moving there, with lengths set by the piece.
Six-handle and eight-handle versions do the same and also take the bend into
account.

Two neighbouring pieces are built from the same point of the same curve, so they
meet moving the same way; nothing is smoothed afterwards. The nine, seven, five
and three versions use the same cuts, so their joins line up. On a symmetric curve
one side is built and the other is its mirror.

### Technical

Cut at the roots in (0,1) of `x'`, of `y'`, and of `x'y'' − y'x''`; add `t = 1/2`
where the curve is symmetric, and 0 and 1. Exact rational roots by division, the
rest by Sturm to working precision.

On a piece `[a,b]`, `h = b − a`:

```
cubic    P0 = f(a)                  P3 = f(b)
         P1 = P0 + (h/3) f'(a)      P2 = P3 − (h/3) f'(b)

quintic  P0 = f(a)                  P5 = f(b)
         P1 = P0 + (h/5) f'(a)      P4 = P5 − (h/5) f'(b)
         P2 = P0 + (2h/5) f'(a) + (h²/20) f''(a)
         P3 = P5 − (2h/5) f'(b) + (h²/20) f''(b)

septic   the same shape, adding f''' with 3h/7, h²/14, h³/210
```

These are the standard Hermite-to-Bezier coefficients. Joins are C1 / C2 / C3 by
construction.

**The top rung may be an elevated curve.** Degree elevation is exact — a curve of
position degree `n` written at `n+1` has a zero leading coefficient and is the
same curve. The 13 octics are therefore nonics with `a9 = 0`, and the first step
down removes the eighth-degree term only.

**The half cut does not depend on the degree.** Every symmetric curve halves
exactly, odd or even: a half-turn curve gives back the other half rotated 180°, a
mirrored curve gives it back reflected. The degree decides which of the two halvings a
full-degree curve has (odd position degree with both coordinates odd is the
half-turn; even position degree with one coordinate odd is the mirror), but
elevation does not change a curve's symmetry, so an octic written as a nonic stays
a mirror. The nonic is the top rung because the steps are 9→7→5→3 and elevation is
free — not because halving needs an odd degree. The full statement is `state/QUINTIC-FROM-CATALOGUE-int.md`.

## 4. What exists and must be reused

| file | what it gives |
| --- | --- |
| `curve_lab/bezier.py` | `fit_span`, `fit_chain`, `cubic_at`, `span_error`, `path_deviation` — the cubic chain and its measurement |
| `inkscape/quintic_math.py` | `evaluate`, `derivative`, `second_derivative`, `low_degree`, `split_samples`, `distance_to_quintic`, `fit_report` |
| `format/quintic.schema.json` | the record: `format`, `degree`, `createdBy`, `axes`, `count`, `curves[]`; a curve has `uid, group, family, name, note, closed, winding, fitError, selfCrossings, spans[], joins[]`; a span has `uid, kind, points[6], weights, frame` |
| `scripts/check_quintic_contract.py` | the check, `--strict` for extra keys |
| `scripts/picks_analysis.py` | exact rational roots and the Sturm real-root count — reuse, do not rewrite |
| `scripts/add_found_curves.py` | `bernstein_to_power` (the reverse conversion) |
| `inkscape/quintic_guide.py`, `inkscape/quintic-guide.inx` | the extension that draws a record |
| `inkscape/quintic_sheet.py`, `inkscape/quintic-sheet.inx` | the sheet placement extension |
| `scripts/install_inkscape_quintic.sh` | installs all four files for Inkscape |
| `docs/QUINTIC-EXPLAINED.md`, `docs/QUINTIC-GUIDE.md` | the user-facing explanation and reference |
| `app/src/pages/quintic-lab.astro`, `app/src/lib/quintic-lab.ts`, `app/src/scripts/quintic-lab.ts` | the browser sandbox |
| `app/src/pages/picks.astro`, `app/src/pages/api/curve-notes.js` | the picks page and the save path |

**The one missing helper:** power coefficients → Bernstein control points,
`b_k = Σ_(j≤k) a_j · C(k,j) / C(n,j)`. It belongs beside `fit_chain`; the reverse
direction already exists in `scripts/add_found_curves.py`.

## 5. What to build

1. `scripts/catalogue_quintic.py`
   - `--uid c-0028` or `--all-chosen`; `--degree 3|5|7|9`; `--out`.
   - reads the registry, integrates the speeds to the position polynomials in
     `Fraction`, converts to Bezier, computes the cuts, builds each chain.
   - writes `workbench/quintic-from-catalogue.json` in the contract shape.
2. The power → Bernstein helper (above).
3. The record file. One curve per pick; one span per cut pair; `fitError`: `0`
   where the rung is at or above the curve's own position degree, otherwise the
   measured distance to the curve, computed with
   `inkscape/quintic_math.distance_to_quintic` or `curve_lab.bezier.span_error`.
4. `/picks/` gains a column per chain (or a link per curve to its SVG).
5. The SVG writer: one `<path d="M … C …">` per curve, from the cubic chain, y
   flipped once at output.

**Built 2026-11-30.** Items 1–3 and 5 landed as `scripts/catalogue_quintic.py`, the
record, the companion report and `workbench/quintic-from-catalogue.svg`; item 4
landed as a table on `/picks/`. Two facts settled the shape: the contract's six-point
spans mean the **record** carries the quintic chain while the report carries all four,
and the 18 exponent curves have no polynomial form, so they are named in the report
rather than fitted into a chain that would not be their curve. See
`state/DESIGN-int.md` §2026-11-30.

## 6. The record, precisely

Top level: `format: "curve-lab.quintic/1"`, `degree`, `createdBy`, `axes
{x,y,units,extent}`, `count`, `curves[]`.

A curve: `uid`, `group`, `family`, `name`, `closed`, `winding`, `fitError`,
`selfCrossings`, `spans[]`, `joins[]`. A span: `uid`, `kind: "quintic"`,
`points[6]`, `weights: null`, `frame` with
`frame.start.tangent = P1 − P0` and `frame.end.tangent = P5 − P4`.

**A trap when copying the sheet.** `workbench/quintic-guides.json` is the only
existing file in this format, so it is the obvious template — and its **top level**
carries `note`, `order` and `worstApproximationError`, which the schema forbids
there. Copy its curves, not its header. The new file's top level is exactly
`format`, `degree`, `createdBy`, `axes`, `count`, `curves`; any run note belongs in
a companion report file.

A curve may carry `note`; the **top level may not**. Under `--strict` the check
rejects top-level `note`, `order` and `worstApproximationError`. A run-level note
goes in the separate report file.

**Coordinates are y up in the record; an Inkscape document is y down.** The flip
happens once, in the reading code (`quintic_sheet.to_svg`), never twice.

## 7. Checks, each able to fail

| check | command | passes when |
| --- | --- | --- |
| contract | `.venv/bin/python scripts/check_quintic_contract.py workbench/quintic-from-catalogue.json --strict` | exit 0 |
| exact rung | a curve of position degree `d` rebuilt at degree `d` | control points equal to 1e−12 |
| cuts | every piece is monotone in x and y, no interior inflection | script reports none |
| joins | neighbouring spans share point and derivatives | equal to 1e−12 |
| nodes | the chains share node values | equal across rungs |
| symmetry | a mirrored chain equals the original | equal to rounding |
| Inkscape | extension places the curve | six marks per span, curve on the canvas |

## 8. The Inkscape side

```sh
sh scripts/install_inkscape_quintic.sh    # copies the four files, restart Inkscape
```

Two entries appear under **Extensions → Curve Lab**: *Quintic from Guide* (draws a
curve onto a guide) and *Quintic sheet* (places a curve by uid). The second takes
the record's path in its `sheet` field, defaulting to
`workbench/quintic-guides.json`, so a new file needs no extension change — point
the dialog at `workbench/quintic-from-catalogue.json`.

## 9. Decisions from this session — do not reopen

1. **Words.** Standard terms: stationary point, deviation, degree qualified as
   speed or position. The project's synonyms (station, miss) stay in the data and
   the earlier files.
2. **The direction is top-down.** The nonic is the source; every lower rung is the
   nonic seen at a lower degree. Nothing is built upward.
3. **The cut comes first.** Symmetry is used to build one side and mirror it.
   A quarter is a shorter piece, not a second symmetry: no chosen curve has a
   second line of symmetry.
4. **The cut points are the curve's own points**, not chosen fractions.
5. **The construction is standard** (Hermite to Bezier). No fitting, no invented
   method.
6. **No statistics in the theory.** Measurement lives in its own file.
7. **A rung at or above the curve's own degree is exact.** That is the only exact
   rung.
8. **The trimmed plate is its parent.** 65 marks are 58 curves.

## 10. Non-goals

- No finder work.
- No change to the schema, the extension or the chain maths.
- No re-rendering of the plates.
- No new vocabulary.

## 11. Open items

These are also in `TODO.md` under "Deferred from the catalogue-to-Inkscape build".

1. **The picks not on `/plates`.** They are not in the 58 until their uids arrive.
2. **Resolved — the octics enter as nonics.** Degree elevation is exact: writing
   the position with a zero ninth coefficient turns the 13 octics (position 8) into
   nonics (position 9) without changing the curve. The 9→7 step then removes the
   eighth-degree term and nothing else, which is exactly the octic→septic
   reduction. No new curve has to be built. The rung above the octic is the octic
   itself, written one degree higher.


## 12. Handoff

```
Action: build the left half only. scripts/catalogue_quintic.py converts a chosen
curve from workbench/curve-registry.json to the four chains by the Hermite rule in
§3, writes workbench/quintic-from-catalogue.json in the curve-lab.quintic/1 shape,
and reuses curve_lab/bezier.py for the cubic chain and scripts/picks_analysis.py
for the exact cuts.
Proves: c-0022 rebuilt at its own degree matches to 1e-12; c-0028 and c-0072 emit
all rungs with shared nodes and C1/C2/C3 joins; check_quintic_contract.py --strict
passes; the symmetry check passes; the Inkscape sheet places one curve from the
record.
Fence: commit only scripts/catalogue_quintic.py, the power-to-Bernstein helper, the
JSON it writes, its test, and the /picks/ change. Do not touch the schema, the
extensions, curve_lab/bezier.py's existing functions, or the chain maths.
```
