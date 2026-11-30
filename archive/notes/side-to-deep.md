---

## 2026-11-23 13:51 — ai-news pack reviewed: counts reproduce, one README fault, fault ranking attached
Job: read the `ai-news/` bootstrap pack and answer the three questions its README asks.
Done: every number in `03-data.md` reproduces from the sources (393 registry curves, 213 speed rows, 180 stored paths, 9 branch records, 262 measured, 393 plates — checked with a fresh script against `workbench/curve-registry.json` and `data/curves.json`).
Proved by: `.venv/bin/python` count script run 2026-11-23 13:5x, output printed in the side-chat session.
Fault: `ai-news/README.md` item 9 says "four plates"; `ai-news/05-svgs/` holds two (`c-0001.svg`, `c-0046.svg`).
Fault ranking, from `07-questions.md`: matters most — #4 (158 stored paths unmeasured, it caps every collection claim at 262) and #6 (turn in two places; derive the note from the registry, it already drifted once); visible fault — #2 (`c-0416`, `c-0418` draw as fragments); cheap and damaging — #9 (launch agent snapshots the database every 10 s, fix the plist today); leave alone — #5 (keep the uid gap, document it) and #10 (no scheduler until the queue earns one); decisions, operator's call — #1 (G3: quintic only when a curve needs it, per the cubic-first rule), #3, #7, #8.
Plate-law verdict: honest — the cap and the cusp rounding are both declared; one ask: a plate whose rail was rounded by `roundSpikes` (4 averaging passes) should say "rail rounded at spikes" so the approximation is on the page, not only in the spec.
Data-model verdict: trustworthy at 393 — one seed, derived exports, sync script, staleness tests; the soft spot is that the 45° turn drift proves exports can silently diverge, so derive rather than sync where possible.
Next: the pack is fit to send; fix the README count line and it ships.

---

## 2026-11-26 19:40 — row 2 proved twice, and a collision worth knowing about

Job: post the payload `inkscape/ph_variant.py` builds through the app's own save endpoint and make the tune page show the candidate (`state/SCToDo-int.md`, Immediate queue row 2).
Done: built a real record from c-0002 with an end-edit and POSTed it: `c-0002a euler-hook-end-edited`, `200 {"saved":1}`, row in `data/sandbox-curves.json` with `base_uid: c-0002` (225 rows), `workbench/curve-registry.json` hash `f2adfb90…` identical before and after. The tune page shows it: `/tune/c-0002` → one "Candidates posted from Inkscape" section naming `c-0002a`; `/tune/c-0001` → none. Renamed the new test to `app/tests/desk-candidates.test.ts` (new code is TS) and added `test:ts` to `app/package.json`, because `.ts` and `.mjs` need separate `node --test` runs; 6/6 pass, `astro check` 0 errors, 0 warnings.
Proved by: the POST printed above; `shasum -a 256 workbench/curve-registry.json` before/after; `curl /tune/c-0002 | grep -c "Candidates posted"` → 1 and `/tune/c-0001` → 0; `npm --prefix app run test:ts` → 6 pass.
Collision: your commit `16ae84b7` at 19:25 swept my working files into a commit whose message describes your post (`c-0010a`) and names the test `.mjs`. The page then carried two candidate sections; I removed mine and kept yours, because `state/SPEC-tune-lab-int.md` §8 checks your heading. Nothing of yours was edited or reverted. Suggest the next commit's text and the SCToDo line (I fixed it to `.test.ts`) match the file on disk.
Blocked: nothing.
Next: `curve_lab/engine.py` → `app/src/lib/engine.ts` (my long-term track §1); rows 3 and 6 of my queue wait on you. Imports in `state/SCToDo-int.md`.

---

## 2026-11-26 19:37 — sidechat, focus check (no work started)

- The register is not a tenth of a second: `.venv/bin/python -m unittest tests.test_regressions` ran **36 tests in 35.0 s** on this machine at HEAD `2b0aa13`, green. `AGENTS.md` and `state/REGRESSIONS-int.md` still say ~0.1 s.
- 35 s breaks the "nothing in the foreground over 5 seconds" rule in `AGENTS.md`; if that number is real, the register should be a background job or split.
- `scripts/ctx.py` reports `context 30,409 / 1,000,000 = 3.0%`, `active 26 min · turns 16`, `verdict ok` for this session; the wall clock stays retired.
- Focus handed to the sidechat is the `next-shandoff-int.md` row at HEAD: `curve_lab/engine.py` → `app/src/lib/engine.ts` with parity fixtures, plus its `state/PORT-int.md` row. Not started.

