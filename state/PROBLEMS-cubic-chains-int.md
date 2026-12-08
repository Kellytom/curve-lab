# PROBLEMS — the cubic chains (`/cubic-chains/`)

Every fault this page has had, with the cause, the fix and the guard. The clean
description is `state/SPEC-cubic-chains-int.md`.

## 1 · The page was a 500: the layout import was one level short

**What was wrong.** The page lives in a subfolder, `app/src/pages/cubic-chains/`, but its
imports were written for a page directly under `pages/`: `../layouts/BaseLayout.astro`
resolved to `app/src/pages/layouts/…`, which does not exist. The dev server answered
`FailedToLoadModuleSSR` with an empty body; the log line named the import.

**The fix.** `../../layouts/BaseLayout.astro` and `../../lib/cubic-exports.ts` — one
level further up, the same as every other page in a subfolder.

**The guard.** `app/scripts/check-pages.mjs` now carries `/cubic-chains/` in its route
list, so the build gate fetches the page and fails on a page that does not render, before
it can be called finished.

## 2 · Three narrow columns made the wide figure small

**What was wrong.** The first grid used `minmax(420px, 1fr)`, which at 1400 px gives three
columns of about 420 px. Fig. 14c is the widest figure (126 × 69 model units); at that
width its drawing was the smallest thing on the page while its card had the most empty
space under it.

**The fix.** `minmax(520px, 1fr)`, the same two-column reading the Chebyshev pages use at
this width, so each drawing gets about 600 px.

**The guard.** By eye on the rendered page at 1400 px; the figure sizes are the export's
own 100 mm artboard scaled to the card, so the comparison is between cards, not against a
fixed number.

## 3 · The first load after the schema change was a 500

**What was wrong.** The page asked for `prisma.figureNote`, which the running server's
Prisma client did not have. The schema and the generated client were right on disk; the
server had started before the model existed. Worse, `astro dev stop` said "No dev server
is running" while the daemon (started with `--json`) still held port 4321, so the restart
block started a second server that could not bind and the old one kept answering.

**The fix.** Find the pid on the port (`lsof -nP -iTCP:4321 -sTCP:LISTEN`), stop that
process, then start with the handon's block and read `/api/health`.

**The guard.** None yet, and that is the honest state: a page that names a Prisma model
the client does not have fails at request time, not at build time. Recorded in `TODO.md`
so the `dev stop` blindness to a `--json` daemon is not met again.

## 4 · The browser check passed on a failed save

**What was wrong.** The check waited for the word `saved` in the status line. The failure
message is `not saved: …`, which also contains `saved`, so a refused POST satisfied the
wait and the check read the database before the save could land.

**The fix.** The wait polls the database for the value the click promised, with a 10 s
limit; the status word is no longer the proof. A helper, `untilStored`, keeps the three
clicks in one shape.

**The guard.** The check is in `app/scripts/check-all.mjs`, and the failure it would have
missed was the one it exists for: a button that highlights and writes nothing.
