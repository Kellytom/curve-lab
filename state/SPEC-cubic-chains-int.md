> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.**
> The curve is its formula: `x(t)`, `y(t)` and an origin. The rows are kept as evidence and
> warn at the data site. See `LTMemory-int.md` (head and foot) and `state/DESIGN-int.md`
> §2026-12-08.

# SPEC — the cubic chains (`/cubic-chains/`)

**Status, 2026-12-08:** built for the operator's ask, the first page that lists the
exports rather than the theory.

**The operator:** "could yoi please make a page just for the curves exported to svg
inkscape so i can keep track..."

**The page:** `app/src/pages/cubic-chains/index.astro`.
**The list:** `app/src/lib/cubic-exports.ts` (reads `out/chebyshev/*.json` and `*.svg`).
**The files it serves:** `app/src/pages/api/cubic-chain/[id].svg.ts`.
**The exports:** `scripts/export_cubic_chain.ts` (the per-figure chain) and
`scripts/export_chebyshev_fig14.ts` (the earlier station-based Fig. 14).
**The test:** `tests/js/cubic-exports.test.ts`.
**The live check:** `app/scripts/check-pages.mjs /cubic-chains/`.

## What it is

An index of every drawing in `out/chebyshev/`. Each card is one exported figure: the
SVG drawn on the page, its formula, its span count, its measured error and the reference
that error is a share of, its tolerance, its artboard size, and the two files it came from.
The exact curve is the record; the cubic chain is the drawing.

**The sixteen asked for on 2026-12-08** (their own section, after the chosen four): Fig. 13
from `/chebyshev-search/`; the family pairs T2,T3, T3,T4 and T4,T5; the eye of T2,T3; the
join of T2,T3 to T4,T5 at (1,1); the nine integration rules (Figs 47–55); and Fig. 57, the
PH curve of T4,T7's own speeds, which is the same geometry as Fig. 47 and says so. The span
cap is declared per figure: 40, except **Fig. 50** at 48, because 0.1% of its short side
needs 44 spans. A cubic curve is reproduced exactly by cubics, so T2,T3 and its eye report
zero error in eight spans each.

At the top is **where there are curves to choose**: one table naming the pages that carry
choosable figures (`/chebyshev/`, `/chebyshev-search/`, this page, `/picks/`, `/exp/`,
`/plates/`, `/zeta-spiral/`), what is on each, and why a choice belongs there. Then the
figures the operator chose lead — Figs 14b–14d and the G3 figure — the earlier experiments
follow, then the one working drawing (the split points), and the chosen `/exp/` panels close
the page in their own group. A table at the foot repeats the numbers so the whole set can be
checked at a glance.

## Rules, each with a check

- [x] **One card per file.** Every `.svg` in `out/chebyshev/` is listed; a card whose
  `.json` exists prints that JSON's numbers. Check: `tests/js/cubic-exports.test.ts`
  (the file pair exists; the SVG markup loads).
- [x] **The chosen four lead, in the operator's order:** 14b, 14c, 14d, g3pair. Check:
  the same test (`deepEqual` on the first four ids).
- [x] **No number is typed twice.** Formula, spans, error, reference and tolerance come
  from the JSON the export wrote. Check: the page imports only `cubicExports()`; the test
  reads the same files.
- [x] **A per-figure chain is at most 40 spans and under its tolerance.** Check: the
  test fails on 41 spans or on `percent / 100 ≥ tolerance`.
- [x] **The error names its reference.** A short figure is judged against its short side;
  the earlier three experiments keep the long-side measure they were reported with. The
  card prints which one. Check: the JSON's `errorReference`, shown for each chain.
- [x] **The artboard is 100 mm on the long side, +y up, one flip.** Check:
  `scripts/export_cubic_chain.ts` writes it; the JSON records `svg.longSideMm` and the
  two dimensions.
- [x] **The raw SVG is one click away.** `/api/cubic-chain/<id>.svg` serves it with the
  id pattern checked and the resolved path kept inside `out/chebyshev/`. Check:
  `curl -s -o /dev/null -w '%{http_code} %{content_type}'` on `/api/cubic-chain/14b.svg`
  gives `200 image/svg+xml`.
- [x] **The page is a page of the app.** One `<main>`, the shell's half-inch margin, the
  draft mark, the three type buttons, no self-link. Check: `check-pages.mjs /cubic-chains/`.
- [x] **A page carries no rules.** The frontmatter calls `cubicExports()` and
  `exportFiles()`; the reading, the ordering and the titles live in the lib. Check: the
  page's only logic is those two calls and the two text helpers `spansText`/`errorText`,
  which format strings and compute nothing.
