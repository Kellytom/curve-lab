## 2026-12-17 — gallery cleanup, color-coded branches, 0023 family, simplified formula (landed)

Operator asked to color illustrations (binary bifurcation two complementary pastels; trifurcation
pastel palette), copy 0002–0022 to 0024–0044, group 0002–0022 as Family 1 showing just the variety
curve with one description, put 0023 and variations in Family 2 showing variety curve + complementary
turtle curve, and simplify/confirm the convex-cliff formula. Landed branch colors in turtleSvg,
47-card four-family gallery, copies, 0023b/c/d, and integer Q(r)=12−7r+7r² formula with continuity note.

Proves: `node --test tests/js/turtle.test.ts` 14/14, `node app/scripts/check-variety-turtle.mjs` ok,
`node app/scripts/check-pages.mjs /variety-turtle/` ok, `node scripts/register_turtle_gallery.mjs` 0
missing, `npm --prefix app run check` exit 0.

## 2026-12-17 — 0023 convexity-rule solve and normalised-box fitting (landed with this change)

Operator: "make 023 with the same starting turtle curve but change the solved curve and see if it is
closer. use a convexity rule on the segments. the second part after the peak is good, but the first
part is not as close..." Landed normalised-box arc-length comparison (fixes aspect warp), new
`convex-cliff` convex rational-conic segments with fixed weight 17/24, gallery card 0023 on the same
script as 0022; 0023 residual 0.000342 (wall=1/3,u1=u2=0.4), 0022 residual 0.0434 (old smoothstep
cliff), first residual 0.0736. Registered 23 rows; specs/PROBLEMS/tests/browser updated. Next:
operator reviews 0023.

Proves: `node --test tests/js/turtle.test.ts` 14/14; `node app/scripts/check-variety-turtle.mjs` ok;
`node app/scripts/check-pages.mjs /variety-turtle/ /variety-curves/` ok; `node
scripts/register_turtle_gallery.mjs` 0 missing; `npm --prefix app run check` exit 0.

## 2026-12-17 — solver crest alignment for the vertical-rise S curve (landed)

Operator gave `begin; forward 5 N; arc right to 0° radius 10; turn right to 270°; arc left to 0° on x-axis; end`
and asked to recognize its differently aligned crest. Landed wider `catastrophe-cliff` alignment grid
(u1,u2 0.1..0.8), so the curve picks the cliff family at u1=0.2,u2=0.38 (residual 0.0844 vs old bimodal
0.1390); first curve unchanged; added gallery card 0022 and registered row; specs/PROBLEMS/tests updated.
Next: operator reviews the fit.

Proves: `node --test tests/js/turtle.test.ts` 14/14, `node app/scripts/check-variety-turtle.mjs` ok,
`node app/scripts/check-pages.mjs /variety-turtle/` ok, `node scripts/register_turtle_gallery.mjs` 0
missing, `npm --prefix app run check` exit 0.

## 2026-12-17 — turtle review fixes and 0021 S-wave (landed with this change)

Operator review: remove the entry/end serif tails; crossings are not problems; example script uses
`forward 5 E` and radii 5/10/20; saved curves in a dropdown to copy/modify; plus a new typical curve
(slow arc up to 90°, E crest, slow right arc to SE, left arc closing on x-axis). Landed: flourishes
removed, crossings counted not listed as problems, hidden problems button at zero, example and
gallery on 5/10/20 lattice, 21st archetype `study-variety-turtle-0021`, saved-curve dropdown
auto-load and save-as-new uid flow, spec/PROBLEMS/twin/checks updated. Next: operator reviews 0021.

Proves: `node --test tests/js/turtle.test.ts` 13/13; `node app/scripts/check-variety-turtle.mjs`
ok; `node app/scripts/check-pages.mjs /variety-turtle/ /variety-curves/` ok; `node
scripts/register_turtle_gallery.mjs` 0 missing; `npm --prefix app run check` exit 0.

## 2026-12-17 — turtle branch/diverge/fork/spiral moves and twenty-archetype gallery (landed `70339524`)

Operator: "add the turtle commands fork, branch, diverge, whatever will be needed for true chaotic and
catastrophic curves. consult the 6-7 different methods... build up a gallery of archtypal examples like
the first one... try for 1-20 to start". Landed `branch`, `diverge`, `fork`/`bifurcate` and `spiral`
exact-rational commands; branch side traces, branch-path SVG and non-movable branch edit points;
`app/src/lib/turtle-gallery.ts` with twenty method-inspired closed archetype scripts and seeded
`TurtleCurve` rows; `/variety-turtle/#turtle-gallery` cards with load buttons; spec/problemes/HTML/twins and
check updates. Next: operator reviews the gallery and requests more archetypes or syntax changes.

Proves: `node --test tests/js/turtle.test.ts` 13/13, `node app/scripts/check-variety-turtle.mjs` ok,
`node app/scripts/check-pages.mjs /variety-turtle/ /variety-curves/` ok, `node scripts/check_repo_status.mjs`
ok, `npm --prefix app run check` exit 0, and `node scripts/register_turtle_gallery.mjs` reports 0 missing.

## 2026-12-17 — two workflow tracks and pruning questions (landed `b546f946`, `24c76368`)

Operator: "we wont split the repo actually but just divide the workflow so that context is not a
problem... we reached 100% recently. Then begin to organize and prune. make a list of questions for
files and folders for pruning... push what we have, etc. make sure github is happy." Landed two
workflow tracks (`core`/`variety`) with short reading lists capped at 140 lines and checked by
`scripts/check_repo_status.mjs`; `/focus`, `/fhandon`, `/fstart` read the short opening + track list;
added the `archive` status and `state/PRUNE-QUESTIONS-int.md` (Q1–Q29, no file moved/deleted); fixed
the doc/check gate twins; pushed `main` to `origin/main` `c6ac1e40`. Next: operator answers Q1–Q29,
then apply the labels in `repo-status.json` and the track reading lists.

