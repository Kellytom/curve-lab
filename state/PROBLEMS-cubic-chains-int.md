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
