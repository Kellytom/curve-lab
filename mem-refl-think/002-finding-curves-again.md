# Second run of `/think` — the same question, after the definition

**Date:** 2026-11-30 16:02
**Command:** `/think`
**Asked:** *"find questions to answer about the project: for example, can we
algorithmically find interesting curves by using higher order curves that reflect
around axes"*

## Why this run exists

Run 001 asked three questions. Three things happened since, and each one changes
the answer:

- **"Interesting" is now defined**, in the operator's words of 2026-11-29 20:31
  (`state/DESIGN-int.md`): most loops, most cusps, tight bends beside easy ones.
  So "what does interesting mean" is no longer a question — it is an input.
- **Symmetry is a building tool, not a test.** The one curve the operator called
  interesting by name (`c-0134`) has no mirror at 9.97 %.
- **The identity claim was wrong.** Run 001 said the project cannot tell two curves
  apart. It has uids, unique names, a parameter-pair dedupe and a reduction solver
  (`app/src/lib/reduction/reduce.ts`). The gap is narrower.

Reading the code also corrected a claim inside run 001: the finder does count
loops, through crossing pairs. What it ignores is the rest of its own measurement.

## 1. The ranking throws away half of what the measurement produces

**Evidence.** `curve_lab/features.py` returns cusps, inflections and bend on every
curve. `scripts/ph_finder.py:163` sorts only by crossing pairs, then symmetry, then
grid — so cusps, inflections and bend are computed and discarded. The definition
names loops *and cusps*; only one of the two reaches the order.

**Options.**
- **A** add cusps to the sort key before symmetry — cost: one line; risk: cusps may
  be rare, so it may barely reorder anything.
- **B** score curves against the definition directly: loops + cusps + a tightness
  number (which does not exist yet — see question 3) — cost: a weighting nobody
  chose; risk: it invents the criterion it claims to apply.
- **C** keep the order, filter out curves with no cusp and fewer than two crossings
  — cost: one filter; risk: it removes the easy curves the definition wants beside
  the tight ones.

**Recommend A**, because it is one line and it answers whether the order was ever
wrong before anything is redesigned.

**First step.** Count cusps for the 55 curves in `workbench/finder.json` and compare
the top ten by cusp with the stored order.

**Proves it.** If the top ten change, the ranking has been wrong since it was
written. **Would change my mind:** all 55 having zero cusps, which would make the
definition unreachable by the current box.

## 2. Two curves, one archetype — the missing word

**Evidence.** Names are unique across registry names, aliases and uids
(`state/DESIGN-int.md:867`), a parameter-pair dedupe exists (`:364`), and the
reduction solver finds the closest simpler curve. What is missing is a name for the
thing two curves share — "same archetype" has no test.

**Options.**
- **A** reduce two curves to their simplest form and compare the coefficients —
  cost: the solver already exists; risk: it tolerates error, so different curves may
  collapse.
- **B** compare the exact tuple features.py already returns (cusps, crossings,
  symmetry, bend) — cost: one pass, no new maths; risk: too coarse to separate
  neighbours.
- **C** wait until question 1 settles what the ranking should be.

**Recommend A, with B as a pre-filter**, because the exact tuple is free and the
reduction is the only test that names a shape rather than counts its parts.

**First step.** Reduce the 55 and count distinct simplest forms.

**Proves it.** If 55 curves reduce to a dozen forms, the families are real and the
word is worth having. **Would change my mind:** every curve reducing to its own
form, which would mean they are all distinct already.

## 3. "Tight" has no number

**Evidence.** The definition says "the most tight curves combines with easy curves",
and nothing in the memory defines tight. `features.py` reports bend (arc over
chord) and grid, but neither measures a sharp bend; the smallest radius is what a
cut and an offset actually need.

**Options.**
- **A** minimum radius of curvature — cost: one pass, the offset code already walks
  the curvature; risk: a curve with one sharp point scores as tight everywhere.
- **B** the grid — cost: already stored; risk: it measures exactness, not sharpness.
- **C** maximum curvature — cost: the same as A; risk: the same as A, inverted.

**Recommend A**, because it is the number the workshop already uses to decide
whether a cut or a rail survives.

**First step.** Measure the minimum radius for the five starred curves — if they
share a floor, that floor is the number.

**Proves it.** The five starred curves clustering below one radius while the rest sit
above it. **Would change my mind:** the starred curves spread across the range,
which would mean tightness is not what they share.

## Not proposed

- **Widening the search box** — it multiplies duplicates until question 1 and 2 are
  answered.
- **Symmetry-first search** — demoted from run 001: the operator's one named
  interesting curve has no mirror.
- **Tschirnhausen** (`state/SPRINT-int.md:19`), **`S` as quadrant 1 → quadrant 4**
  (`state/DESIGN-int.md:1357`), **one command with a `project` argument**
  (`:1303`) — recorded as rejected.

freshness: 2026-11-30 15:45 `state/DESIGN-int.md` (`features.py` 2026-11-18 07:36;
`ph_finder.py` 2026-11-17 19:35; `reduce.ts` 2026-11-24 07:46)

## Addendum — 2026-11-30 16:20 · symmetry is not demoted any more

Operator: "symmetric search is the promising idea for half the curvwes... lol".
That was one instance used to kill a general idea — the same error as counting
words. Measured instead of guessed:

| measure | number |
| --- | --- |
| registry curves | 412 |
| carrying a speed polynomial | 220 |
| symmetric within 0.5 % of size | **187 (85 %)** |
| half-turn symmetric | 55 (25 %) |
| symmetric among the finder's 56 | **0** |

The last row is the finding. The finder is not neutral about symmetry: it throws
away every candidate with fewer than two self-crossings (`ph_finder.py:159`), and a
symmetric arch or S has none. So symmetry-first search is not a variation of the
current search — it is the box the current search cannot enter.

**Question 4, replacing the demotion above.** What does a symmetry-first search
find that the crossing-first box cannot? First step: remove the crossing filter,
require a mirror instead, and count what arrives. It is the same script with its
two conditions inverted, so the answer is cheap.