Proves: `node scripts/check_repo_status.mjs` reports 18 areas and 2 tracks; `node --test
tests/js/repo-status.test.ts`, `tests/test_command_register.py`, `tests/test_doc_twins.py`,
`tests/test_llms.py`, `tests/test_page_assets.py` and `tests/test_formula_first.py` pass; `origin/main`
matches the pushed commit.

## 2026-12-17 — variety-turtle: formula text below figure and a sharp catastrophic drop in the solver (landed `2f0d5cd7`)

The variety curve solver landed in `612468ed` (fits actual catastrophe/chaos formulas, grey fitted
path, formula-varied left/right sides with width variables). Operator correction on
`/variety-turtle/`: "ok but put the formula below the illustration in text. with an explanation.
those dont look catastrophic to me. there must be a sharp drop off. what did you actually do?" —
landed in `2f0d5cd7`: added the `catastrophe-cliff` family (smoothstep rise + vertical-tangent
rational quadratic fall) which wins naturally with residual 0.0996 and `maxDropSlope 105.8`;
`#turtle-fit-explanation` below `#turtle-figure` prints formula, parameters, residual, steepest
drop slope, plain-English explanation and both side formulas; seed record refreshed. App check
gate fixed in `cc24327f` (`astro check`/eslint 0 errors, Chebyshev state refreshed).

Proves: `/variety-turtle/` shows fitted formula + parameters + residual + plain-English explanation
below the figure; the selected variety family has a measured sharp-drop property (not the smooth
cusp-potential arch) and the grey fit and side curves visibly show it; `tests/js/turtle.test.ts`,
`node app/scripts/check-variety-turtle.mjs` and `node app/scripts/check-pages.mjs /variety-turtle/`
pass.

## 2026-12-16 — variety-curves desk: interactive method-family chooser (operator, 2026-12-16)

The `/variety-curves/` desk landed in `0284ea90` with the four-phase rational profile, exact arc
weave, smooth dark-blue cubic chain, frame sliders, leaf decorations, bottom annotated
reproduction and ten clean actual-method studies. Next, add a method-family selector on
`/variety-curves/` so choosing one of the ten clean studies (`profile`, logistic bifurcation tree,
single-orbit sweep, cusp pitchfork, fold A2, cusp A3 surface, bimodal crisis map, rational circle
map, Shilnikov spiral-loop, U/V/W/M/N shapes) displays that method as the main clean drawing with
its formula/readout, while keeping the existing desk controls and checks green.

Proves: all ten method studies can be selected and each shows its formula/diagram readout; the
clean main figure redraws for the selected method; `node --test tests/js/variety-curves.test.ts`,
`node app/scripts/check-variety-curves.mjs` and `node app/scripts/check-pages.mjs /variety-curves/`
pass.

## 2026-12-16 — vine desk: standalone modules (standalone landed `09e50b53`; seasons/coverage still to build)

The operator's next-session spec (`state/SPEC-vine-int.md` §4) asks that chaos, catastrophe, Möbius
and collision detection stand alone, with growth seasons and light-seeking field coverage to follow.
The standalone modules landed in `09e50b53`; the remaining season plans, light-seeking
`fieldCoverage` integration, variable/intensity ordering and branch capacity budget are still
unbuilt.

Proves: `app/src/lib/chaos.ts`, `catastrophe.ts`, `mobius.ts` and `collision.ts` have no vine imports; `tests/js/chaos.test.ts`, `catastrophe.test.ts`, `mobius.test.ts`, `collision.test.ts` and `tests/js/vine.test.ts` pass; `node app/scripts/check-vine.mjs` and `node app/scripts/check-pages.mjs /vine/` pass. Season/coverage features pass their named spec checks when built.

## 2026-12-16 — vine desk: bifurcation, chaos and catastrophe (landed `af80efa3`; variation `3d8aace2`)

The operator: "the next session will include biforkation and chaos and catastrophy code..." Continue the `/vine/` branch: add bifurcation, chaos and catastrophe code and theory on top of the exact-circle/Gaussian-rational growth warp, fixed foliage, harmony/variety algorithm and Born weights.

Proves: `/vine/` demonstrates at least one exact rational bifurcation, one labelled chaos experiment with a measured separation/attractor readout, and one catastrophe regime switch; `node --test tests/js/vine.test.ts`, `node app/scripts/check-vine.mjs` and `node app/scripts/check-pages.mjs /vine/` pass. (Landed `af80efa3`; deterministic Halton variation and full spec followed in `3d8aace2`; v-focus in `a762405b`.)

## 2026-12-10 — the chain ledger and the simple page (landed)

The operator's chain asks, all landed: the degree rule (at most power + 1 spans), the 50% blue
previous chain, `[simple]`, the formula buttons (`c` exact scalar or decimals, `f` refactored with a
red curve), positions not derivatives on the simple set, Fig. 5 re-cut to 15 spans, Fig. 17b as a
[CZ] zoom, the curve-only link for Inkscape and the non-scaling stroke. Across `c85d2c47` …
`51037a45`. The original page and the database were left as they were.

## 2026-12-08 (late) — the chosen /exp/ figures as cubic chains (landed 2026-12-10)

The operator, 21:42: "at the bottom add some more from exp. first of all all the newly chosen ones,
and also 'Fig. 5 centre — c-0057-thirteenth' and Fig. 36 detail — T4(t + t³), T7 rotated · lower
crossing, zoomed out slightly. obviously grab the formulas from the original..."

