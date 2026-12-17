# SPEC — repository status registry (active, dormant, archive, rejected)

**Built 2026-12-17.** One place says which parts of the repository are active,
which are dormant, and which are rejected, plus the coupling rule for each. The
machine-readable registry is `state/repo-status.json`; the check is
`node scripts/check_repo_status.mjs`, also run by `tests/js/repo-status.test.ts`.

## The four statuses

| status       | meaning                                                                                                             | coupling rule                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **active**   | In the current working app or engine, covered by its spec/check/test, and part of the current focus or a kept page. | May import active shared libraries, database modules, and external read-only inputs. Changes go through its spec, problems register and checks.                                                                 |
| **dormant**  | Kept and still buildable or readable, but outside the active front line.                                            | Active code must not depend on it; no new active imports. Reuse only after an operator decision. It may read active libraries.                                                                                  |
| **rejected** | Tried, illustrative or declined and deliberately not part of the active app.                                        | Must not appear in active routes, active study lists, active imports, generated diagrams or tests as a feature. Kept only as history or a warning. Reinstatement needs the operator's words and a new spec row. |
| **archive**  | History only, kept to reconstruct what was tried.                                                                   | Never loaded, built, imported or used by active code or tests as a feature. Moving a path under `archive/` needs the operator's answer to its pruning question; deleting needs an explicit word. |

External inputs (`vendor/`, `reference/`, `node_modules/`, `app/node_modules/`)
are not classified: they are read-only third-party or reference material, and
must not be edited from an active action. The book plates and generated
reference boards are dormant unless a spec names them active.

## Areas

The registry currently has **14 active**, **2 dormant**, **0 archive** and **2 rejected** areas:

| area id                       | status   | scope                                                                                                                    | loose coupling                                                                                                                                                                                                             |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core-engine`                 | active   | `curve_lab/`, tests, recheck, memory registers                                                                           | Python exact core is the reference; JS ports only live page calculations                                                                                                                                                   |
| `app-shell-pages`             | active   | Astro layout, nav, shell CSS, `check-pages.mjs`                                                                          | every page shares the shell; pages own no margin rules                                                                                                                                                                     |
| `database-and-visible-record` | active   | Prisma schema, DB helpers, exporters, `check_page_curves.mjs`, `register_variety_studies.mjs`, registry seed and `data/` | Curve rows are the catalogue; Study rows are page-only studies; loose links use uids (`study-variety-*`, `data-study-uid`), no foreign key required                                                                        |
| `variety-main-curves`         | active   | `/variety-curves/`, `variety-studies.ts`, `variety-outlier-svg.ts`, outlier/study tests and check                        | nine active studies, each with a `study-variety-*` Study row; links to `/variety-vine/`, `/vine/`, `/exp/`, `/plates/`; shares exact-rational/svg/chaos/catastrophe libraries                                              |
| `variety-vine`                | active   | `/variety-vine/`, `variety-curves-desk.ts`, `variety-study-vines.ts`                                                     | same presets, separate saved route; links to `/variety-curves/`, `/vine/`, `/plates/`                                                                                                                                      |
| `vine-desk`                   | active   | `/vine/`, vine modules, standalone chaos/catastrophe/möbius/collision modules, vine components, check                    | standalone modules import no vine modules; shared with variety pages                                                                                                                                                       |
| `catalogue-book-finder`       | active   | `/plates/`, `/figures/`, `/book/`, `/illuminations/`, `/finder/`, `/names/`, `/lab/`, `/review/` and their libs          | read registry/database/JSON; link by uid or name, never import another page script                                                                                                                                         |
| `rotation-labs`               | active   | `/rotator-lab/`, `/rotator-mixed/`, `/rotator-mixed-exp/`, `/matrix-rotate/` and modules                                 | share chain/regularize primitives; matrices stay local                                                                                                                                                                     |
| `chebyshev-chains-zeta`       | active   | `/chebyshev/`, `/chebyshev-search/`, `/zeta-spiral/`, `/cubic-chains/`, `/euler-log-chains/` and libs                    | formula-first JSON and libraries; no Python imports in pages                                                                                                                                                               |
| `desks-and-export`            | active   | `/tune/`, `/trim/`, `/cut/`, `/gothic/`, `/hybrids/`, `/picks/`, `/quintic-lab/` and libs                                | own API routes write SQLite/JSON; share exact-rational and exporter                                                                                                                                                        |
| `photo-archive`               | active   | `/photos/`, photo tags/rename/site/verify modules                                                                        | independent archive pipeline; linked from navigation only                                                                                                                                                                  |
| `variety-turtle`              | active   | `/variety-turtle/`, `turtle-commands.ts`, `turtle-path.ts`, `turtle-svg.ts`, `api/turtle-curves.ts`                      | one high-level curve over the whole path, internal corners; rational-circle geometry (no sin/cos); companion sides with show/hide; problems show/hide; `TurtleCurve` rows and JSON API                                     |
| `variety-solver`              | active   | `app/src/lib/variety-solver.ts`                                                                                          | fits actual catastrophe/chaos family over the whole path; produces grey fitted formula and formula-varied left/right side curves; not a generic polynomial fit                                                             |
| `path-analysis`               | active   | `app/src/lib/path-analysis.ts`, `turtle-edit.ts`                                                                         | pure generic shape analysis for points/tiny lines, cubics, mixed and compound paths; turtle adapter and Hershey-ready point strokes                                                                                        |
| `legacy-workbench`            | dormant  | `workbench/` generated pages, `build-pages.py`, `hub.py`, `serve.py`, `web/server.py`                                    | still buildable on :8003 or `/workbench/<file>`; active pages must not import generated pages; `workbench/plate_math.js` and registry JSON are named shared inputs                                                         |
| `legacy-docs`                 | dormant  | generated ornament-board and fleur-studies reference boards                                                              | regenerate from their generators if needed; never hand-edit or import                                                                                                                                                      |
| `shape-family-method`         | rejected | former `method-shapes` U/V/W/M/N card                                                                                    | removed 2026-12-17: no parabola or line shapes unless built from an actual method formula; a future Y/rising-drop shape must come from a curve method (for example a rotated/mirrored logistic tree branch), not this card |
| `random-number-variety`       | rejected | random-number generators for variety (`Math.random`, SplitMix64, xoshiro, PCG)                                           | variety comes from deterministic formulas, rational circle points and Halton coordinates; active variety/vine modules are scanned for these patterns                                                                       |

## Workflow tracks — why the repository stays one (2026-12-17)

The operator asked whether to split the repository in two to avoid context
pressure, then settled the answer: "we wont split the repo actually but just
divide the workflow so that context is not a problem". The registry keeps one
repository and assigns every area to one of **two workflow tracks**, each with a
short opening reading list capped at 140 lines:

| track     | reading list                   | areas                                                                                                                                                                                                      |
| --------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core`    | `state/READING-core-int.md`    | `core-engine`, `app-shell-pages`, `database-and-visible-record`, `catalogue-book-finder`, `rotation-labs`, `chebyshev-chains-zeta`, `desks-and-export`, `photo-archive`, `legacy-workbench`, `legacy-docs` |
| `variety` | `state/READING-variety-int.md` | `variety-main-curves`, `variety-vine`, `vine-desk`, `variety-turtle`, `variety-solver`, `path-analysis`, `shape-family-method`, `random-number-variety`                                                    |