- [x] **The drawing is not called an analytical figure.** The artboard has no axes or
  ticks; the page says Inkscape receives the artboard and the card carries the numbers.

## The choice row (added 2026-12-08, the operator's next ask)

The operator: "now we have to store the information for all the curves i choose in the
database. easiest would be to add a star 1-10 and chosen button to the existing pages i
think..."

Every curve card carries one row: ten stars, `none`, and the `** chosen` mark. The working
drawing (the split points) does not — it is a drawing of cuts, not a curve.

- **The row opens on the database, not on zero.** The page reads `FigureNote` rows on the
  request and writes `stars` and `chosen` into the host's data attributes; the browser
  script paints from them. Check: `readFigureNotes()` in the page frontmatter.
- **A click posts one field.** A star sends `stars`, `**` sends `chosen`, so a later rating
  cannot clear the pick and a later pick cannot clear the rating. Check:
  `app/tests/figure-notes.test.mjs` ("a star click carries no chosen field"), and
  `check-figure-choice.mjs` reads the row after each click.
- **A click either saves or says it did not.** The row prints `saving…`, `saved`, or
  `not saved: …`, and a failure puts the old value back. Check: the same browser check;
  its wait reads the database, because the word `saved` also matches `not saved`.
- **The record is the figure, not only the number.** `FigureNote` holds the id, the page,
  the title at the moment it was rated, the figure's own record (`out/chebyshev/<id>.json`),
  and the rating. Check: the schema and the API's zod payload.
- **The mirror follows the database.** `workbench/figure-notes.json` is rewritten on every
  save (and `scripts/sync-data.sh` pushes it), so a lost database can be rebuilt. Check:
  `saveFigureNotes` writes it; the browser check restores its own test row and rewrites it.
- **The check leaves the database as it found it.** It rates, reloads, picks, clears, then
  restores or deletes its own row. Check: the tail of `check-figure-choice.mjs`.

## The chosen catalogue curves — 2026-12-08

The operator: "let me know once you have constructed cubic beziers for all the chosen curves."
Every curve marked `**` on `/plates/` (117 today) now has one SVG and one JSON in `out/chebyshev/`.

- [x] **One pair per chosen uid.** Check: `tests/js/catalogue-curves.test.ts` walks the chosen
  list from `workbench/curve-notes.json` and asserts the `.svg` and `.json` exist for each.
- [x] **A record with its own rows or control points is converted exactly.** The speed rows are
  integrated and the control points are read in the Bernstein basis; the chain is a fit to the
  span, and the span's parameter interval is in `chain.parameters`.
- [x] **A family record is rebuilt from its formula, never from its stored path.**
  `app/src/lib/catalogue-family.ts` writes the hybrid (`x = C^p·P`, `y = S^q·P`), the double, the
  two walker maps, the mobiles and the septic and solved-crossing rows. Check: the test compares
  each chain with the record's stored path after one uniform scale.
- [x] **A rational curve uses its projective chart.** `u = t/(1+t)` puts t = ∞ at a control point,
  so one exact Bézier covers t ∈ [0,∞] and its mirror covers t ∈ [−∞,0]; the chart's controls are
  `a_k / C(n,k)`, and the test asserts the chart equals the formula at five parameters to 1e-9.
- [x] **The tolerance is 0.1% of the short side, measured.** A rational span is measured at 65
  points and a sampled one at 33; the fit splits while the measured error is over half the
  tolerance. The JSON says the number is measured, and the tier (`exact`, `fitted`, `sampled`).
- [x] **The span cap is declared per figure.** 40 for the eight display figures; a catalogue curve
  declares its own — 200 by default, because its degree is 20–60 and 0.1% needs 40–60 spans.
  The gothic arch declares 700 (it is the stored drawing, 630 stations). Check: the test reads
  `maxSpans` from the JSON and fails a chain over it.
- [x] **A trim is the parent on a shorter interval, not the parent.** A record with
  `params.cut.mode = "trim"` is split in Bernstein space at its own `from`/`to`, so five trimmed
  variants export their cut curve.
- [x] **The groups name the formula, not the chain.** Polynomial, rational, sampled/drawing; each
  lede says the chain's error is on the card and that only degree three or less reproduces exactly.
  Check: `formulaKind` in every JSON, the page's group titles.
- [x] **Only chosen curves are drawn.** The groups filter on `Note.chosen`; `c-0269` (a sin
  function) and `c-0008a` are no longer chosen and do not appear. Check: the chosen set from
  `workbench/curve-notes.json` against the page's card ids.