Twenty-six `/exp/` figure notes are chosen; thirteen are `CURVES` entries, thirteen are panel models
(blend, composed, pasted, roots). Build each chain from its panel formula (rows or model), export the
two details (a centre window on `c-0057-thirteenth`; the rotated `T4(t + t³), T7` at its lower
crossing, zoomed out), and list the group at the foot of `/cubic-chains/`.

Proves: 26 chosen exp uids write one SVG and one JSON each from their panel formula, plus the two
detail files; a "From /exp/" group lists them; `node --test tests/js/cubic-exports.test.ts` and
`node app/scripts/check-pages.mjs /cubic-chains/` pass.

## 2026-12-08 — the per-figure export (landed: the chosen figures and the 49, then the ledger)

The export pipeline exists and is proven on three curves. Run it over the operator's chosen figures
— 14b–14d and the G3-joined pair first — with the tolerance as a per-figure argument, so each figure
writes an SVG and a JSON holding its exact controls, its chain and its measured error. The previous
action named this and did not finish it.

Proves: each chosen figure writes one SVG and one JSON; every JSON names its formula, a chain of at
most 40 spans and an error under 0.1% of its _short_ side or local feature; each SVG opens at 100 mm
with +y up in one flip group; `node --test tests/js/bezier-form.test.ts` and `npx astro check` pass.

## 2026-12-08 — the Chebyshev session (landed: the page, the analysis, the seven attempts, the chain, the zeta spiral)

The operator's redirect from the /exp/ zoom to the Chebyshev family. Landed: `/chebyshev/` (57
figures), `/chebyshev-search/` (the seven attempts with verdicts and zooms), Part II with the exact
catalogue test and its twin, the integration rules, the Bézier form, `scripts/export_cubic_chain.ts`
with the control-net bound and three exports, `/zeta-spiral/` from rational turns, and the curve
vocabulary in `LTMemory-int.md`.

Proves: 47 unit tests in `tests/js/chebyshev-*.test.ts`, `tests/js/bezier-form.test.ts`,
`tests/js/zeta-spiral.test.ts`; `node app/scripts/check-pages.mjs /chebyshev/ /chebyshev-search/
/zeta-spiral/`; `npx astro check`; `scripts/chebyshev_analysis.ts --check`.

## 2026-12-07 — the zoom frames the crossing cluster (parked in TODO.md 2026-12-16; not next)

The previous action did not land: the detail zooms on `/exp/` frame the bounding box of all
crossings, so several magnifications are ×1 and the "interesting part" is not framed. Frame the
densest cluster of crossings instead, and use it to judge the composed family at the lowest degree
that keeps its crossings.

Proves: every rows curve's zoom shows a magnification above ×2 and every crossing of that curve
lies inside its window; `node app/scripts/check-pages.mjs /exp/` and `npx astro check` pass.

## 2026-12-05 — find the ornate set with the desk (landed: /exp/ sections V–VII)

The operator: "the higher degree is needed for the full design". Use `/exp-drive/` to
build the ornate families — clover, simple knots, bud, flower — by placing the flat
spots and setting the amplitude, rather than by changing the degree and hoping. Star
the ones worth keeping; they render on `/exp/`.

Proves: at least six starred curves span three shapes (clover, knot, bud/flower); each
shows its crossings and both turn counts on `/exp/`; `node app/scripts/check-pages.mjs
/exp/ /exp-survey/ /exp-drive/` and `npx astro check` pass.

## 2026-12-05 — the survey becomes the design surface (landed: /exp-drive/)

The operator: "make the survey or best practice next action". The survey already
lists 36 measured root-built curves and its stars feed `/exp/`. Add the amplitude
dial — the scale on the `q` row — beside the flat spots, so a curve can be balanced
after its roots are set, and show the crossings and the accumulated tangent turn
live.

Proves: `/exp-survey/` rebuilds a curve from its roots and a chosen amplitude; the
readout shows crossings and the accumulated turn; a starred curve appears on
`/exp/`; `node app/scripts/check-pages.mjs /exp/ /exp-survey/` and `npx astro check`
pass.

## 2026-12-04 — the mixed border print (queued)

Make the live end-to-end `/rotator-mixed/` border printable at a stated text width: a print-size
control and an SVG/PNG export, with the joins 120° (60°), 150° (30°) and 135°/150° (15°) printed
beside the figure. Proves: the page writes an SVG/PNG border at the stated width; the joins are
printed and continuous; `node app/scripts/check-rotator-mixed.mjs` and
`node app/scripts/check-pages.mjs /rotator-mixed/` pass.

## 2026-12-03 — the lace ring (parked: the rotator and mixed work first)

Build `/lace-lab/`: a 1200 tile drawn four times, turned 90° about 0 0 with the integer step
`(x, y) → (−y, x)`, the legs of neighbouring copies meeting. Proves: each copy's points are the
exact turn of the previous copy, compared not drawn; the page opens with the ring; `npm --prefix
app run check` is 0 errors. Entry point: `/lace/` lists the 19 nonic-able curves and their tiles.
The operator, 2026-12-03: "we will do lace-lab later" — parked behind the rotator/mixed work.

# PLAN-int — the next few sessions

**This is a rolling plan.** The top row that is not marked landed is the next
session's action. It is edited at every handoff — a finished row is marked
_landed_ and kept, a blocked one moves to _Parked_ with the reason, a new
direction goes to the top — and it is never rewritten from memory. It is the
queue behind `next-fhandoff-int.md`; that file names only the one action.

Each action has a `Proves:` line, so it can be judged done without re-reading
the project. The order follows the operator's instruction, 2026-11-17: **the
curves and the engine are complete before the cubic Bézier step.**

**How much a session takes is the operator's call.** Work the queue from the top,
one action at a time, each committed when its `Proves:` line is true and reported
in one line. Keep going to the next row while the operator wants more; stop when
they say stop, when a row is blocked, or when a `Proves:` line needs a decision
nobody has made — and then write the question instead of picking.

