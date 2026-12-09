> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.**
> The curve is its formula: `x(t)`, `y(t)` and an origin. The rows are kept as evidence and
> warn at the data site. See `LTMemory-int.md` (head and foot) and `state/DESIGN-int.md`
> §2026-12-08.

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

## 5 · Five doubles' chains would have followed the wrong arc — 2026-12-08

**What was wrong.** A double names a parent wonky and two cut parameters, and two arcs lie between
two cuts: the finite one `[t0,t1]` and the one that wraps through `t = ∞`. The record's half name
(`NW`/`SE`) does not decide it: the cuts themselves sit on the line `y = x`, so an arc's midpoint
can be on the line (c-0289's arcs both read `y = 0 = x` at their middles), and on c-0298 the arc
the drawing was cut from is the one the name says is the other half. Measured against the formula,
the five records' stored paths miss by 4.5–25% of the figure whichever interval is used.

**The fix.** The five doubles' chains follow the record's stored drawing — centripetal Catmull-Rom
through its own stations, `tier: sampled` — and the JSON says the formula they were drawn from.
Fitting the formula to a path that does not lie on it would put a number on a curve the record does
not hold.

**The guard.** `tests/js/catalogue-curves.test.ts` compares every chain with its record's stored
path after one uniform scale; a wrong half or a wrong mirror misses by ten per cent or more, and the
test fails at 1.5%. The record repair is in `TODO.md`.

## 6 · Every chosen curve was drawn twice — 2026-12-08

**What was wrong.** The "Chosen on the plates" grid rendered a card for every chosen plate, and
the tier groups below rendered the same curves again: 259 cards for 144 curves, the same HTML `id`
four times on one page.

**The fix.** The plates grid now lists only the plates that have no chain (none today), and each
curve appears once, in the group that says what its chain is.

**The guard.** The page's card ids are unique (checked by counting `article.chain-card id=` in the
rendered page); a returning duplicate shows up as a count above the export count.

## 7 · Four cards drew a curve shifted out of its own frame — 2026-12-08

**What was wrong.** `c-0012a`, `c-0012b`, `c-0012c` and `c-0010b` ("squiggle", "squiggle2",
"squiggle3", "pringle") drew a small curve in a corner of the card. Their coordinates are on the
store grid (10^7 units) and the SVG's viewBox used those numbers; the renderer placed the path about
45% above its own viewBox, so the picture was a clipped fragment.

**The fix.** The SVG is written in millimetres: `viewBox="0 0 <w> <h>"`, path coordinates
subtracted from the box origin and scaled to the 100 mm long side, the flip in the same small
units. The record's exact store-grid controls stay in the JSON.

**The guard.** `tests/js/cubic-exports.test.ts` ("the artboard is written in millimetres") requires
`viewBox="0 0 ` and one flip in every chain file.

## 8 · Three cards were marked copies that were not — 2026-12-08

**What was wrong.** `[CZ]` was put on every card whose cubic chain matched another card's exactly:
`c-0001a`, `c-0057b`, `fig57`. The operator corrected all three — `c-0001a` is "a curve with offset
curves included", `c-0057b` "is full", and Fig. 57 "is not a CZ, but seems to contain the same
curve with different information". An identical spine is not a derivation: a trim to the whole
interval is the same curve re-saved, and Fig. 57 is the same geometry with its own speed pair.

**The fix.** The badge is written only for a shortened parameter interval (a trim with `from > 0`
or `to < 1`) or an explicit window (Fig. 50c on Fig. 50b), so six cards carry it: `c-0022a`,
`c-0028a`, `c-0057a`, `c-0057c`, `c-0058a`, `fig50c`. Fig. 57 keeps its own sentence, "the same
curve as Fig. 47", in the formula box.

**The guard.** The count of `[CZ]` badges on the rendered page is 6, and each is a card whose JSON
has `zoom: true`.