- [x] **The three fitted curves are carried elsewhere.** `c-0015`, `c-0017` and `c-0018` are the
  only row curves whose rows do not integrate to their printed formula (the fits); their chains
  live on `/euler-log-chains/` with `tier: "fitted"`, and the ledger links to that page. Check:
  `CARRIED_ELSEWHERE` in `app/src/lib/cubic-exports.ts`, and the ledger has no card for them. The
  gothic arch `c-0008a` is carried on the same page, for its own reason: its chain follows the
  desk's cut-and-mirror drawing.
- [ ] **The five doubles are an exception, named.** Their stored path and their named formula
  disagree by 4.5–25%, so their chain follows the record's drawing (`tier: sampled`) and
  `TODO.md` carries the repair. Check: the test's path comparison would fail if the chain followed
  a different half; the JSON note says which.

## One card per curve, and a copy says so — 2026-12-08

The operator: "make sure to dedup everything", then "put a nice [CZ] in all the ones that are
copies and zoomed ... and put all the copy zooms next to the originals."

- [x] **No curve is drawn twice.** The "Chosen on the plates" grid used to render every chosen
  curve again, on top of its group; it now lists only the plates that have no chain. Check: no id
  appears twice in the page's card markup (259 cards before, 144 after).
- [x] **A zoom is marked and beside its original; an identical chain is not a copy.** Only a card
  that is the same curve over a shorter parameter interval (a trim) or a square window on it (a
  view) carries `[CZ]`; a record whose chain happens to coincide is its own curve. The operator,
  2026-12-08: "c-0001a is a curve with offset curves included, not a CZ", "c-0057b is full not CZ",
  "Fig. 57 ... is not a CZ". The six trims are `c-0022a`, `c-0028a`, `c-0057a`, `c-0057c`,
  `c-0058a`, `fig50c`; the two `/exp/` details carry it as windows, the Fig. 5 window after
  `c-0057-thirteenth` and the Fig. 36 window standing alone because its panel is not a chosen card.
  Check: each carries `zoom: true` in its JSON, and a `copyOf` whose parent is on the page.
- [x] **The artboard is millimetres.** The SVG's viewBox is `0 0 <w> <h>` in mm, so the path
  coordinates are 0–100; the record's store-grid numbers stay in the JSON's `exact` block. Check:
  the `viewBox` starts `0 0` and the flip (`scale(1 -1)`) appears once.

## The chosen /exp/ panels — 2026-12-08 (the operator's next ask)

The operator: "at the bottom add some more from exp. first of all all the newly chosen ones, and
also Fig. 5 centre — c-0057-thirteenth and Fig. 36 detail — T4(t + t³), T7 rotated · lower crossing,
zoomed out slightly. obviously grab the formulas from the original..."

Every chosen `FigureNote` whose page is `/exp/` (26 today) now has one SVG and one JSON in
`out/chebyshev/`, and the page lists them in a group at the foot, "From /exp/".

- [x] **One card per chosen panel.** The ids are the panel uids. Check:
  `tests/js/cubic-exports.test.ts` walks `workbench/figure-notes.json` and asserts a card exists for
  each chosen `/exp/` id.
- [x] **The card prints position formulae, never a speed pair.** `formula.x` and `formula.y` are
  `x(t)`, `y(t)`: the literal rows from `exp/rows.json` or `CURVES`, the even–odd form expanded
  exactly for `c-0057-thirteenth`, and, for the 12 desk saves, the position integrated once from the
  desk's `p`, flat spots and amplitude — the file's note says so. Check: the same test fails if a
  formula contains `x′`, `y′` or "speed".
- [x] **A detail is a window beside its parent.** `exp-detail-fig5-centre-c-0057-thirteenth` is a
  3-unit square centred at `t = 1/2`, a copy of `c-0057-thirteenth`;
  `exp-detail-fig36-composed-t4-g-t7-rot` frames the lower crossing cluster a little wider than the
  page's zoom, a copy of `composed-t4-g-t7-rot`. Both carry `zoom: true` and sit after the parent.
  Check: the same test.
- [x] **The export is `--exp`.** `node scripts/export_cubic_chain.ts --exp` writes the 26 panels and
  the two details; the cap is 200 spans and the reference is the short side. Check: the run's own
  refusal, and the 28 files in `out/chebyshev/`.

## The simple ledger — `[simplify c]` and `[simplify f]` — 2026-12-09