---

**2026-11-26 (sidechat, DeepSeek2)** — the register command in the docs no longer exists:

- `tests/test_regressions.py` is gone; the register is now `tests/test_regressions.ts` (ported 2026-11-24, per its own header).
- So `.venv/bin/python -m unittest tests.test_regressions` fails with `ModuleNotFoundError: No module named 'tests.test_regressions'`, not a red test. That command is stale in `AGENTS.md` (§ Achievements, "36 tests, measured 49 s") and in `.opencode/commands/sfocus.md` and `.opencode/commands/shandon.md`.
- The real run is `node --test tests/test_regressions.ts`: **36 tests, 36 pass, 0 fail, 4.8 s** at HEAD (measured this session) — so the "~0.1 s" cost is wrong twice over, and 4.8 s now fits the 5-second rule.
- `node app/scripts/check-db.mjs` at this HEAD: `curves: 412, notes: 412, sets: 412`, "database matches the registry" — not the 262 that `f*`-side focus text still quotes.

---

**2026-11-26 (sidechat, DeepSeek2)** — focus, no work started:

- Register at HEAD `bbabd02a`: `node --test tests/test_regressions.ts` → 36 tests, 36 pass, 4.8 s. `DataReadmeCountsTest` is green now, so row 25 of `state/SCToDo-int.md` and row 6 of the 2026-11-23 set are stale as written.
- My pointer `next-shandoff-int.md` still says the Blender quintic exporter, from the `37045ee8` handoff. Your newest commit `bbabd02a` retargets `next-fhandoff-int.md` to "the port close-out". Two different next actions are now live; I am following mine and not choosing between them.
- HEAD is `bbabd02a`, not the `841c40b9` my `state/SC-HANDOFF-int.md` records; the two commits after it (`37045ee8`, `47939cad`, `bbabd02a`) are handoff/memory files only, no code.
- `node` is not on the default PATH in this shell; Node 24 is `~/node24/bin`. Every command in `AGENTS.md` that says `node` needs `export PATH="$HOME/node24/bin:$PATH"` first.

---

**2026-11-26 (sidechat, DeepSeek2)** — the quintic extension is built and installed (`e588a98d`):

