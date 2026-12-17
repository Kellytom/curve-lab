# READING-variety-int — short opening for the variety track

The focused track for the variety/chaos/catastrophe pages, the vine desk, the
turtle desk, the variety curve solver and path analysis. It generalises the
light `v-focus.md` vine checklist to the whole variety track. Keep this file
under the 140-line cap; `scripts/check_repo_status.mjs` checks it names every
`variety` area in `state/repo-status.json`.

## Read now, in this order

1. `senior-dev.md` — twelve working rules.
2. `state/HANDOFF-int.md` — **tail only (~80 lines)**, current truth.
3. `next-fhandoff-int.md` — the one action and its `Proves:` line.
4. This file's row for the action's area, then its clean `state/SPEC-<name>-int.md`
   and `state/PROBLEMS-<name>-int.md`.
5. `state/REGRESSIONS-int.md` — rows for any control you touch (search with
   `rg -n`).

Then stop reading for the opening. Do not load whole `TODO.md`, `state/PLAN-int.md`,
`state/DESIGN-int.md`, `LTMemory-int.md`, `goals.md` or `README.md`; search the
one section the action needs. `state/READING-int.md` keeps the full tiered index
for memory or cross-track work; it is not a startup requirement. The opening
message adds files to the short list; it never replaces the short list.

## Variety areas and where to look

| area id                 | first files for an action                                                                                                                                                                                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variety-main-curves`   | `state/SPEC-variety-curves-int.md`, `state/PROBLEMS-variety-curves-int.md`, `app/src/lib/variety-studies.ts`, `variety-curves.ts`, `variety-outlier-svg.ts`, `app/src/pages/variety-curves.astro`, `app/scripts/check-variety-curves.mjs`, `tests/js/variety-curves.test.ts` |
| `variety-vine`          | `state/SPEC-variety-vine-int.md`, `state/PROBLEMS-variety-vine-int.md`, `app/src/scripts/variety-curves-desk.ts`, `app/src/lib/variety-study-vines.ts`, `app/src/pages/variety-vine.astro`, `app/scripts/check-variety-vine.mjs`                                             |
| `vine-desk`             | `state/SPEC-vine-int.md`, `state/PROBLEMS-vine-int.md`, `app/src/lib/vine.ts`, `vine-warp.ts`, `vine-svg.ts`, `vine-variety.ts`, `app/scripts/check-vine.mjs`, `tests/js/vine.test.ts`                                                                                       |
| `variety-turtle`        | `state/SPEC-variety-turtle-int.md`, `state/PROBLEMS-variety-turtle-int.md`, `app/src/lib/turtle-*.ts`, `app/src/pages/variety-turtle.astro`, `app/scripts/check-variety-turtle.mjs`, `tests/js/turtle.test.ts`                                                               |
| `variety-solver`        | `state/SPEC-variety-solver-int.md`, `app/src/lib/variety-solver.ts`, `tests/js/turtle.test.ts`                                                                                                                                                                               |
| `path-analysis`         | `state/SPEC-path-analysis-int.md`, `app/src/lib/path-analysis.ts`, `app/src/lib/turtle-edit.ts`                                                                                                                                                                              |
| `shape-family-method`   | **rejected** — the former `method-shapes` U/V/W/M/N card; read only history, never re-add                                                                                                                                                                                    |
| `random-number-variety` | **rejected** — random-number variety generators; variety uses deterministic formulas, rational circle points and Halton coordinates                                                                                                                                          |

## Variety rules to keep in view

- Variety curves come from actual catastrophe or chaos formulas, never generic
  high-degree Bézier or polynomial fits; the solver fits the named family and
  reports its residual and `maxDropSlope`.
- Geometry uses exact rational fractions and rational circle points, no
  `Math.sin`/`cos`/`tan`; no random-number generators (`Math.random`, SplitMix64,
  xoshiro, PCG).
- Compose from shared `exact-rational.ts`, `svg.ts`, `chaos.ts`, `catastrophe.ts`,
  `mobius.ts` and `collision.ts`; standalone modules import no vine modules.
- Coupling between the variety pages is loose: link by URL and uid, never share a
  page's DOM ids or state.
- Run the action's checks: `node --test tests/js/<name>.test.ts`,
  `node app/scripts/check-<page>.mjs`, `node app/scripts/check-pages.mjs /<page>/`,
  `node app/scripts/check-db.mjs` and `node scripts/check_repo_status.mjs`.
- One action at a time. At `Proves:` commit its paths and stop; check
  `scripts/ctx.py` and use `/fhandoff` before context reaches the STOP verdict.
