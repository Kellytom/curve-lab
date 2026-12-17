# READING-core-int — short opening for the core track

The default track for the shared app shell, Python exact core, database,
catalogue/book/finder pages, rotation labs, Chebyshev chains and desks. Keep
this file under the 140-line cap; `scripts/check_repo_status.mjs` checks it
names every `core` area in `state/repo-status.json`.

## Read now, in this order

1. `senior-dev.md` — twelve working rules.
2. `state/HANDOFF-int.md` — **tail only (~80 lines)**, current truth.
3. `next-fhandoff-int.md` — the one action and its `Proves:` line.
4. This file's row for the action's area, then the clean `state/SPEC-<name>-int.md`
   and `state/PROBLEMS-<name>-int.md` it names (if any).
5. `state/REGRESSIONS-int.md` — the rows for any control you touch; search
   (`rg -n`) instead of reading the whole file unless you are changing controls.

Then stop reading for the opening. Do not load whole `TODO.md`, `state/PLAN-int.md`,
`state/DESIGN-int.md`, `LTMemory-int.md`, `goals.md` or `README.md`; when the action
asks, search the one section you need (`rg -n "<topic>" <file>`, `head -40
state/PLAN-int.md`) and cite the file. `state/READING-int.md` holds the full
tiered index for memory or cross-track work; that full index is not a startup
requirement. The opening message adds files to the short list; it never replaces
the short list.

## Core areas and where to look

| area id                       | first files for an action                                                                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core-engine`                 | `curve_lab/`, `scripts/test.py`, `scripts/recheck.py`, `state/REGRESSIONS-int.md`; Python exact core is the reference for JS ports                                                                      |
| `app-shell-pages`             | `state/SPEC-css-int.md`, `state/PROBLEMS-css-int.md`, `app/public/vendor/app-shell.css`, `app/scripts/check-pages.mjs`; half-inch margin rule                                                           |
| `database-and-visible-record` | `data/README.md`, `state/DATA-int.md`, `app/prisma/schema.prisma`, `app/src/lib/data-export.js`, `scripts/export-data.mjs`                                                                              |
| `catalogue-book-finder`       | `/plates/`, `/figures/`, `/book/`, `/illuminations/`, `/finder/`, `/names/`, `/lab/`, `/review/` and their page checks; specs/problems where they exist                                                 |
| `rotation-labs`               | `state/SPEC-rotator-lab-int.md`, `state/SPEC-rotator-mixed-int.md` and their PROBLEMS files; `app/src/lib/chain.ts`, `regularize.ts`, `rotator.ts`, `mixed.ts`                                          |
| `chebyshev-chains-zeta`       | `state/SPEC-chebyshev-int.md`, `state/SPEC-cubic-chains-int.md` and PROBLEMS; `app/src/lib/chebyshev-*.ts`, `cubic-exports.ts`, `cubic-ledger.ts`                                                       |
| `desks-and-export`            | specs/problems for `tune`, `trim`, `cut`, `gothic`, `hybrids`, `picks`, `quintic-lab`; `app/scripts/check-review.mjs`                                                                                   |
| `photo-archive`               | `state/SPEC-photo-reduction-int.md`, `scripts/photo-rename.ts`, `scripts/photo-site.ts`, `scripts/verify-photos.ts`                                                                                     |
| `legacy-workbench`            | **dormant** — `workbench/` generated pages, `scripts/build-pages.py`, `scripts/hub.py`, `scripts/serve.py`, `web/server.py`; do not load unless the operator reopens it; active code must not import it |
| `legacy-docs`                 | **dormant** — generated `workbench/ornament-board.html`, `workbench/fleur-studies.html`; regenerate only if reopened                                                                                    |
| `shape-family-method`         | **rejected** — history in `state/SPEC-variety-curves-int.md`; never reinstate                                                                                                                           |
| `random-number-variety`       | **rejected** — history in `state/SPEC-vine-int.md` and `state/SPEC-variety-curves-int.md`; never use RNG for variety                                                                                    |

## Core rules to keep in view

- Shared maths is active library code; pages link by URL or uid and do not import
  another page's script.
- The database is the record; `data/` exports rebuild it. Never hand-edit an export.
- Every page keeps one `<main>` with the shared half-inch margin from
  `app-shell.css`; a page declares no margin rule and carries no rules in its
  script.
- A change to a control reads its `state/PROBLEMS-<name>-int.md` row and updates
  the guard with the fix in the same commit.
- One action at a time. At `Proves:`, commit the action's paths and stop; check
  `scripts/ctx.py` and use `/fhandoff` before context reaches the STOP verdict.