## Current (2026-12-01) — the curve as a formula, and the nonic lab

- **Landed:** both formulae recorded (`plain`, `centred`, `offset`, `origin` in `Note`), the
  even–odd split (`curve_lab/split.py`, `redo.md`), `/picks/` by formula with the four degrees
  and the divide-and-conquer tree, and `/nonic-lab/` — draw, HUD, 72 grid, the 41 chosen \*\*
  curves, exact formula and Inkscape spans in the save. Commits `e7993361` … `f8901bd9`.
- **Next:** the small hub becomes a view of the centre 12 by 12 of the 72 grid, so a drag in
  either place moves the same control point. `Proves:` loading `c-0022` and dragging one hub
  dot moves the matching big-grid dot and the pad's control point by the same amount;
  `astro check` 0 errors.
- **Parked:** R7 — the stored `speedX/speedY` rows do not integrate to the printed formula for
  all 40 picks (TODO), which decides what every drawing is a picture of.

## Split — DeepSeek1 owns the side curves, DeepSeek2 the NURBS flow (2026-11-21)

The operator: "deep1 will do the side curves (rails, offsets, whatever) and deep2 will
continue working on nurbs and curve flow from here to inkscape and back."

- **DeepSeek1:** the side curves — the per-construction partners (row speed scale, mobile
  arm, double half radius, hybrid weight), the character rail law and its fold guard, the
  tune page, the sandbox and the partner preview, the side curves on the plates, and the
  scrollwork/select exceptions. `workbench/plate_math.js`, `scripts/lib/plate-row.mjs`,
  `scripts/lib/plate-partner.mjs`, `scripts/print_plates.mjs`, `scripts/side_curves.mjs`,
  `scripts/partner_preview.mjs`.
- **DeepSeek2:** the NURBS work and the curve flow from here to Inkscape and back — the
  reduction, `app/src/lib/reduction/`, the chebyshev/parallel-bezier code, and the
  `/reduce/` desk. The plain-number formatter and its test in the tree are theirs.

Neither reserves files; the rule is the operator's latest words and the registers. Read
`docs/SIDE-CURVES.md` before changing a rail or the preset.

## Current (2026-11-26) — land what is already on disk, then clear the gate

