# mem-refl-think — what `/think` concluded, kept

`/think` reads the committed memory and reasons. It writes nothing, so an answer
that turned out to be worth keeping would otherwise be lost with the
conversation. This folder is where the operator keeps those answers.

One markdown file per run, named `<number>-<short-title>.md`, with an HTML twin
beside it that is generated, never edited by hand:

```sh
.venv/bin/python scripts/mem_refl_think.py           # write the twins
.venv/bin/python scripts/mem_refl_think.py --check   # fail when a twin is stale
```

## Runs

| # | date | asked | file |
| --- | --- | --- | --- |
| 001 | 2026-11-30 14:53 | find questions to answer about the project, e.g. can symmetry drive the search | `001-finding-curves.md` |

A run is a record, not a decision. An idea becomes real only when `/reflect`
places it in `state/EXPLORATION-int.md`, or a decision in `state/DESIGN-int.md`.
| 002 | 2026-11-30 16:02 | the same question, after the definition of interesting | `002-finding-curves-again.md` |