The operator: "make http://127.0.0.1:4321/cubic-chains-simple exactly the same... we need to get
control of some of these numbers... way too big. add a button [simplify] to every curve in
cubic-chains-simple", then: "the first button call [simplify c] add a second button [simplify f]
these are the numbers i am talking about: x(t) = −363/25t + 2178/25t² − … for Fig. 28 — euler-hook
(c-0002); also fig 29, 32, 49 etc."

`/cubic-chains-simple/` is the same ledger — same groups, order, numbering, tables and cards — with
two formula buttons, the span rule, the 50% blue previous chain and `[simple]`. The two pages share
one definition, `app/src/lib/cubic-ledger.ts`, and each reads its own export folder:
`out/chebyshev/` is the 0.1% ledger and is not changed by the rule; `out/chebyshev-simple/` is the
rule's set. The API follows: `/api/cubic-chain/` and `/api/cubic-chain-simple/`.

- [x] **The two pages cannot drift.** Both call `cubicLedger()`; the simple page adds only the
  buttons. Check: `node app/scripts/check-pages.mjs /cubic-chains/ /cubic-chains-simple/` (both
  routes are in the list).
- [x] **`[simplify c]` writes the same curve exactly when it can, decimals otherwise.** It pulls
  one scalar out of the coefficients (one scalar times integers) when the common denominator is at
  most 1,000 and the largest integer at most 5,000 — e.g. `c-0010` x as `1/15 · (−120t + 720t² − …)`
  — so no term changes; otherwise it writes decimals, and the readout states the movement. The axis
  label (`x(t) =`) is kept; the exact fraction formula stays in the export's JSON. Check:
  `tests/js/simplify-formula.test.ts` (the exact form, a decimal refused, a large scalar refused) and
  the browser read of `c-0010` ("exact: the same curve") and `c-0002` (decimals, 0.00%).
- [x] **`[simplify f]` drops the terms under 1% of the largest, shows decimals, and states how
  many of how many it kept across both axes.** The largest term is always kept. Check: the same
  test at a 10% share (5 of 9 terms), and the browser click on c-0002.
- [x] **A formula that is not a monomial keeps its exact text.** An integral, a ratio or the
  even-odd form disables the buttons and the title says why; it is never guessed. Check: the
  parser test's refusal cases.
- [x] **Display only.** No file is written and no record changes; the buttons rewrite the two
  `<code>` elements in the card, and the exact formula is in the JSON. Check: the browser click
  restores the exact text on the second press.
- [x] **A page carries no rules.** The maths is `app/src/lib/simplify-formula.ts`, the wiring is
  `app/src/scripts/cubic-simple.ts`, the test is `tests/js/simplify-formula.test.ts`.
- [x] **The page carries the porting notes.** A section at the foot, "What is fixed here, and how
  to fix /cubic-chains/", lists every change and its measured cost, the five traps, and the steps
  to put the same changes on the original page — so the original can be fixed deliberately, not by
  memory. Check: the section is in the page and linked from the lede.
- [x] **A page carries no rules.** The maths is `app/src/lib/simplify-formula.ts`, the wiring is
  `app/src/scripts/cubic-simple.ts`, the test is `tests/js/simplify-formula.test.ts`.
- [x] **The page carries the porting notes.** A section at the foot, "What is fixed here, and how
  to fix /cubic-chains/", lists every change and its measured cost, the five traps, and the steps
  to put the same changes on the original page — so the original can be fixed deliberately, not by
  memory. Check: the section is in the page and linked from the lede.
- [x] **No dead buttons.** A formula that is an integral, a ratio or the even-odd form hides the
  two buttons; the page says how many cards can be simplified ("76 of 168" today). Check: the
  browser run counts the hidden groups and reads that line.
- [x] **The whole page at once, and remembered.** One row above the ledger sets every readable card
  to `simplify c`, `simplify f` or `exact`; the choice is stored in `localStorage` under
  `cubic-simple-mode` and restored on load. Check: the browser run applies `c`, reloads and finds
  the same text, then restores `exact`.
- [x] **`[simplify f]` refactors the formula, and the refactored curve is red behind the black.**
  It drops terms only while the drawn curve stays within **5%** of its short side, keeps exact
  fractions, and the card draws that formula's curve in red (`#d62728`) behind the black original;
  the readout states the movement. Measured: only 13 of 102 formulas can lose a term even at 5%
  (14b 0.25%, 14c 0.86%, comp-t6g-t8g 0.98%); the median first drop costs over 1,000%, so most
  formulas, c-0002 included, are refused with that sentence. Check:
  `tests/js/simplify-formula.test.ts` (a term dropped inside the allowance, nothing dropped when it
  cannot be afforded, exact fractions kept); the browser run reads 14b (2 of 22 terms, 2.08%, one
  red path), c-0019 (1 of 14, 4.88%) and c-0002 (refused, no red path).