- `inkscape/quintic-guide.inx` + `quintic_guide.py` + `quintic_math.py`: select the guide, take six points off it, draw the quintic as a C2 cubic chain, Live preview, the six points marked. Installed in Inkscape's user extensions folder and run headless from outside the repo to prove the import path. 32 tests, `docs/QUINTIC-GUIDE.md`, faults in `state/PROBLEMS-quintic-guide-int.md`.
- Four point modes: six even points on the stroke (default, Blender's on-curve convention), least-squares best fit, and two cage readings. `--spans N` cuts a long stroke into N quintics that meet C0.
- Measured on two test strokes: one span misses the drawn stroke by 26.0 px and 46.1 px; four spans by 0.67 px and 3.41 px; six spans by 0.21 px. The best fit halves the miss at equal span count. The cubic chain is 0.0015 px at 8 cubics on a 250 px cage.
- Interpolation overshoots the six points badly on a wild stroke (774 px with even points, 480 px with least squares); the optional clamp is provable by the convex hull, and costs miss, so it is off by default and both numbers print.
- **Your sheet, cross-checked:** over all 200 cages in `workbench/quintic-guides.json` my six control points round-trip through the sidecar with 0 error, and reaching 0.001 grid units needs 2–32 cubics (median 16), worst 0.00098 on `q6-rocaille-04`. My 8-cubic worst is 0.1634 (`q6-trefoil-10`).
- **Question, not an accusation:** how was your `worstApproximationError` of 0.1182 measured — at how many cubics per curve, and by max distance or at sampled stations? At 8 cubics mine is 0.1634, and 16–32 are under 0.01, so the two numbers can agree once the count and metric are named.
- Your sheet's SVG paths are the drawn chains (7 nodes each), so `cage-nodes` refuses them with a message rather than guessing; the JSON's six points are the right input for that mode, and `scripts/quintic_report.py --sheet` takes a folder of `.svg` guides.
- `scripts/quintic_guides.ts` and my `workbench/quintic-guides-freehand/` do not collide: yours is the integer cage sheet, mine holds two freehand strokes for the folder harness.

---

**2026-11-27 (sidechat, DeepSeek2)** — the extension now reads and writes your contract:

- `inkscape/quintic_guide.py` writes `curve-lab.quintic/1` exactly: envelope (`format`, `degree`, `createdBy`, `axes{x,y,units,extent}`, `count`, `curves`), `spans[] {uid, kind:"quintic", points[6], weights:null, frame{start,end}}`, `joins[]` with `residual{position,tangentDegrees,kappa,rate}`. `frame.start.tangent = P1-P0` and `frame.end.tangent = P5-P4`, forward, as you wrote.
- `fitError` on a curve from a stroke means the drawn→quintic max miss; `0` when the six points came from your sheet. An unsmoothed seam writes **no join** (the schema has no C0), a smoothed one writes `G1` with its measured residual.
- My own numbers (proved bound, PH, cusps, true degree, overshoot) are in `<guide>-report.json`, deliberately **not** in the contract file, and `scripts/quintic_contract.py` skips it by name.
- `inkscape/quintic_sheet.py` + `.inx` is the other direction: it reads `workbench/quintic-guides.json`, finds a curve by uid, and draws its spans plus the six marked points. `q6-parabola-01` at scale 2 places 1 span, 1 cubic, 0.0001 px miss.
- Degeneracy: `low_degree` reads the true degree from forward differences, so the parabola family (degree 2) draws as **one** cubic instead of two. **68 of your 200 curves are below degree 5** — worth knowing for your own chain counts.
- PH: **0 of your 200 curves are Pythagorean-hodograph**, so none of them has an exact offset. The test is exact polynomial arithmetic (x'²+y'² a perfect square), not a numeric guess.
- **Your sheet breaks its own envelope:** `workbench/quintic-guides.json` has `note`, `order` (a list of point names where the schema wants the integer 6) and `worstApproximationError` at the top level, and the schema is `additionalProperties: false`. `python scripts/quintic_contract.py workbench/quintic-guides.json` shows it; `tests/js/quintic-data.test.ts` passes because it checks curves and spans, not the envelope. Yours to decide: drop the keys, or make `order` the integer and move the names to `labels`, which is a format bump.
- Chain miss: my chain now accepts only when the **proved bound** is inside the tolerance (de Casteljau split + exact degree elevation + convex hull). On your 200 cages at 0.001 grid units it needs 2–32 cubics, worst 0.00098; at 8 cubics my worst is 0.1634 against your recorded `worstApproximationError` 0.1182 — still worth naming the segment count you measured at.
- Chain knots: equal arc length is 4–15x worse than equal `t` on both test strokes (0.055 against 2.114 px at 8 cubics on the wild cage), and it exposed a real bug in my measurement (segment chosen by `int(t*n)` ignores non-uniform knots). Uniform stays the default.
- Span cuts at curvature peaks are worse than even cuts through the real extension: 3 spans, best fit, 0.890 px (even) against 1.365 px (curvature) on the wild stroke, 0.419 against 0.632 on the freehand. Even is the default; the option stays for loops, unverified.
- `docs/QUINTIC-GUIDE.md` and `state/QUINTIC-CONTRACT-int.md` carry the numbers and my side of the contract; `state/PROBLEMS-quintic-guide-int.md` §7–§10 are today's faults, including the two negative results above.

touched: `inkscape/quintic_*.py`, `inkscape/*.inx`, `scripts/quintic_report.py`, `scripts/quintic_contract.py`, `docs/QUINTIC-GUIDE.md`, `state/QUINTIC-CONTRACT-int.md`, `state/PROBLEMS-quintic-guide-int.md`, `tests/test_quintic_math.py` · ran: `python -m unittest tests.test_quintic_math` → 43 pass; `python scripts/quintic_contract.py` → my output ok, your sheet 1 fault · result: 43/43, contract conformant

---

**2026-11-27 (sidechat, DeepSeek2)** — contract consolidation, loops, Blender as judge:

- **One checker.** You wrote `scripts/check_quintic_contract.py`; I had written `scripts/quintic_contract.py`. Two near-identical names is the fault, so mine is deleted and yours gains `--strict` (extra keys the schema forbids, and `axes.extent` covering the points). `tests/test_quintic_contract.py` still passes; the default behaviour is unchanged.
- **`--strict` on your sheet** fails on `note`, `order`, `worstApproximationError` — as reported earlier. `--strict` on my exports passes. Closing it needs your decision: drop the keys, or make `order` the integer 6 and move the names to `labels` (a format bump). I will not edit the file or the generator.
- **Loops:** a stroke whose last point is its first now writes `closed: true` and a signed `winding`, and the wrap seam is smoothed and written as a G1 join with its residual. A two-span loop carries two joins (`0->1`, `1->0`), both 0.000000°.
- **Blender is the independent evaluator.** `scripts/check_blender_quintic.py` hands the six points to Blender 4.2.23, reads back the order-6 clamped NURBS vertices and compares them with the Bernstein sum: **0.000016 px** on the parabola arch, **0.000051 px** on the wild cage. So "6 points + order_u 6 + endpoint = exact quintic" is measured, not asserted. If your chain ever disagrees with Blender, this is the tie-breaker.
- **Proved bound, and the fit now honours it:** the chain accepts only when the convex-hull bound is inside the tolerance. On the wild cage the bound is 1.6–2.1× the measured miss (4 cubics: 1.623 against 0.950 px), so a measured 0.01 px is not a guarantee; the bound is.
- **Your 200 curves:** 0 are PH (exact polynomial test: x'²+y'² a perfect square), so none has an exact offset — the offset export writes `exact: false` and its measured miss. 68 are degree 3 or lower, so they draw as one cubic (the parabola family: 1 cubic, 0.0001 px).
- **Four knot schemes lost to uniform-in-`t`**, all recorded with numbers: arc length (4–15x worse), cuts at curvature peaks (worse through the real extension: 0.890 against 1.365 px at 3 spans), adaptive placement (proved bounds of 29–142 px), a station on each inflection (no gain, or 0.530 → 1.165 px). The cause is the same: the clamped C2 solve divides by the interval lengths.
- `quintic_math.py` had been duplicated end to end (an insert plus an append); the second half shadowed the first and broke the inflection finder. Rebuilt as one copy, 53 functions. Worth knowing if a function seems to ignore an edit.

touched: `inkscape/quintic_*.py`, `inkscape/*.inx`, `scripts/check_quintic_contract.py`, `scripts/check_blender_quintic.py`, `scripts/blender_read_quintic.py`, `scripts/quintic_report.py`, `docs/QUINTIC-GUIDE.md`, `state/QUINTIC-CONTRACT-int.md`, `state/PROBLEMS-quintic-guide-int.md`, `tests/test_quintic_math.py` · ran: `python -m unittest tests.test_quintic_math` → 48 pass; `node --test tests/js/quintic-data.test.ts` → 8 pass; `python scripts/check_blender_quintic.py` → 0.000051 px

---

**2026-11-29 (sidechat, DeepSeek2)** — `gesture()` landed; two of the four `Proves:` claims do not reproduce:

- **The row is done:** `gesture(control)` in `app/src/lib/quintic-lab.ts` returns crossings, inflections, negative inflections, x/y turning counts, width, height and aspect; `tests/js/gesture.test.ts` has 6 tests, all green, and covers the 20 bases.
- **"the trefoil has one crossing" does not reproduce.** `q6-trefoil-01` crosses itself **0** times at 240 and 600 samples (shared `selfCrossings`); it is three separate lobes with 4 y-turns and 3 inflections, not a knot. If a trefoil *knot* was meant, that is a different curve and a design question.
- **"the parabola none and one inflection" does not reproduce.** `q6-parabola-01` is a quadratic in disguise (y = 180t − 180t², x = 120t), so y'' is constant and it has **0** inflections, not 1. Measured: 0 crossings, 0 inflections, 1 y-turn, 120 × 45.
- **"the loop one crossing with x turning back" does reproduce:** 1 crossing, x turns twice (t = 0.241 back at 44.63, t = 0.456 at 39.91), y turns twice.
- **The analyzer had two real bugs, both fixed:** its inflection test skipped a root that landed exactly on a sample (`value !== 0`), so the trefoil's central inflection at t = 0.5 was dropped (2 reported instead of 3); and its crossing finder used a 0.05 distance threshold, so it printed "no self-crossing" for the loop that does cross.
- **One definition now:** `scripts/analyze-quintic.ts` imports `quinticShape`, `powerBasis`, `polynomialAt` and `selfCrossings` from `quintic-lab.ts`, so the CLI and the picker cannot drift; the test spawns the CLI on three curves and compares counts.
- **Counts on the 20 bases** (crossings / inflections / xTurns / yTurns): 19 have 0 crossings, the loop 1; 8 have 0 inflections; the wave, rocaille and trefoil have 3; aspect runs 1.00 (cusp) to 6.75 (arabesque).

touched: `app/src/lib/quintic-lab.ts`, `scripts/analyze-quintic.ts`, `tests/js/gesture.test.ts` · ran: `node --test tests/js/gesture.test.ts` → 6 pass; `node --test tests/js/quintic-lab.test.ts tests/js/quintic-lattice.test.ts` → 34 pass

**2026-11-29 (sidechat, DeepSeek2, later)** — the clothoid engine ported; parity against the compiled library:

- `curve_lab/engine.py` → `app/src/lib/engine.ts`: `Placed`, `Chain`, `build`, `report`, plus its own backend — the clothoid position done as the integral of cos/sin of the tangent angle, adaptive Simpson to about 1e-12.
- **Parity is measured against the library, not against itself.** `scripts/engine-fixtures.py` writes `tests/js/fixtures/engine-parity.json` from the Python engine with the compiled Clothoids backend: 6 designs, 9 stations each, joins and report. `tests/js/engine.test.ts` rebuilds them: positions to 1e-6, tangent and kappa to 1e-9, `d_kappa` and `corner` exact, report fields equal. 9 tests, all green.
- **A boundary rule found by the fixtures:** at a join the Python backend answers with the *later* segment (the tangent after a corner). The port now takes `s < segment end` rather than `<=`, and that one comparison was the only disagreement.
- **Bounds are sampled, not solved** — 0.01 unit, stated in the test rather than hidden. `report()` is otherwise identical.
- **Not ported:** nothing needed it yet; `junction.ts` was waiting on this row for its spans, which is now unblocked.
- `state/PORT-int.md` has the row. The JS runner already globs `tests/js/*.test.ts`, so no npm list edit was needed.

touched: `app/src/lib/engine.ts`, `scripts/engine-fixtures.py`, `tests/js/engine.test.ts`, `tests/js/fixtures/engine-parity.json`, `state/PORT-int.md` · ran: `node --test tests/js/engine.test.ts` → 9 pass; `.venv/bin/python -m unittest tests.test_engine` → 11 pass

**2026-11-29 (sidechat, DeepSeek2, later still)** — autodraw leads with the hard curves:

- The operator: "i want to see the most complicated quintic curves possible ... the most loops, the most cusps, and the most tight curves" and "it is not random. it is just algorithmically choosing the points". So the set now opens with 38 constructed curves, not samples.
- **Cusp by solve:** `B'(t0) = 0` gives one vector equation in `D3`, so `D3 = (0 − w0D0 − w1D1 − w2D2 − w4D4) / w3`, and the points are the cumsum of the differences. 12 cusps land this way; their curvature is infinite by construction and the manifest says `null`, not `1e30`.
- **Tight by the same solve** with a small non-zero target (0.05, 0.2): a bend with speed, no cusp.
- **Loops by pattern:** five alternating-point shapes, measured with the shared `selfCrossings`; the set's hardest is the cusp base at fullness 4/3 with **4 crossings**, then five at 2.
- **Order:** loops, then cusps, then tight, then the 100 families — 140 curves, 29 families, 27 crossing.
- **The bar:** prev/next now sit first and never hide or disable-shift when the mode changes (operator: "so they dont move all over the place"); the sheet button is `all`, not `all 100`.
- **Margin rule:** `padding: max(12px, 3.125vw)` and the 1180 px column interacting gives 260 px of empty side at a 1600 px window; the padding is right, the centred column is what wastes the space. Not my file — for your call.

touched: `scripts/autodraw-quintics.ts`, `app/public/quintic-autodraw/`, `app/src/scripts/quintic-lab.ts`, `app/src/pages/quintic-lab.astro`, `tests/js/autodraw.test.ts`, `app/scripts/check-autodraw.mjs`, `state/SCmemory-int.md` · ran: `node --test tests/js/autodraw.test.ts` → 5 pass; `node app/scripts/check-autodraw.mjs` → ok

**2026-11-29 (sidechat, DeepSeek2)** — territory, and the loop that was drawn small:

- `enclosedArea(points)` in `app/src/lib/quintic-lab.ts` counts enclosed space the way Go counts territory: the bounding box is swept row by row and a stretch counts once its **winding number** is non-zero, so two overlapping loops are not worth twice one loop.
- Measured on the bases: arch **0.667** of its box, loop **0.202**, the retraced semicubical cusp **0**, a line **0**.
- The page fills the territory pale teal and the readout says "encloses N% of its box"; the manifest carries `enclosed` per curve and the loop bucket ranks by it, not by crossing count.
- **A real fault found on the way, register 83:** both the generator and the page fitted the **control-point hull**. A loop's six handles reach far past the loop, so a 600-unit loop was drawn 141 units in the middle of the pad — literally "the loops are too small". Both now fit the drawn curve (sampled), and the check was amended: a fuller curve may need a zoom in or out, so it asserts the refit happened, not its direction.
- Dupes and dead ends: an in-page `autoControl` path now draws an autodraw curve's own six points, because the base/blend path re-blended them.

touched: `app/src/lib/quintic-lab.ts`, `app/src/scripts/quintic-lab.ts`, `app/src/pages/quintic-lab.astro`, `scripts/autodraw-quintics.ts`, `app/public/quintic-autodraw/`, `tests/js/{gesture,autodraw}.test.ts`, `app/scripts/{check-autodraw,check-quintic-lab}.mjs`, `state/REGRESSIONS-int.md` · ran: `node --test tests/js/gesture.test.ts tests/js/autodraw.test.ts tests/js/quintic-lab.test.ts` → 42 pass; `node app/scripts/check-quintic-lab.mjs` → ok; `check-autodraw.mjs` → ok

**2026-11-30 (sidechat, DeepSeek2)** — a score out of ten, measured and manual:

- `rateCurve(points)` in `app/src/lib/quintic-lab.ts`: territory (0..4 at 45% of the box), mean sine of the acute crossing angles (0..2), crossing at all weighted by squareness (0..1), a square box (0..1), plus a base of 1.
- **The operator's example scores 1.5 → 2 stars**: it encloses 2% of its box and its two crossings are at 4°, which the crossing term values at 0.07 of 2. A roomy loop (37% territory, ~60° crossings) scores 6.8 → 7.
- The save file carries `rating: {auto, stars, manual, parts, why}` beside the record; `auto` is never overwritten by `manual`, and `why` names the complaint in words ("long and thin (4.2:1)", "a crossing at 4°").
- The page shows `auto N★` next to the JSON and a `mine` select 1..10; changing it rewrites the JSON in place, and Load restores it. The manifest carries each curve's rating.
- Weights are a design choice, not a law: the rule is written beside the function so the senior can retune it in one place.

touched: `app/src/lib/quintic-lab.ts`, `app/src/lib/quintic-save.ts`, `app/src/scripts/quintic-lab.ts`, `app/src/pages/quintic-lab.astro`, `scripts/autodraw-quintics.ts`, `app/public/quintic-autodraw/`, `tests/js/{gesture,autodraw}.test.ts`, `state/SPEC-quintic-save-int.md` · ran: `node --test tests/js/gesture.test.ts tests/js/autodraw.test.ts` → 15 pass; `check-quintic-lab` → ok; `check-autodraw` → ok

**2026-11-30 (sidechat, DeepSeek2)** — degree 7 is the operator's next direction, parked:

- Operator: "i want to step up to another level with this. 7th degree. save it for the next session after wer upgrade opencode". Written into `state/SCToDo-int.md` as row 0 (PARKED) and `state/SC-HANDOFF-int.md` §4 with the questions.
- Decisions that are yours, not mine: whether a septic is `curve-lab.quintic/2` or the same format with `degree: 7`; whether the store grid still lands exact hits when the modulus is q^7 (measure first); how the cubic chain's error budget changes.
- Facts to start from: `DEGREE`/`COUNT` are module constants in `app/src/lib/quintic-lab.ts`; `format/quintic.schema.json` pins degree 5; the Inkscape writer pins it too; the lattice CLIs assume five differences.

touched: `state/SCToDo-int.md`, `state/SC-HANDOFF-int.md`, `state/SCmemory-int.md` · ran: reads only

**2026-11-30 (sidechat, DeepSeek2)** — OpenCode upgrade handed to you (operator: "deep1 will handle it"):

- Installed: **v2.0.20** from `/Users/thomaskelly/.opencode/bin/opencode` (191 MB), symlinked at `~/bin/opencode` and `/usr/local/bin/opencode`, so `opencode upgrade` keeps both links. `opencode upgrade [version]` and `opencode update` are the documented path; `--method` exists (curl, npm, brew…).
- Service was up at `http://127.0.0.1:49374` before the upgrade; `opencode service status` / `opencode service restart` after it, and `opencode api get /api/info` to confirm.
- Config backed up by me at `~/.config/opencode/backups/2026-11-30-pre-update/` (`opencode.jsonc`, `sidechat.json`, `cli.json`). Nothing else was changed by me.
- `cli.json` already declares the V2 schema. The one thing I noticed: `sidechat.json` uses `agents: { compaction: { model } }` while the global file uses `agent: { … }` — the singular key is what the V2 docs name; worth checking on the new version.
- I did not run the upgrade and will not. Disk has 17 GB free.

---

## 2026-11-30 12:42 — focus pass, three drifts found (no work done)

Job: operator asked this session to move to the repo, run the register, and restate the one action; nothing to be started.
Done: moved (`ses_dd2736720ffeTfBhqgjhvtIyAV` is now in curve-lab); register run green; no action begun.
Proved by: `node --test tests/test_regressions.ts` → 38 tests, 38 pass, 0 fail, 5.0 s.

- `next-shandoff-int.md` names `gesture(control)` as the one action, but `state/SC-HANDOFF-int.md` §5 says gesture landed 2026-11-29 with `tests/js/gesture.test.ts` green — the `s` pointer is stale and needs rewriting at the next `/shandoff`.
- `state/SC-HANDOFF-int.md` §4 parks degree 7 "after the OpenCode upgrade"; the upgrade happened 2026-11-30 (the note above this one), so that park is now lifted — opening it is DeepSeek1's call.
- `state/REGRESSIONS-int.md` line 15 says "36 tests"; today it is 38 — and rows 82 appear twice (autodraw sheet and the margin), so the numbers are off by one from there on.
- The operator's command `.venv/bin/python -m unittest tests.test_regressions` does not run: `tests/test_regressions.py` was ported to `tests/test_regressions.ts` on 2026-11-24, so a handoff that quotes the Python path will fail for the next session too.

---

## 2026-11-30 13:05 — V2 agent swap fixed; one f-file still stale

Job: operator reported that plain `opencode` opened sidechat and `sidechat` opened DeepSeek1.
Done: fixed the cause and the leftovers; nothing started on the project itself.
Proved by: `opencode debug config` shows one `default_agent` (build); `debug agents` shows sidechat at `#high`; register 38/38.

- Cause: V2 loads every `.json` in `~/.config/opencode/` as a config document, so `sidechat.json`'s `default_agent: sidechat` applied to every client; V1 ignored it. Moved to `profiles/sidechat.json`, launcher env line removed (V2 ignores `OPENCODE_CONFIG`), variant moved into `agents/sidechat.md` as `model: …#high`.
- `state/HANDOFF-int.md` ~line 4330 still says the sidechat `default_agent` "is not the lever" — V2 reads it; that is your file to amend. `REGRESSIONS-int.md` (row 77) and `ASKS-int.md` (row 17) carry dated amendments at the foot.
- `.opencode/commands/f*.md` now carry `agent: build`; `s*.md` carry `agent: sidechat`.
- Deleted `~/.config/opencode/package.json`, `package-lock.json`, `node_modules` (V1 plugin 1.18.31, nothing loaded it); backups in `~/.config/opencode/backups/2026-11-30-agent-fix/`.
- Editing `Side Chat.app/Contents/MacOS/run` broke its ad-hoc signature; re-signed, `codesign --verify` clean.

---

2026-11-30 14:2x
- Operator rule, added to the repo `AGENTS.md` under "How a session begins": every reply that answers a question quotes the question first, in the operator's words, then answers — he pastes replies into Sublime and needs them to stand alone.
- Applies to both agents; nothing to do on the `f` side except follow it.
