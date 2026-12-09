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

## 9 · Five `[CZ]` badges vanished on a re-export — 2026-12-08

**What was wrong.** The six zoom cards are `c-0022a`, `c-0028a`, `c-0057a`, `c-0057c`,
`c-0058a` and `fig50c`. A later re-export of the five trims wrote their JSONs with `zoom: true`
but no `copyOf`, because the printed-formula branch of `catalogueSpec` computed the shortened
interval and forgot the parent. The page reads both fields from the file, so five badges
disappeared while the cards stayed. Nothing failed: a missing badge is not a broken page.

**The fix.** `catalogueSpec` now sets `copyOf` from the record's own `params.cut.of` whenever the
trim is shortened, in both printed-formula branches, so a re-export keeps the badge. A full
`0..1` trim is still not a copy: `c-0057b` is the full curve re-saved.

**The guard.** `tests/js/cubic-exports.test.ts` ("a trim keeps its parent and its zoom badge")
names the six pairs and fails on a missing `copyOf`, a missing `zoom`, or a wrong parent.

## 10 · The numbers table called a formula and a chain by one word — 2026-12-08

**What was wrong.** The table at the foot had one column, "the chain", filled from `tier`. But
`tier` says what the *formula* is (exact rows, a rational ratio), while the chain above degree
three is a fit whatever the formula is. The operator: "so what is exact is exact etc...." A row
could read "exact" beside a chain with a measured error.

**The fix.** Two columns: "the formula" (exact polynomial, exact rational, a fit, sampled, a
drawing, or an exact integral of a speed pair) and "the chain", which says `exact` only when the
measured error is 0.0000% and `a fit` otherwise. The lede states both facts and why an exact
formula does not make a fitted chain exact.

**The guard.** The chain column is computed from the measured percentage, never from a label, so
it cannot disagree with the error printed beside it. The formula column is computed from each
file's own `formulaKind` (and `kind` for the earlier export), so it cannot drift from the record.

## 11 · Both pages threw `ReferenceError: ledgerLabel` after the ledger was shared — 2026-12-09

**What was wrong.** To give `/cubic-chains-simple/` the same groups, the group logic moved into
`app/src/lib/cubic-ledger.ts`. The page's 211-line head was replaced in one step with a short head
that named the imports by hand, and `ledgerLabel` — used by the numbers table below — was left out.
The page answered `ReferenceError` at request time. `astro check` passed, because a bare identifier
inside an Astro template is not a type error until the page runs.

**The fix.** Both pages import `ledgerLabel` again. The body never changed; the name is in scope.

**The guard.** `/cubic-chains-simple/` is now in `check-pages.mjs` with `/cubic-chains/`, so a page
that throws fails the gate. The click check also records `pageerror`, and reports `errors: []`.

**The lesson.** A structural move needs a name-scope pass: keep the old head, delete only what
moved, then grep the body for every name it uses.

## 12 · Every `[simplify]` button was disabled on its first render — 2026-12-09

**What was wrong.** The buttons read the formula from the card, which prints `x(t) = −363/25t + …`.
The parser accepted the bare expression and refused `x(t) = …`, so every card was told "this
formula is a ratio or an integral", and the buttons were disabled.

**The fix.** `parseMonomial` drops a leading `x(t) =` / `y =` label before parsing; the display puts
the label back, so a simplified formula still says which axis it is.

**The guard.** `tests/js/simplify-formula.test.ts` parses the operator's own c-0002 example with its
label, and the Playwright click on `#c-0002` reads the simplified text and the kept count.

## 13 · `[simplify f]` implied a cheap tidy; it is a different curve — 2026-12-09

**What was wrong.** The first readout said how many terms were kept and the largest dropped term as
a share of the largest ("largest dropped 0.3% of the largest"). That reads as a harmless tidy. The
measured movement of the drawn curve says otherwise: on c-0002 `[simplify f]` moves the curve by
**40.94% of its short side**; across the exports the cheapest term-drop is **2.19%**, and on the
giant-coefficient family (c-0071 and its neighbours) the movement is thousands of percent, because
the coefficients cancel. Rounding alone (`[simplify c]`) is under 0.05% on 136 of 152 axes.

**The fix.** The card carries its model short side (`data-model-size`, from the export's `box`), and
the readout now measures the movement over the parameter interval at 240 points, both axes, and
prints it. At 0.1% or more `[simplify f]` says "a coarser curve, not the same one."

**The guard.** The browser run reads both sentences on c-0002 (0.00% for `c`, 40.94% and the warning
for `f`); the unit test pins the term share and the kept terms.

## 14 · The rule's first report measured the untrimmed curve — 2026-12-09

**What was wrong.** The first measurement of the operator's span rule fitted each curve from the
JSON's `bezierControls` and reported `c-0058a` at 7.62%. The exporter's own number is **2.000%**.
The JSON's controls are the untrimmed formula; a trim is cut at its own `t` range before the spans
are fitted, so the report measured a different curve from the one the card draws.

**The fix.** `scripts/degree_rule.ts` now reads the `spanRule` the exporter records in each JSON and
fits nothing itself, so a trimmed or placed piece reports the exporter's own measure.

**The guard.** The report's numbers and the page's numbers come from one field; the test checks
`target = degree + 1`, `spans <= target`, and the grey path exactly when the error is 0.1% or more.

## 15 · `--every` threw on the oldest station export — 2026-12-09

**What was wrong.** `node scripts/export_cubic_chain.ts --every` listed every JSON on disk, logged
`skip fig14: no exact rows`, and then threw on the same id, because the skip only printed and did not
remove it from the list.

**The fix.** The id list is filtered against `resolveSpec` before the build, with one line naming
each skip.

**The guard.** The run completes over every resolvable file; the 114 rule rows in
`workbench/degree-rule.json` are the evidence.