Why not split the repository: the active areas share the exact core, shell,
database, exported record and variety maths (`exact-rational.ts`, `svg.ts`,
`chaos.ts`, `catastrophe.ts`, `mobius.ts`, `collision.ts`); pages link by URL
and uid rather than importing each other. A repository split would duplicate or
version those pieces and add a second push/CI surface while the real cost was
loading every Tier 0 memory file at startup. `state/TRACKS-int.md` records the
decision, the track chooser, the short opening and the session hygiene rule.
`state/READING-int.md` keeps the full Tier 0/Tier 1/Tier 2 index for memory,
plan, design and cross-track work.

## Pruning and labels

`state/PRUNE-QUESTIONS-int.md` is the operator question list for unclassified
or oversized files and folders. Pruning labels a path **active**, **dormant**
(kept, buildable/readable, no new active imports), **archive** (history only,
never loaded or imported), **rejected**, **external** read-only or **local
generated** (untracked and ignored); it never deletes a path without the
operator's answer. Answers become `repo-status.json` entries and, where a path
is cleared, a removal or archive move in its own commit.

## Coupling rules, stated once

1. **Shared maths is active library code.** `app/src/lib/` (TS) and the active
   JavaScript libraries own formulas and SVG writers; pages import them and
   carry no rules.
2. **Pages link, they do not import each other's scripts.** `/variety-curves/`
   links to `/variety-vine/`, `/vine/`, `/exp/` and `/plates/` by URL; it does
   not share page state or DOM ids with them.
3. **Database is a loose link, not a join.** Active variety studies register
   one Study row each (`study-variety-*`) on page `/variety-curves/` via
   `scripts/register_variety_studies.mjs`; the page and its cards carry the same
   uid in `data-study-uid`. No Curve foreign key is required. The Study row's
   note records the formula and readout as JSON so the database is readable
   without importing the TypeScript module.
4. **Dormant is kept, not deleted.** It may stay buildable and readable, but
   active code must not acquire new imports from it; dormant references in
   active prose are links only.
5. **Rejected is absent from active code.** A rejected id or formula may be
   named only in history/spec/register text, never in active routes, active
   study arrays, active pages or active tests as a feature. The registry names
   files that contain forbidden patterns; `scripts/check_repo_status.mjs` scans
   them and fails on a hit.
6. **Adding or retiring an area:** add/change the JSON entry, add the spec and
   check/test paths it names, update this spec, run
   `node scripts/check_repo_status.mjs`, and commit in the same action.
   Reinstating a rejected area needs the operator's words and a fresh spec row.

## Checks

- Every status is one of `active`, `dormant`, `archive`, `rejected`, and every named path
  in `paths`, `specs`, `problems`, `checks`, `tests`, `evidence` exists.
- Each area has a title and a coupling rule.
- There are exactly two tracks (`core`, `variety`); every area has a `track`,
  every track names its reading file, each reading file is at most 140 lines,
  and each area id appears in its track reading file.
- Every rejected area has evidence paths and, where given, forbidden patterns;
  the patterns must not be found in the named active files.
- The active variety study list from `buildVarietyStudies()` contains no rejected
  `formerId`, and every active variety study has a unique `study-variety-*` uid.
- `node scripts/check_repo_status.mjs` passes and `tests/js/repo-status.test.ts`
  runs it in the JS suite.

## Related files

- `state/repo-status.json` — the registry itself (areas, statuses, coupling and tracks)
- `state/TRACKS-int.md` — the two-track workflow decision, chooser and session hygiene
- `state/READING-core-int.md`, `state/READING-variety-int.md` — the short track opening lists
- `state/PRUNE-QUESTIONS-int.md` — the pruning label question list for files and folders
- `scripts/check_repo_status.mjs` — the enforcement check
- `tests/js/repo-status.test.ts` — the suite guard
- `scripts/register_variety_studies.mjs` — Study row writer for the active
  variety studies; `scripts/check_page_curves.mjs` verifies the rows
- `state/SPEC-variety-curves-int.md`, `state/SPEC-variety-vine-int.md` — the
  active variety pages' clean specs
