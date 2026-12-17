# TRACKS-int — two workflow tracks, one repository

**Settled 2026-12-17 by the operator:** "we wont split the repo actually but
just divide the workflow so that context is not a problem". The repository,
runtime app, database and checks stay one repository. The **workflow** is split
into two tracks, each with a short opening reading list, so a normal session
does not load both halves of the project or the whole memory archive before it
starts.

## Why not split the repository

`state/SPEC-REPO-STATUS-int.md` maps 18 areas in one registry. The active areas
share the exact core (`curve_lab/`, `app/src/lib/exact-rational.ts`), the shared
shell and database (`app/src/layouts/`, Prisma, `data/`), and the variety
pages share `svg.ts`, `chaos.ts`, `catastrophe.ts`, `mobius.ts` and
`collision.ts`; pages link by URL and uid rather than importing each other's
scripts. Splitting into two repositories would duplicate or version those
shared pieces, turn loose links into cross-repository bumps, and add a second
push and CI surface. The context pressure came from loading the whole history
at startup, not from the directory layout. Keep one repo; split the reading and
the session scope.

## The two tracks

| track     | status | reading list                   | areas                                                                                                                                                                                                              |
| --------- | ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core`    | active | `state/READING-core-int.md`    | `core-engine`, `app-shell-pages`, `database-and-visible-record`, `catalogue-book-finder`, `rotation-labs`, `chebyshev-chains-zeta`, `desks-and-export`, `photo-archive`; dormant `legacy-workbench`, `legacy-docs` |
| `variety` | active | `state/READING-variety-int.md` | `variety-main-curves`, `variety-vine`, `vine-desk`, `variety-turtle`, `variety-solver`, `path-analysis`; rejected `shape-family-method`, `random-number-variety`                                                   |

The machine registry `state/repo-status.json` gives every area a `track` field
and declares the two `tracks` entries with their reading files.
`scripts/check_repo_status.mjs` fails when an area has no track, a track has no
reading file, a reading file names no area of its track, or a track reading file
grows past **140 lines**. The check keeps the small opening small.

## Choosing a track

Look up the action's area in `state/repo-status.json` (the clean spec or the
action's `next-fhandoff-int.md` line names it). If the action touches only the
six variety-track areas or their specs, read `state/READING-variety-int.md`;
otherwise read `state/READING-core-int.md`. When an action genuinely spans both
tracks, split it into two sessions or two actions rather than loading both
reading lists. The existing vine-only shortcut `v-focus.md` remains the
specialised opener inside the variety track.

## What every opening loads now

1. `senior-dev.md` — the twelve working rules.
2. `state/HANDOFF-int.md` — the **tail only**, current truth.
3. `next-fhandoff-int.md` — the one action and its `Proves:` line.
4. The chosen track reading file, then only the clean spec/problems file and
   the code paths the action names.
5. `state/REGRESSIONS-int.md` rows for any control touched; `state/DESIGN-int.md`
   and `TODO.md` and `LTMemory-int.md` are searched for the section the action
   needs, never read whole at opening.

`state/READING-int.md` keeps the full Tier 0/Tier 1/Tier 2 tables for memory,
plan, design and cross-track work; its short-opening section points here. The
old habit of reading every Tier 0 file on every `/focus` is retired because it
is what took a session to full context on 2026-12-17.

## Session hygiene

- One action per session or per handoff row; finish at `Proves:` and stop.
- Check `scripts/ctx.py` when in doubt. The tool reports measured context and a
  `warn` at 70% / `STOP` at 85% verdict; at `STOP`, write the handoff and start
  a fresh session rather than loading more history.
- Put new facts in their one home; link to a file rather than restating it in a
  reading list, handoff or spec.