## The derivative is not the formula — 2026-12-09

The operator: "you keep confusing the derivative and the curve. the derivative is by definition
derivative, meaning coming from something else."

- [x] **The curve is x(t), y(t) and an origin; the derivative comes from it.** A card prints the
  position, never `x′`, `y′` or an integral standing in for the curve.
- [x] **PH is a property of the derivative.** A PH curve's derivative factors as `x′ = u² − v²`,
  `y′ = 2uv`, so the speed `u² + v²` is a perfect square and arc length and offset are exact. The
  pair is derived from the curve; choosing it first is a construction method, not a definition.
- [x] **The PH figures print their position.** 14b–14d, fig13, mixed14 and figs 47–55, 57 have
  their exact position polynomial on the card (14b: `x(t) = -821807959/16777216·t − …`), and their
  formula buttons work. Check: the simple-set guard test fails on any `∫` in a chain card's
  formula, and the browser run reads 14b's position and the enabled button.
- The plain ledger keeps its older files as they are (the operator's instruction); it is the same
  code path, so any re-export of it would print positions too.

## The degree rule and the blue previous chain — 2026-12-09

The operator: "no more than the highest power+1 for the number of beziers. if there are x^7, then
8 beziers. try that", then "if the error is big, you can show the old curve as 50% gray behind the
new curve black", then "add a button to accept the simplification [simple]".

- [x] **The rule is a cap on the export.** A chain longer than `highest power + 1` is re-fit at
  exactly that count; a shorter one is left alone. The exporter records `spanRule` in the JSON, and
  the 0.1% gate applies only where the rule does not bind. Check: `tests/js/cubic-exports.test.ts`
  ("the degree rule") asserts `target = degree + 1` and `spans <= target` on every ruled chain.
- [x] **A big error shows the previous chain.** When the rule's error is 0.1% or more, the old 0.1%
  chain is written first in the SVG at `#0000ff`, opacity 0.5, class `chain-underlay`, under the
  black chain; the card states both. Check: the same test requires the blue path exactly when the
  error is 0.1% or more; the Playwright run counts two paths on `c-0058a`.
- [x] **`[simple]` accepts the black chain.** It hides the blue path for that card, remembers the
  choice in the browser, and restores it on a second press; both chains stay in the files, so the
  choice is a view, not a deletion. Check: the Playwright run clicks `c-0058a`'s `[simple]`, reloads
  and finds the blue still hidden, then restores it.
- **The numbers:** 114 polynomial chains carry the rule; 7 stay under 0.1%, 29 under 0.5%, 53 under
  1%, 98 under 2%, 16 over 2% (worst `half-p-rot` 4.375%). The report is `state/DEGREE-RULE-int.md`
  and `workbench/degree-rule.json`, built by `scripts/degree_rule.ts` from the exports' own
  `spanRule` fields.

## The /exp/ panels — the chain is built from `x(t)`, `y(t)` — 2026-12-09

The operator, after the first export: "make sure you are not using derivatives or speed curves,
right? actual xy formulae not deltas, right?" and "why is everything referenced speedcurves?"

- [x] **The card and the JSON print position formulae.** `formula.x` and `formula.y` are `x(t)`,
  `y(t)`. The 14 rows panels take the literal position rows; `c-0057-thirteenth` expands its
  even-odd form exactly; the 12 desk saves integrate `p` and the flats **once**, exactly, and the
  note says the position came from them. Check: `tests/js/cubic-exports.test.ts` fails on
  `x′`, `y′` or "speed" in a formula, and the panel test walks all 26 chosen ids.
- [x] **No stored speed row is drawn**, and `/exp/`'s own speed strip is a diagnostic, not the curve.

## Inherited invariants

From `state/SPEC-chebyshev-int.md` and the figure rules in `state/READING-int.md`:
one `<main>` and the shell's half-inch margin; +y up with the flip at output, in one
place; the exact station data is the record and the drawing between stations is
approximate; the figure is labelled — here by the card, because the SVG is an export and
not a data figure; no page-specific margin.

## What is not built

- **No editing on the page.** The exports are written by the script and committed; the
  page is read-only.
- **No preview of the JSON.** The file paths are printed; the numbers are on the card.
- **No automatic re-export.** A figure appears when its file exists; the operator or a
  session runs the script.