Checked at HEAD `2b0aa130` (main, 2 ahead of origin), working tree 30 modified + 2 untracked.
**The c-0022 action is answered and landed** (this section's first row); the gate was tidied after it.

| #   | action                                                                                                                                                                                                                                              | `Proves:`                                                                                                        | state                                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Land the c-0022 finding** — the rows are the `wave3` family; the figure had lost its mirror half                                                                                                                                                  | commit; register row 76; `tests/js/figure-rows.test.ts` 2 pass; figure index 412 entries, 0 failed               | **landed 2026-11-26**                                                                                                                                   |
| 2   | **The formula test** — filter on `kind === "rows"`, so a cut record's "polyline through N stations" is not parsed as a polynomial                                                                                                                   | the test green; 213 rows records checked                                                                         | **landed 2026-11-26**                                                                                                                                   |
| 3   | **Metrics 6 behind**                                                                                                                                                                                                                                | 412/412; the data README counts are the files' own                                                               | **landed 2026-11-26**                                                                                                                                   |
| 4   | **The five new records** — `c-0028a`, `c-0057a`–`c-0057c`, `c-0058a`                                                                                                                                                                                | each has a 3000 px plate, SVG, figure, web plate and metrics row; the rail indexes merged                        | **landed 2026-11-26**                                                                                                                                   |
| 5   | **Push** — the local commits                                                                                                                                                                                                                        | `git push origin main`; remote green                                                                             | **landed 2026-11-26** — `origin/main` = `841c40b9`, 0 ahead; CI not polled                                                                              |
| 6   | **Close the two ports** — both `.ts` twins landed 2026-11-24 (`scripts/root_search.ts`, `scripts/coupler_curves.ts`); what is left is retiring or registering the Python. The register's Python twin is already gone (`tests/test_regressions.ts`). | each port has a `state/PORT-int.md` row saying "retired" or naming its last consumer; `tests/js/*.test.ts` green | **landed 2026-11-29** — both registered with one consumer each (`adder_roots.py`; `test_crossing_calibration.py`), twins 6 tests green, `check_asks` ok |

**Decided 2026-11-26:** the frames question (90 recorded vs 231 selected) waits until the curves are
in hand — do not render the 924 thumbnails yet. The hardware ask (row 13, pen display first) is open
and independent.

## Current (2026-11-24) — consolidated: the gothic desk done, the book rasters next

- **Done 2026-11-24/25 — the trim desk and its suggestion:** rational `t = p/q` cuts with the
  mirror end `(q−p)/q`, the plates-first list, rows sampling, per-branch cut marks, the tune→trim
  door, and a `recommendTrim` suggestion (constant-curvature legs, break at the curvature change
  or crossing, pull back 0.5 %, snap to a p-triple). c-0022 turned 180°; the plates page no
  longer reloads on background renders; the image-tracking policy settled.
- **Next 2 — c-0022's shape:** the operator says it looks wrong before any trimming. The plate
  and figure agree with the stored rows; compare the record with the wave3 definition and the old
  diamond figure, then correct the record or record the finding.

- **Done 2026-11-23/24 (this session):** the gothic desk (`/gothic/`, `/gothic/<uid>`) over every
  stored curve, with the measured mirror, the one-arm cut and the `?set=gothic` view; the cut as
  exact `t = 1/2 ∓ q`; the two-panel figure with the original and its integer hits; the
  rational-`t` menu; the Tschirnhausen pieces finished as six glue-ready Study rows; the four
  source pages named on the desk; the live browser check; register rows 70/71; the data repairs
  (transform slot, conversion slot, emblem generator, figures, draft badge, stills).
- **Next 1 — the missing book rasters** (`c-0398`–`c-0419`, the sidechat's next action): render
  the 3000 px plates with `print_plates.mjs --missing`, verify each file, and list them; the
  operator's book.
- **Done 2026-11-24 — the glue quintic (G3)** and its TypeScript conversion: `app/src/lib/glue.ts`
  with the six-condition solver, `glue-sandbox.ts`, `tests/js/glue.test.ts`; the page takes κ and
  dκ/ds at each end and prints all six numbers; the test pins 1e-9. The quintic's own loop mode is
  the next glue action.
- **Done 2026-11-24 — the crossings counter in TypeScript.** `app/src/lib/crossings.ts` is the
  twin of `curve_lab/crossings.py` (grid buckets, the same strict-orientation test);
  `tests/js/crossings.test.ts` matches the brute force on 50 random walks, pins a figure-eight
  and a triple point (three pairs), and the stored path records. The Python file stays for its
  Python consumers until they move.
- **Done 2026-11-24 — the analysis in TypeScript.** `app/src/lib/curve-analysis.ts` +
  `scripts/analyse_curves.ts` (the CLI): the exact metrics from `measure.ts`, the sampled spine,
  the stable crossing pairs. Six records deep-equal the committed JSON; `workbench/curve-analysis.json`
  is regenerated from the TS (405 rows: five last-decimal float differences and one semantic
  change — c-0217's two pairs at a near-stationary point were a sample-parameter artifact and are
  gone). `scripts/analyse_curves.py` is retired.
- **Next 2 — the TypeScript ports still to do:** `scripts/root_search.py`,
  `scripts/coupler_curves.py` (same algorithms, `.ts`), and `tests/test_regressions.py` → a TS
  register for the Node and browser checks.
- **Next 3 — a studied curve to a plate** needs the operator's word (Study row vs record).
- **Blocked:** the start-point shift / the symmetric cut's final reading; the human figure.

- **Landed 2026-11-23:** the rail crossings (`1f4ce27f`: dots, hidden spans, `rail-holes.json`),
  the tune page's readout and other-kinds strip (`39308c52`), the hub's stills and notes menu
  (`595cb33b`, `cedd703b`), the fold record (`9f832662`), the branch rule (`d791a41e`), the cut
  desk (`5d0208f6`, `c1c69719`, `1f7cbf59`, `69b490c0`, `6e458d6d`) and the shell's half-inch
  margin (`3dd2fca0`).
- **Not landed:** the start-point shift (needs the operator's word on the two endpoints); the
  human figure (needs the composition and the source image).
- **Next:** the 11 classical curves still missing from the collection (the count from
  `state/GAPS-int.md`), then the book set.

## Current (2026-11-22) — the side curves: equal offsets, then the starting point

- **Landed:** the equal-offset law (`3ceba869`) — the two sides take one strength (the average
  of the saved plus/minus); the bow is zero at the ends; no scaling of the drawn curve. The
  equal-sides and equal-ends test is `tests/js/plate-offset.test.mjs`.
- **Focus:** the starting-point shift — where a curve's offset endpoints differ by (dx, dy),
  move the curve's start by (dx/2, dy/2) so the gaps match. One plate generation with the
  finished law, not a loop.
- **Next:** the named scrollwork/select exceptions (the six flourish, curlicue, logspiral,
  involute are the candidates); the plate preset migration is this offset law.
- **DeepSeek2:** the NURBS reduction and the Inkscape round-trip; leave `/reduce/` and the
  plain-number formatter to them.

## Current (2026-11-21, late) — the review desk, Marginalia, the partners

- **Landed:** the review desk (`/review/`, bulk stars, scopes, refusals); the ten clickable stars;
  the plates curated (194 of 371, provenance, star order with variants); Marginalia (the docs
  ornament theme, all 371 at a quarter scale, the dot stroke); the wonks out; the side curves as
  per-construction partners (the sandbox with the row/mobile/double/hybrid families, d3 plotting,
  3 pt legend, optional caps); the row-family preview sheet (`partner-preview.html`, one row per
  family, the speed-scaled partners); the 11-degree reduction handed to DeepSeek2.
- **Next:** migrate the plates per family, starting with the row family; the operator names the
  scrollwork and select exceptions; `/fhandoff` after the next block.
- **Parked:** Sprint 1; the W01–W04 board order.

## Current (2026-11-21) — the tuning desk, the outlines, the path rails

- **Landed:** desk saves (save / new curve with its own uid / collision refusal / the save
  state); paired sliders; the fold guard solved directly, so the width never jumps; the first
  paint and the live redraw use one maths and one frame; stored outlines at six decimals
  (register 44); unsaved width 1.5 %; every stored outline draws the plate's band and the page
  matches (register 45). The plates and the 56 figures were re-rendered.
- **Next:** `/fhandoff` to write the block; then the ten-star order on `/plates`, once the
  operator names the ten. The path band action is landed.
- **Parked:** Sprint 1 (the grid bill); the W01–W04 board order.

## Current (2026-11-20, late) — the plates and the lab

- **Landed:** the four character values reach the plate (three faults, one row law in
  `scripts/lib/plate-row.mjs`, register row 39); `/tune/<uid>` draws again and starts from
  the saved row (row 40); `/tune/` is a live lab in the browser gate; the plate ground is
  transparent, and masters (3000 px) and web copies (1600 px) are both grey+alpha and both
  gitignored; `state/RESPONSIBILITIES-int.md` says overlap is allowed.
- **Next — the path-curve band fill.** The rail must be a band, not a blob, on a curve with
  corners and self-crossings (`c-0273`). Same action as the last handoff; it did not land.
- **Parked:** none.

## Current (2026-11-20, night) — the hybrid desk and the doubles

- **Landed:** the hybrid desk (343 candidates, Save / move to notes / reject, stars, names,
  drafts, duplicate refusal); the wonk page (28 wonks as text, pieces cut at `y = x`, doubles
  mirrored back, brown dots where the ends meet the cut); 125 saved rows promoted to records
  (c-0273 … c-0397, 397 curves, figures and thumbnails); the 45° preset recorded on every
  double with `exact: false`.
- **Next 1 — the clean rotated formula.** All doubles are displayed at 45°; write the turn
  into the parametric form instead of applying a matrix, e.g. delaying the cosine by half a
  period (`x = C(t)`, `y = S(t − 1/2)`), and prove the result is the same figure rotated.
- **Next 2 — the rotation control.** A preset per family (0 / 45 / 90) that turns the drawing
  and records the matrix; 45 stays `exact: false` and says so on the figure.
- **Next 3 — naming the promoted 125.** They are records with path-safe names; the naming
  desk can give them real names, the way the 212 were named.
- **Next 4 — promotion after every save.** `promote_saved.py` is run by hand; the sync or a
  script should pick up new saved rows so a keep does not wait for a session.
- **Parked:** the `data/` JSON dictionary and the sandbox export (sidechat), the print export.

## Current (2026-11-19, late)

- **Landed:** the naming desk (90 chosen, 90 named, 172 set aside), the frames
  (`illus-` A and B, 180 plates), the analysis table (`CurveMetric`, 262 rows),
  the message bus, recovery parity and job ownership, the stack page, and the
  essay on the logic of beauty.
- **The focus now: new families along the prime-mover line.** Circle-driven
  parametrics from p-triple tables (`state/PRIME-MOVER-int.md`), whole-control
  Béziers with loops, and the two-tone/fill design pass. The seven curated
  finds (six `bezier-loop-*`, one mobile) are in the collection and starred.
- **In flight (DeepSeek2):** variants **C** (corner rule) and **D** (C plus a
  tangent seam and a 50%/9% proportion), with a paragraph per A/B/C/D block.
- **Paused on a decision:** the print export (`scripts/book_export.mjs`, 3000 px,
  300 dpi, manifest) waits on whether the "scriptures" are a caption on the
  plate or text pages beside it.
- **Next after that:** the design report's top rows (`state/DESIGN-TODO-int.md`),
  then the exploration map (`state/EXPLORATION-int.md`) — the mobile, the
  Gaussian transforms, tails, and the 77 empty cells.
- Sprint 1 (the grid bill) stays parked behind these.

## Sprint queue — the found curves to plates (2026-11-18)

`state/SPRINT-int.md` holds the six-sprint plan; its **Sprint 1 (the grid bill)**
is the next action and is what `next-fhandoff-int.md` names. Earlier rows above
stay landed; this queue runs in parallel with the book and the app.

## Short-term milestone — the book, Christmas 2026

The operator's aim (2026-11-17): export PNG plates now for a book, with SVGs
and cubic Béziers later. Mostly symmetric curves, with character offsets, and
integer stations where a branch can attach.

| #   | action                                         | `Proves:`                                                                                                                                                                            | needs                 |
| --- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| B1  | **plate pipeline**                             | six plates, white ground, no text, 300 dpi, tight to the curve; a plain gallery; seven tests                                                                                         | **landed 2026-11-17** |
| B2  | **landed 2026-11-17** — choose the plate set   | 27 saved curves in the gallery, each with its character rails; the operator can pick                                                                                                 | B1                    |
| B3  | balance stations                               | for one curve, a page lists the lattice stations at a grid whose tangent is vertical, horizontal or a 3-4-5 direction, and any pair balanced about y = k; all exact; a test pins one | B1                    |
| B4  | LibreOffice contact sheet                      | the plates inserted at trim size, one per page, and a PDF proof; no upscaling                                                                                                        | B2                    |
| B5  | **landed 2026-11-17** — character offsets      | 25 of the 27 plates carry character rails (width %, plus/minus, bow/s/taper); the gallery prints them; two are spine-only because the base offset folds                              | B1                    |
| B6  | **square and frame lab**                       | a live page: curve a, curve b, counts across and down, an a/b pattern, leg angle, print size, fill; the joins and leaf tips measured; a 1 pt stroke floor at 1–4 in; 18 JS tests     | **landed 2026-11-17** |
| B7  | **landed 2026-11-17** — real curves in the lab | the selectors list the saved curves and none of the sandbox cubics; the lab draws `plate_math.js` groups with their character rails; the readout prints the paths and the note       | B6                    |
| B8  | **landed 2026-11-17** — the chain form         | two curves end to end (a shallow leg, a steep leg), not flipped, with the join angle printed                                                                                         | B6                    |

**The live action is B8, the chain form.** The book is at B2/B4; the JS port's
first slice is landed.

**B3 — balance, not symmetry.** A _balance station_ is a lattice point at a
chosen grid whose tangent has a declared clean direction: vertical, horizontal,
or a Pythagorean slope such as 3/4. The branch then leaves at a clean angle. A
_balanced pair_ is two such stations related by a declared horizontal axis
y = k — equal offsets above and below, or mirrored tangent angles — without the
curve itself being symmetric. For a PH or integer curve the derivative is a
polynomial, so a direction (a, b) is the rational root of `a·y' − b·x' = 0`, and
the rational-root theorem plus the station's grid condition enumerates the
candidates exactly; `scripts/ph_quintic_hits.py` already has the gcd method.
The one clean case proved so far is the symmetric PH candidate: a horizontal
tangent at t = 1/2, on grid 15 at (0, 5) after the station shift. Do not call
this symmetry; call it balance.

| #   | session                                                          | the one action                                                                                                        | `Proves:`                                                                                                                                                                                                                                                                                        | needs                                                     |
| --- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| S1  | **landed 2026-11-17** — cone terminal, proof half                | Draw the two-arc cone terminal, default and **symmetric**, and wire it into the terminal report                       | A page shows the two arcs, `R = 2 × half`, both arc centres and the `√3 × half` tip at three offsets, and shows the symmetric mode snapping a leaned pair onto the centreline with its `shift` and `axis_twist` printed; a test regenerates the page; `tests/test_cone_terminal.py` still passes | engine, symmetric mode and eleven tests landed 2026-11-17 |
| S2  | **landed 2026-11-17** — offset catalogue: the integer cubic rail | Add the exact PH offset rail for `integer-105`, drawn beside the Levien fit on the same curve                         | A card shows both rails; the exact one is labelled exact; the fit reports its measured deviation; a test pins the exact rail                                                                                                                                                                     | none                                                      |
| S3  | `Section` wiring (engine)                                        | Terminals and clearance read `Section` instead of re-deriving width from the rails                                    | The plant-form proof prints the same numbers before and after; a test fails if a terminal computes its own width again                                                                                                                                                                           | S1                                                        |
| S4  | **landed 2026-11-17** — curve completeness audit                 | One script checks every stored curve has a picture, grid, crossings, notes and a page link, and fills what is missing | `scripts/curve_audit.py` prints **179 rows and 0 gaps**; `tests/test_curve_audit.py` keeps it so                                                                                                                                                                                                 | S2                                                        |
| S5  | Bézier fitting                                                   | Fit three stored curves with cubic spans and print span count and deviation as a share of the curve's size            | `scripts/bezier_fit.py` and `tests/test_bezier_fit.py`, deviation under the tolerance the script states                                                                                                                                                                                          | S1–S4                                                     |

## Why this order

- **S1** finishes the terminal layer the review left alone, and the engine half
  is already proven, so the session is page work and one report line.
- **S2** is the oldest open item in `goals.md` (the integer curves have no rails)
  and it produces a measured comparison, not a drawing.
- **S3** removes the "three notions of the same station" the 2026-10-26 review
  named; it is engine consolidation, done after the terminal that uses it.
- **S4** makes the 179 stored curves trustworthy as a set, which is what "the
  curves are complete" has to mean.
- **S5** is the Bézier step, only when the four above are true.

## Future exploration — the map, not the queue

`state/EXPLORATION-int.md` holds the operator's ideas for what the set has not
tried: the pendulum mobile, Gaussian/Pythagorean transforms on the polynomial
rows, tweaks stored as rows, character rails on every curve including the set-aside
ones, tails, the review of what was never followed up, and the empty cells of
(crossings x inflections) from `state/SIMILARITY-int.md`. Nothing there starts
without the operator saying so.

## Parked — not in this plan

| thing                                        | why it is parked                                                                                                              | where it is recorded                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| One figure pipeline (review item 2)          | Blocked on the operator's accept/reject of the factored views. Collapsing it now deletes evidence for an undecided judgement. | `TODO.md` "From the 2026-11-16 review"                  |
| Bézier step                                  | The operator parked it until the curves and engine are complete.                                                              | `next-fhandoff-int.md` history; this plan's S5          |
| Primal studies (fire, water, earth, air)     | After the ornament grammar, per `app/src/content/docs/docs/primal.md`.                                                        | `goals.md`                                              |
| W03 fleur grammar, W04 twenty parameter sets | Board order, not this queue.                                                                                                  | `state/BACKLOG-int.md`, `workbench/ornament-board.html` |
| Modulated width (former Stage IV)            | Its own proof, after the ornament grammar.                                                                                    | `goals.md`                                              |
| Other polygons (pentagon, pentagram)         | Operator, 2026-11-17: squares and rectangles first; the same corner rule holds (54°, 18°) when they come back.                | this table; `founder/LOG.md`                            |

## Astro app — the operator's new stack

| #   | action                                        | `Proves:`                                                                                                                             | needs                 |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| A1  | **lab + save in Astro**                       | the page at :4321 renders the 88 curves; a star and **save to workbench** write `workbench/starred.json`; 4 save tests in the gate    | **landed 2026-11-17** |
| A2  | **landed 2026-11-17** — port the book gallery | an Astro page lists the star file and the simple designs; the generated `book/index.html` is retired                                  | A1                    |
| A3  | port pages on touch (the next action)         | each moved page is deleted from the generators in the same commit; the shared maths stays one file                                    | A2                    |
| A4  | the Python bridge                             | one Node entry point calls the exact engine (or the spline connector) with a whitelisted operation, and a test round-trips one result | A1                    |

**Note:** the book (B1–B5) and the older JS port feed Astro; A2 is the next
wiring step after B3/B4 if the operator keeps the book first.

## How a session ends

1. Its `Proves:` line is true, or the session stops and says why.
2. The action's own paths are committed; the suite is green (`scripts/test.py`,
   and `--browser` when a page control moved).
3. `state/HANDOFF-int.md` gets one block: what landed, what is next, what was
   tried and rejected.
4. `next-fhandoff-int.md` names the next row of this table, or `/fstart` parks it
   if the operator changes direction.

## Current (2026-11-27) — the quintic programme: contract, chain, closed, fullness

The operator's direction: classic designs (Roman, Greek, French) for all the curves, and a split
with DeepSeek2 — they own the Inkscape code, this side owns the repo code, both work to one data
structure. Everything below is landed and pushed.

| #   | action                                                                         | `Proves:`                                                                              | state                                                                                                         |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | **200 six-point guide curves**, ten mathematical families and ten of the canon | 100 + 100 curves, six integer points each; `Fig. QG1`–`QG4`                            | **landed**                                                                                                    |
| 2   | **The shared contract** `curve-lab.quintic/1`                                  | `format/quintic.schema.json`; `tests/js/quintic-data.test.ts` 8 pass                   | **landed**                                                                                                    |
| 3   | **Spans chained and measured**                                                 | `Fig. QC1`; cyma reversa → recta is G3, the other joins G1 with their Δκ printed       | **landed**                                                                                                    |
| 4   | **A closed shape**                                                             | `Fig. QX1`; four-span ring, G3 at every join, winding ccw, radial error 0.325          | **landed**                                                                                                    |
| 5   | **The fullness fixture**                                                       | `Fig. QF1`; five α values × five guides; `tests/js/quintic-fullness.test.ts` 5 pass    | **landed**                                                                                                    |
| 6   | **Source one real moulding profile**                                           | the ornament fit error measured against a published profile, not against my own target | next for the curve work; the photo reduction is the live job                                                  |
| 7   | **Close the two ports** (`root_search`, `coupler_curves`)                      | `state/PORT-int.md` row per port, "retired" or its consumer named                      | **parked 2026-11-27** — the operator's direction is photos and the canon; this is not blocked, just outranked |

**The arithmetic that decides the chain work:** an open chain of n spans has `2n` unknowns (two
handle lengths each) and `2(n−1)` G3 constraints, so **two degrees of freedom survive** — the end
handles. A **closed** chain has `2n` constraints, so **none** survive: a closed G3 chain is fully
determined, and shape control there needs G2 or declared datums.

## Queued (2026-11-27) — photo reduction, a new project behind the curves

The operator: "photos take up too much room… reducing them by half or more… set up a file system to
mirror the photos app folders". Spec: **`state/SPEC-photo-reduction-int.md`**. Scaffold created at
`~/Pictures/photo-reduced/` (README, empty `manifest.jsonl`, `_staging/`).

The first session takes step 1 and 2 only: grant Automation for Photos, then inventory albums and the
true library size. Nothing is exported until the library size is known, because the spec's space
argument depends on it. The pilot (step 3) is about twenty assets from one album, checked by the
operator in Finder, before any full run.

### Photo reduction — measured 2026-11-27, running on a pilot only

The pipeline exists (`scripts/photo-reduce.ts`) and works: AppleScript is the door (272 albums,
99,162 items), the manifest is `~/Pictures/photo-reduced/manifest.jsonl`, and 29 assets came out at
**23.3 %** of their bytes. 98 rows so far; 68 files were under 400 KB and copied as they were.

Two facts set the next session's plan, and neither is a guess:

- **Throughput is album-dependent.** About **1 s an asset** when the originals are local (chunked
  export); **20–35 s** when they are cloud-backed. The library is a mix, so 99,162 assets are 28
  hours at best and weeks at worst. Identify the cloud albums before starting a long run.
- **The 3000 px cap, not the quality, produces the quarter.** Quality 90 still gave 11–18 %; raise
  `--max-long-side` to 4032 if a larger copy is wanted, and measure it.

Next: pick an album the operator wants, run it, and let them compare one reduced file with the same
photo in Photos before the full run. The 5 GiB floor is theirs and is the only space rule.

### Photos — measured 2026-11-27 (running, not parked)

The pipeline is live: `plan.jsonl` from the database, `--from-dir` for the Google zips, one manifest,
one hash index, one alias table. Numbers at this block: **43,788 manifest rows, 33.1 GB in → 15.1 GB
out (54 %), 4,410 duplicates, 56 GiB free**.

Next, in order: let the batch finish (it resumes the Mac plan itself), review `duplicates.csv` and
`naming-plan.csv`, then decide whether to apply the names. Nothing in the photo tree is in git.

### Photos — the archive is a product, the names are not — 2026-11-29

Landed: the database route, the reducer, the public tier, the site, the tag desk, Finder tags, the
showcase, and the tooling (Biome, sharp, zod, fast-check, Dockerfile). At this block: 137,530 kept
rows, 0 missing files, manifest 160,328 valid, register 38 pass, `--fast` green in 5.7 s.

Next, one action: **apply the naming plan** (`naming-plan.csv`, 39,378 proposals). Rename the kept
files, rewrite the manifest, aliases and sidecars, rebuild the site. The 2026-11-27 verdict was never
written, so this row carries it forward rather than a new one.

**Landed 2026-11-29** — `scripts/photo-rename.ts` moved 39,378 archive files (15.18 GB in place) and
39,351 public copies, re-keyed 6,025 thumbnails, and repointed the manifest (42,017 rows), aliases
(41,828), hashes (25,150), the tag index (210) and `duplicates.csv` (218) from one map. The plan names
only the 39,378 files it knew before the batch grew the archive to 137,526; regenerating it for the
whole archive is a new proposal for the operator. Tests: `tests/js/photo-rename.test.ts` (10 pass).

### The picks and the quintic path — 2026-11-30

Landed: the `**` mark on `Note.chosen` (65 plates, 58 curves), the variant uid rule
(`c-0022a`), the exact census on `/picks/`, the spec from the station form to an
Inkscape chain, and the two word rules.

**Landed 2026-11-30** — `scripts/catalogue_quintic.py`: the exact station form, the
four chains on one cut list, `workbench/quintic-from-catalogue.json` (40 curves,
305 quintic spans) passing `check_quintic_contract.py --strict`, the companion
report with the cubic, septic and nonic chains, the figure, the `/picks/` table and
`tests/test_catalogue_quintic.py` (9 tests).

Next, one action: **decide the exponent curves.** The 18 `x = C(t)^p, y = S(t)^q`
picks have no station form. A rational span carries `weights`, and the contract pins
`weights: null`, so the choice is either to open weights in `curve-lab.quintic/1`
(a schema change on both sides) or to record a measured polynomial chain with a
`fitError` and no exactness claim. That is the operator's decision, not this plan's;
until it is made the 18 are named in the report and the action stops there.
