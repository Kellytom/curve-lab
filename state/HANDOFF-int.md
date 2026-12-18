# curve-lab handoff

**Updated:** 2026-11-19
**Use `/fhandon` to resume, `/fhandoff` to refresh this file.** The commands are
project-scoped: open OpenCode in this repository to use them. They are not
global and do not appear in `grid-8` or `ornaments`.

## If you are reading this first

Read `LTMemory-int.md` before this file. Then run, once each:

```sh
.venv/bin/python scripts/serve.py     # idempotent; http://127.0.0.1:8003
.venv/bin/python scripts/recheck.py   # 14/14 proves nothing has slipped
```

## Objective

Turn curve-lab into a usable design tool with exact clothoid geometry, a
200 × 250 mm sheet, +y up, and class I/II cap families. A local MVP and a public
remote MVP now exist.

## Birds-eye view — 2026-11-04

- **Exact integer cubic family:** finished, documented and tested. Pythagorean
  triples give integer controls; the 3-4-5 base and ten triples are mapped.
- **G2:** the mirror chain passes all ten triples; the scale-1 asymmetric pair
  is exact; a G1 fallback is recorded. The editor is a probe, not a solver.
- **Piece/Trace:** cubic spans now travel through the actual model. The pair and
  the C–A–B chain both render and pass clearance, with declared G2 contacts.
- **Pythagorean field:** the workbench plots rays, all fixed-Euclid-`n` and
  fixed-Euclid-`m` families in the bound, the Fässler `N≈1450` cluster, the
  `n=20` 800 band, and the `n=2` 43.6°→4.0° sweep. A 500 box has 22 downward
  fixed-`m` curves and 15 right-opening fixed-`n` curves.
- **Open:** the n=2 chain is rendered (integer C1, rational G2 only); ribbon
  width and a fitted offset are the next model gaps; the full cubic catalogue
  is not built.
- **Levien:** background only. The fitted parallel Bézier remains a fitted
  option; there is no active Levien exact-integer route.
- **Process (2026-11-04):** `state/READING-int.md` is now the reading authority —
  Tier 0 is ~750 lines and no source, Tier 1 is the scope anchor
  (`SPEC.md`, `app/src/content/docs/docs/project.md`, `goals.md`, `app/src/content/docs/docs/philosophy.md`). `/fhandoff`
  requires a `Proves:` finish line, a rejected-path line and a `TODO.md` tick;
  `/fhandon` commits its own work and backgrounds the server start. The next
  block was written under the new contract.

## Current state

- **Local app:** `http://127.0.0.1:8000/` — probe 2026-11-02: responds **404 at
  `/`** (up, but no index at the root path). Start with
  `.venv/bin/python web/server.py`. Auth is unset locally; the deployment
  requires the token.
- **Workbench server:** ONE process, `scripts/serve.py` on **8003** — probe
  2026-11-04: **200** at `/workbench/workbench.html`; `/health` is **404** because
  this is the static workbench server, not the app. Redirects a bare page name
  (`/catenary.html`) to `/workbench/catenary.html`. Starting it twice is safe.
- **Docs book:** `http://127.0.0.1:8020`, `mkdocs serve`, strict clean. Neither
  the book nor the workbench is deployed.
- **Remote:** carried from 2026-10-30, not probed this session (the URL is
  redacted in this file, so there is nothing to curl). `https://<your-service>.run.app` — Cloud Run,
  project `<your-gcp-project>`, region `us-central1`, service
  `clothoid-web`, revision `clothoid-web-00006-zrx` (carried). HTTP **401
  without the token** at 2026-10-30 (probe); a thin app deploy takes
  ~30 s.
- **Access:** HTTP Basic with a shared token; every route except `/health`.
  Token in Secret Manager `clothoid-token`, local copy
  `~/.config/<app>/token` (outside the repo). `/api/render` is limited to
  60/min, burst 20, per client address; excess is 429 with `Retry-After`.
- **Remote limits:** min `0`, max `1`, 1 vCPU, 512 MiB, concurrency `2`,
  60 s timeout. The Cloud Run IAM policy still allows unauthenticated ingress;
  the application token is the gate.
- **Build split (done):** engine base `clothoid-engine:2026-10-26` built in
  6m43s and pushed; the thin app deploy took 30 s (revision
  `clothoid-web-00004-nwx`, commit `eb67f4c`). App deploys now upload ~100
  files and skip the C++ compiler.
- **Budget:** `$1/month` alert (`curve-lab guardrail`) at 50/90/100%; alerts
  do not stop spend. Re-confirmed against billing account
  `<your-billing-account>` at 2026-10-25 23:45 UTC (carried).
- **Parity:** carried — all seven comparisons passed at 2026-10-26 00:02 UTC
  (not re-run in the handoff).
- **Local tests:** **305 pass** (1 skipped), carried from the full run
  2026-11-04; no code under `web/`, `curve_lab/`, `csrc/` or `tests/` differs
  from HEAD, so this handoff did not rerun them.
- **Git/probe (2026-11-04):** HEAD `d269afa`; the only worktree entries are four
  untracked user files (`IMG_2832.JPG`, `IMG_4668.JPG`,
  `reference/fire/IMG_4238.JPG`, `state/monitor.log`). Nothing tracked is dirty.
- **Risks carried:** remote URL is redacted, so remote is carried from
  2026-10-30 at **401 without token**, not probed; parity is its own check; the
  n=2 chain is rendered but has no width yet.
- **Flowers sheet and stem library (2026-11-03):** `workbench/flowers.html` is
  the 8.5 × 11 print sheet — a sextic, b quintic, c cubic and d r5 clothoid in
  gold squircle vases, mm rulers, with 18 mm Euler-interpolated flowers
  (cardioid/trifolium/quadrifolium/astroid) at the tips. `workbench/stem-library.html`
  is the 177-card labelled catalogue (S01–S109 and S118–S157 single stems; halves
  S166–S167 rotated 150°/90° CW; SM1–SM26 multiple stems, internal S110–S117 and
  S158–S177; 4 presets, 25 named, Euler 45/90, 3 spiral-turns, 31 LAC spines,
  4 full gestures + 2 halves, 80 combination cards (70 pairs + 10 doubles), 16 LAC plants + the SM17
  fractional p=1/4–1 series, the SM18 p=1/4–3 combined fan, and the SM19–SM22
  end-spacing studies — equal tip arc, simple fractions, log, Fibonacci-like —
  and the SM23–SM26 integer studies, including the 25- and 5-grid sequences
  that land exactly on n = 3125). The boundary
  p=±0.5 stems are dropped from SM5/SM6, SM7/SM8, SM9, SM11, SM13–SM16; the
  p=±0.5 reference plates stay in the LAC group. Doc: `archive/notes/FLOWERS-int.md`.
- **Plant-form / ornament-form arc (2026-11-03):** `goals.md` is the long arc:
  stalk → two-sided offsets (2 × offset + breathing room) → flower, seagrass or
  cone terminal (two arcs R = 2 × offset meeting at the centreline) → marks at
  the integer-lattice hits (a pyramid on each rail) → branches with smaller
  curves, lower bigger than upper → ornament-forms. No bare tip. The focused
  next action is the integer n=2 triangle chain; the offset catalogue follows.
- **Focused todo (2026-11-03):** `TODO.md` — the expanded heart-forms page is
  already the 15-card set (`41f3d8c`); `hearts.html` now links to it so its five
  clothoid-heart figures are not read as the whole list. The clothoid cut
  already has the full ± table contact Fig. 5 at 38.5° CW (`73b56a6`); a
  regression test now guards it. The measured table gap is **0.00002** at
  40,000 chords; the request's 0.0003 is not reproduced.
- **Integer cubic family (2026-11-03):** `workbench/integer-cubic.html` is the
  dedicated page for the exact Pythagorean construction: for `a²+b²=c²`,
  `P0=(0,0)`, `P1=(a,−b)`, `P2=(2c−a,b)`, `P3=(2c,0)`; chord `2c`, arms `c`,
  tangent `−atan2(b,a)`. The 3-4-5 base is `(0,0) → (3,−4) → (7,4) → (10,0)`;
  ten triples and the 3125 slopes are on the page. `curve_lab/pyth_cubic.py`;
  `app/src/content/docs/docs/integer-cubic.md`; `tests/test_pyth_cubic.py`,
  `tests/test_integer_cubic.py`. This is not the Euler fit.
- **Integer G2 probe (2026-11-03):** `workbench/integer-g2.html` — mirror the
  symmetric cubic across each endpoint tangent, scale by the hypotenuse, and
  the three-piece chain has exact G2 at both interior joins. All ten triples
  pass; `curve_lab/pyth_g2.py`, `tests/test_pyth_g2.py`. Fig. G2 adds a scale-1
  asymmetric pair (tangent `(4,−3)`, curvature `−6/5`) and a G1 fallback with a
  measured curvature jump. This is not a general asymmetric solver.
- **G2 drag probe (2026-11-04):** `workbench/integer-g2-editor.html` starts at
  the exact scale-1 pair and reports live G1/G2/tangent/curvature/integer status
  when a point is dragged. Snapping is not a G2 solver; exact reset restores the
  pair.
- **G2 Piece/Trace (2026-11-04):** `workbench/integer-g2-piece.html` carries
  the scale-1 pair as actual `Trace(spans=...)` objects; SVG and
  `piece_clearance()` run directly on cubic spans, with the G2 join declared as
  a contact. `Piece` report: clearance ok, 0 violations, 1 allowed crossing.
- **G2 chain Piece/Trace (2026-11-04):** the same page now carries the C–A–B
  chain as three cubic-span traces and two declared contacts. Both reports are
  clearance-ok with 0 violations and 0 warnings; pair has 1 allowed crossing,
  chain has 2.
- **Pythagorean field plot (2026-11-04):** `workbench/pythagorean-families.html`
  plots all triples `c≤3500`, scaling rays, all fixed-Euclid-`n`/`m` families in
  the bound, the Fässler `N≈1450` cluster and the highlighted `n=20` 800 band;
  the `n=2` sweep runs from `(20,21,29)` at 43.60° to `(3245,228,3253)` at 4.02°.
  A 500 box has 22 downward fixed-`m` curves and 15 right-opening fixed-`n`
  curves; see `app/src/content/docs/docs/pythagorean-families.md`.
- **n=2 triple-tangent chain (2026-11-04, this session):** the sweep is now a
  rendered curve. `curve_lab/pyth_chain.py` builds 52 integer cubic spans from
  53 arm vectors: `D_k = 2(T_k+T_{k+1})`, `P0..P3 = N_k, N_k+T_k, N_{k+1}-T_{k+1},
  N_{k+1}`. Every control point is an integer and every join has the _same
  derivative vector_ `3T_k` on both sides, so the chain is C1 exactly. Curvature
  jumps 6.2% (median) / 26.1% (max) of the larger side — near-G2, not G2.
  Fig. C1 (first five triples, four spans) and Fig. C2 (all 52 spans) are on the
  page, with a table of tangents and nodes. `tests/test_pyth_chain.py` (14).
  **G2 is reachable and not integral:** per-node handle lengths `h_k` keep C1
  and reduce curvature continuity to `C_k(S-h_k) = C_{k+1}(S-h_{k+2})`, a
  two-step linear recurrence that drives all 51 joins to exactly zero — but the
  common denominator has 84 digits, so there is no usable integer grid. Integer
  C1 and exact G2 are different currencies here.
- **The sweep's law (2026-11-04):** the arm angle is algebraic, not logarithmic:
  `θ(m)=atan(2nm/(m²−n²)) ≈ 2n/m` (for n=2, `θ·m → 229.2°`; power fit
  `m^-0.988`, `R²=0.9999`). Along the chain `|κ| ∝ s^-1.238` (`R²=0.993`) — a
  spiral that is none of clothoid (`s^+1`), log spiral (`s^-1`) or circle.
- **Chain editor (2026-11-04, this session):** `workbench/pythagorean-chain-editor.html`
  is live — sliders for `n`, the `m` range, the step `S` and the handle rule,
  a per-node G2 toggle, and a grid-extent guesstimate printed before drawing
  (`S for a 200,000-wide sheet: …`). Registered in `manifest.json`, built by
  `scripts/pyth_chain_editor.py`. Every number is recomputed in the browser from
  the same rules as `curve_lab/pyth_chain.py`.
- **Width measured (2026-11-04, this session):** Fig. C3. The smallest radius of
  curvature on the n=2 chain is **269** against a length of 246,000, so the legal
  offset is ~0.1% of the length: this is a **spine, not a stem**. Rails exist
  while `d < 1/|κ|`; at 2.2× the radius the rail inverts at the tight end.
- **`n` is a tightness dial (2026-11-04, this session):** Fig. C4, same 4°–44°
  band. Minimum radius **58 → 269 → 5,291** for `n=1,2,5`; curvature jump
  **12.4% → 5.0%** median; the law softens `κ ∝ s^-1.24 → s^-1.06`. Small `n`
  gives the tight, stem-like curve.
- **Ten primitive seeds (2026-11-04, this session):** `pyth_triples.primitives(10)`
  and a table on the families page — the ten smallest primitive triples with
  their `(m,n)`, angle, family `n`, spans and min radius. 3-4-5 is `(2,1)` →
  family `n=1`, radius 58: the natural first stem.
- **Offset catalogue (2026-11-03):** `workbench/stem-library-offset.html`,
  OffS1–OffS12, generated by `scripts/stem_offset_library.py`. Six formulaic
  cards, three parallel conics (**parallel parabola/ellipse/hyperbola**), two
  LAC chain rails, and a two-stalk card; every card carries the ±d rails and
  the 2d separation. **Levien's fitted cubic-Bézier parallel** is implemented
  in `curve_lab/parallel_bezier.py` and shown beside exact PH and the LAC rail;
  it reports fit error, cusps and clamps and is never called exact. Tests:
  `tests/test_stem_offset_library.py`. The next layer is endings.
- **Plant-form proof (2026-11-03):** `workbench/plant-forms.html` — one stalk
  with two rails, the **cone terminal** (two arcs R = 2 × offset meeting at the
  centreline), seagrass and flower detail endings, pyramid growth marks on both
  rails at the integer-grid hits, and three branches (lower bigger than upper,
  each with an ending). Geometry in `curve_lab/plant.py`; generator
  `scripts/plant_forms.py`; tests `tests/test_plant.py` and
  `tests/test_plant_forms.py`. The next layer is ornament-forms.
- **Backburner (2026-11-03):** `state/BACKBURNER-int.md` — B01 parks
  bounding parabolas (curve/curve intersection, boolean path ops; artifact
  `workbench/bounding-parabola.html`) until a real intersection need appears.
  B02 records the 2021 Euler-spiral → cubic handle-parabola rule as a candidate
  fitted option: chord-normalized left `x = 1/3 - (3/4)y²`, right
  `x = 2/3 + (3/4)y²`, handles at the tangent intersections; `O(n^5)`.
  B03 (2026-11-04) parks the machine-refresh problem: swap residue must be
  measured (`sysctl vm.swapusage`, `memory_pressure`, `ps`) before blaming it,
  and no browser is to be held open between screenshots.
- **Levien integer sandbox (2026-11-03):** `workbench/levien-integer.html` +
  `scripts/levien_integer.py` — parabola, y=x²/2, y=x²/4 and one integer cubic;
  source, exact normal rails, Levien cubic fit, integer lattice and near-integer
  hit counts. Parabola sources have the known integer points; exact rails are
  sparse; Levien remains PASS as fit / FAIL as exact integer. The page is the
  viewing tool for choosing the reverse-engineering variables.
- **Euler-section proof (2026-11-03):** `workbench/euler-sections.html` +
  `curve_lab/euler_polygon.py` + `scripts/euler_sections.py` — six smooth C
  sections — cycloid, astroid, semicubical, tractrix, heart, squircle, and one
  branch section each of bicorn, nodal, Tschirnhausen and piriform 2× — as exact
  p-triple polygons, rational miter rails, and cubic seams. The exact polygon
  is A−; the ideal C curve stays C; the converted section is B. Heart is
  refined to 0.076; the looped branch sections have node/loop splits. Levien
  integer snapping: PASS as fitted, FAIL as an exact integer route.
- **C-family p-triple route (2026-11-03):** the p-triple spine is the solved
  plan route — exact rational Euler polygon, rational miter rails
  (`ribbon.rails`), cubic drawing with measured margin. The C families
  (cycloid, astroid/hypocycloid, semicubical, tractrix, heart/squircle,
  looped/cusped rationals) are converted by choosing a triangle angle,
  quantizing the turn schedule, splitting at cusps, building the `Spiral`,
  offsetting, and drawing cubics. The direct `build_rail` probe is a separate
  engine path, not the base plan. `TODO.md` now carries the achievement ledger
  and this workstream.
- **Todo twin and grades (2026-11-03):** `TODO.md` is the focused checklist;
  `workbench/todo.html` is its generated read-only twin (`scripts/todo.py`,
  progress bar and grade matrix). The provisional grades: **A** lines/arcs,
  PH, Pythagorean, cone; **B** LAC/Euler/log spiral, conics, rational
  non-cusped, catenary, general cubic/Levien; **C** cycloid/astroid/
  semicubical/tractrix/heart/squircle/cusped-looped rational. **C is not a
  deletion:** those families are kept as ending/flower material and are
  converted with the p-triple Euler route; the p-triple conversion is the next
  action. **Modulated width** (the former Stage IV) is
  **Advanced, not D**: variable width, not a parallel offset, and not a side
  issue; it gets its own proof after the ornament grammar. The Levien integer probe found real-valued control points
  on an integer cubic; exact integer routes remain PH/arcs/Pythagorean.
- **Bring-up coverage (2026-11-03):** `goals.md` now carries the parallel/offset
  and integer inventory. First gaps: the offset catalogue and the parallel
  conics — **parallel parabola**, ellipse, hyperbola; the evolute page shows the
  evolute, not a parallel-parabola card/rail. LAC and Stage II are wired as
  sources; Stage III is terminals/straight spines and the former Stage IV is now **Modulated width**, explicitly
  non-parallel. **Modulated width** (the former Stage IV) is the **advanced
  width-modulation track**, now at `workbench/modulated-width.html`; not a side
  issue and not a parallel-offset source. PH offsets are exact but
  not yet catalogued. The offset tiers are: exact PH/arcs; exact-in-family log
  spiral and circle involute; **Levien's fitted cubic-Bézier parallel**
  (`reference/external/parallel-beziers.html`, O(n⁶), not exact); the LAC/chain
  rail; and sampled curves. The offset catalogue and the plant-form proof are now built;
  the focused next action is ornament-forms.
- **Evolute parallel sandbox (2026-11-03):** `workbench/lac-parallel.html` +
  `lac-parallel.js` — the LAC base and the classical families (cycloid,
  epi/hypocycloid, ellipse→astroid, astroid, circle involute, catenary→tractrix,
  parabola→semicubical, PH cubic), the evolute `E=C+ρN`, and the exact
  two-sided offsets `P_d=C+dN` (the same family as the involutes of E between
  evolute cusps); family/α/k/b selects and `?family=&alpha=&d=`; a full-evolute
  inset sits under the fitted base/offset frame. Hub now 26 pages.
- **Spine tests:** 143 pass at the 2026-10-30 run (139 plus four placement
  tests).
- **Promotion gate 1–3 (2026-10-30, this session):** `curve_lab/spine.py`
  reads a `pythagorean_spiral` chain through its own cubic spans and returns an
  ordinary `Design`/`Trace`/`Piece`; every fitted join lands on a chain anchor
  (worst 2e-14 units). `design_from_spans` now carries a span-to-span tangent
  jump as a segment `corner` (the apsis case), which it previously dropped.
  `scripts/spine_sheet.py` writes `workbench/spine-sheet.html`: a curl plus a forked
  branch on 200 × 250 mm through `svg.document`, with a declared contact at the
  fork (`merged` 1, 0 violations; the same gap fails without the contact).
  Tests: `tests/test_spine.py` (10). **Gate 4 is met under the operator's
  fidelity rule**: worst span-end drift at most 1.6% of study height; the chain
  study at 0.5° measures **1.29%**. Commits `3f7a603`, `413dc86`, `5ef5359`,
  `97e83d5`. Rule and caveats: `app/src/content/docs/docs/fidelity.md`.
- **Git:** HEAD `cf5fcb6` (2026-11-02). Tree clean; untracked are three
  photographs (`IMG_2832.JPG`, `IMG_4668.JPG`, `reference/fire/IMG_4238.JPG`)
  and `state/monitor.log`, which is a log and stays untracked.
- **Untracked user file:** `out/play-template.svg`; leave it alone.
- **Layout (2026-10-31, this is the thing to know):** the generated pages moved
  out of `docs/` into **`workbench/`** — 16 pages, one generator each in
  `scripts/`, plus `spirals/`, `terminals/` and the three.js vendor copy. The
  five state files moved to **`state/`** (`HANDOFF`, `BACKLOG`, `SESSIONS`,
  `WORK`, `STATUS`); this file now lives at `state/HANDOFF-int.md`, not
  `docs/HANDOFF-int.md`. `docs/` is prose only: 22 markdown including `index.md` and
  `README.md`, plus `HANDOVER.html`.
- **Docs book:** `mkdocs.yml` at the repo root builds `docs/` into `site/` with
  the material theme and `strict: true`. `mkdocs` and `mkdocs-material` are
  pinned in `requirements-dev.txt`; `site/` is ignored. The state files are not
  in the book, on purpose.
- **Docs:** `app/src/content/docs/docs/handover.md` is the durable reference;
  `docs/HANDOVER.html` is its browser mirror.
- **Public docs (2026-10-29):** `github.com/Kellytom/clothoid-docs`, site
  `kellytom.github.io/clothoid-docs/` — the Markdown, generated HTML, spine
  package, examples and context pages, with photographs and deployment
  identifiers removed. Built by MkDocs Material; sitemap, robots and
  `llms.txt` present. Pushed to `baf0bca` on 2026-10-30.
- **Joins (2026-10-30):** all 150 terminals carry `anchor` and `heading`
  (`43e3fc6`); `attach.py` places a cap on a terminal seam (gap 0, reach median
  0.98 of the cut) and a recovered end on a chain node (gap 0) (`79819ea`).
- **Veil (2026-10-30):** the v1/v3 experiment is reverted; the operator's
  two-version gate (v2 lighter than v1, both solved to the 85 per cent peak) is
  green again. `pythagorean-spiral/docs/veil3d.html` remains a three.js study
  with clustered puffs and an additive-light slider (`c00183f`), not product.

## 2026-11-02 — the curve day

One long session, almost entirely on the `generators` page and the mirror-to-
tangency construction. Everything below is committed.

- **`workbench/generators.html`** — 23 named curves, 21 exact, each checked
  against its own equation by `tests/test_named_curves.py`. Bean, pear,
  piriform, trifolium, bow, cruciform and both lemniscates are rational and
  exact; the heart (genus 4) and the squircle (genus 3) are not. The
  cruciform's exact arm now runs `u ∈ [1/5, 4/5]`, so the four mirrors read as
  a cross; the control scale stays **1250** (milestones 1,081,080).
- **The rule the page teaches**: a curve is cheap exactly when it has a
  singularity to run a line through.
- **Integer hits** are a factorisation problem, not a size problem. Bean: 4
  hits at grids 12, 48 and 156 alike; 16 at 273. Under 3125 the twenty-one
  exact curves go from 114 hits at their control scales to 843 at their best.
- **`workbench/euler-match.html`** — every exact curve rebuilt as an Euler
  polygon, one clothoid, and a chain of clothoid spans. One clothoid fails
  (35–72%) because a single linear-curvature law cannot follow a sign change;
  spans work at 0.44–1.1%. Cusps defeat all of them (9–63%), as the literature
  says they must.
- **`workbench/hearts.html`** — a unit clothoid rotated until it kisses the y
  axis, then mirrored. Fig. 1 and 2 are good. Fig. 3/4 now close on the lobe
  tip `(1.139028, 0.545330)`, where the two y-roots merge (`8y³−y²−1 = 0`,
  `x² = 1+y²`); the Euler polygon is 32 chords at **0.73%** of size with both
  ends within 0.003 units of the axis. The clothoid-span chain needs 32 spans
  for 1.44% (4 spans 8.21%) — that is now the open reading, not the sample
  path. Fig. 5 joins the two halves back into the whole heart; the ink halves
  share the cleft and the bottom, and the Euler halves meet within 0.005 units.
  The double-tangent table measures the closest two vertical-tangent contacts
  of one arc: 0.079 at 2 turns, 0.022 at 4, 0.0069 at 8, 0.0023 at 16 — it only
  tends to zero, so a finite arc has no exact double tangent.
- **`workbench/clothoid-cut.html`** (new, this session) — the eye is
  `(±√π/2, ±√π/2)`, the equal-arc cut is at the origin on the line between
  them, and the minimum-width box of one half is **0.898** at 150.5° (full pair
  **0.984** at 128.5°). The box edges are the two parallel support/tangent
  lines: a double normal, not a double tangent. Generator
  `scripts/clothoid_cut.py`; added to the hub.
- **`workbench/heart-forms.html`** (new, this session) — five heart curves to
  their true extent: Beutel sextic, cardioid (`r = 1+sin θ`, the one rational
  member), the `|x|^(2/3)` heart, the Fourier Valentine, and the polar heart
  after MathWorld. Generator `scripts/heart_forms.py`; test
  `tests/test_heart_forms.py` (5 forms, 5 figures). A catalogue, not a fit;
  the hub is now 22 pages.
- **`workbench/euler-square.html`** — eight arcs, curvature a tent, a tight
  square with G2 everywhere.
- **`reference/external/parallel-beziers.html`** — Raph Levien on offsetting a
  cubic, saved with attribution; the honest comparison for PH's exact offsets.
- **Rename**: the package is `curve_lab`, the directory `~/developer/curve-lab`,
  and internal documents carry `-int` for a future `-ext` twin. The **deployed**
  names are still `clothoid-*` on purpose.

## Queued after the heart fix

**Offsets.** The generators page claims "offset: rational, exact" in a table and
never draws one. That is the largest untouched idea in the curve work: every
stroke, ribbon and `Bundle` in the project is an offset. The tiers decide the
answer — PH curves offset exactly, rational quartics need fitting, sampled
curves can only be fitted from samples — so the deliverable is one figure and
one number per curve: offset by a stated distance, re-fit at the same degree,
report the error. `reference/external/parallel-beziers.html` is the fitting side
of that comparison, and `curve_lab/offsets.py` is where it lands.

## What changed this session

- Added `web/` MVP: stdlib HTTP server, static page, JSON editor, SVG preview,
  report, presets/caps, SVG/JSON download.
- Added `Dockerfile` with Debian C++ build and `python:3.12-slim` runtime.
- Added `.dockerignore`, `.gcloudignore`, `tests/test_web.py`, `web/README.md`.
- Deployed the container to Cloud Run via Cloud Build.
- Set min 0 / max 1, concurrency 2, 1 vCPU / 512 MiB, 60 s timeout.
- Created the $1 budget alert.
- Added project-scoped, focused `/fhandoff` and `/fhandon` commands, modelled
  on the existing `handoff`/`handon` pattern in `grid-8` and `ornaments`.
- Added `scripts/check-parity.py`, which compares the local and remote served
  assets, presets/caps, SVG and report. It passes.
- Opened the local and remote apps in Chrome tabs as the shared starting base.
- Added a **global** `/focus` command (`~/.config/opencode/commands/focus.md`)
  that moves any session into this repo and surfaces `next-fhandoff-int.md` without
  starting work, so `/fhandon` is reachable after a restart from any directory.
  `/fhandon` and `/fhandoff` stay project-scoped on purpose: they are hard-wired
  to this repo and should not appear in `grid-8` or `ornaments`.
- Made `/fhandon` faster to follow: it now opens with one sentence naming the
  focused action, and it uses headless Chrome/CDP for browser checks instead of
  looking for the desktop Review pane or Safari.
- Hardened the phone layout in `web/static/style.css`: zero-minimum grid
  tracks, `min-width: 0` on selects/inputs/status, wrapping action buttons, and
  tighter 430px padding. Headless Chrome at 390 × 844 and 320 × 844 shows no
  overflow in any state (cap-14, `cap-pt-9`, all four presets, width error,
  report shown). The original clipping did **not** reproduce in Chromium, so
  the hardening targets intrinsic-width/Safari cases; confirm on a real phone.
- Deployed the CSS fix: revision `clothoid-web-00003-r4m`; remote measures
  390/390 at 390 × 844 with the same control geometry as local; parity passes.
- Phone check on the Samsung: right edge confirmed clean, 2026-10-26. The
  temporary tunnel was closed after the check.
- Split the image: added `engine/Dockerfile` (C++ build + runtime base),
  `cloudbuild.engine.yaml`, a thin app `Dockerfile` (FROM the engine base), and
  `.gcloudignore.engine`; app `.gcloudignore` now drops `vendor/`, `csrc/`, and
  `scripts/`. Engine base built in 6m43s; first thin deploy took 30 s
  (revision `clothoid-web-00004-nwx`); parity passed.
- Added shared-token access and quotas: HTTP Basic on every route except
  `/health`, token in Secret Manager `clothoid-token`, and a per-address
  render limit (60/min, burst 20). Deployed as revision
  `clothoid-web-00006-zrx`; 401 without the token, 200 with it. Added
  `tests/test_auth.py`.
- **W01 done:** added `curve_lab/piece.py` (`Piece`, `Trace`,
  `render_piece`), extended `svg.document(..., groups=...)` for several named
  traces, and added `tests/test_piece.py`. The visual proof is
  `workbench/piece-model.html`, generated by `scripts/piece_sandbox.py`: one ribbon
  half, its two rails, its mirror, and an unmirrored guide.
- **W02 taxonomy.** Terminal is the umbrella; **cap** is a subset that closes
  the end without turning the stroke past **120°** (a tunable project choice,
  not a law). Caps: `butt`, `point`, `arc`, `round`. Tapers: `taper`, `cone`,
  `bulb`. A hairpin and the old wrapped bulb turn past the limit: _turned
  terminals_, not caps, and not built yet. `bulb` in the code is the Stage II
  width-law taper, not the wrapped ornament bulb.
- **W02 reopened.** Seven terminals now: `butt`, `point`, `arc` (5 mm dome),
  `round` (half-width dome), `taper` (four half-widths), plus `bulb` and `cone`
  on the two width laws recovered from the ornaments `stage-two` page
  (`w = ½(t(3−3t+t²)+12t²(1−t)³)` and `w = ½(1−(1−t)³)`, both G2 at the join).
  The old five are still cap geometry at either end of a ribbon. `Trace.terminals = (start, end)`
  takes a kind, a pair or a dict and round-trips through JSON; `render_piece`
  writes one named path per cap, reports each end with kind, reach and fold, and
  rejects a terminal on a folded ribbon or a trace without a width. `butt` adds
  no geometry, so W01 output is unchanged. `svg.document(..., linecap=...)` lets
  the piece ink use `butt` caps while the single-design default stays `round`.
  `workbench/piece-model.html` gained the labelled terminal strip (seven rows).
- **Junction object:** `curve_lab/junction.py` — `Junction(corner,
  branch_end, trunk_end, radius, widths)`, `.build()` returns a `Piece`, a
  declared `Contact` and a report (angle, trim, arc length, G1 join, 1/r step),
  `.check()` returns the clearance report with the merge already declared.
  Tests: `tests/test_junction.py`.
- **Contacts are model data:** `Piece.contacts` round-trips through JSON and
  `piece_clearance()` uses it by default. `Contact` moved to
  `curve_lab/contact.py` to keep the import graph acyclic.
- **Junctions started:** `curve_lab/fillet.py` gives the tangent-arc fillet
  at a corner (`corner_fillet`), plus `fillet_span()` to trim two straight
  spans and insert the arc. It refuses a radius that does not fit, collinear
  edges and doubled-back edges. This is G1 by construction: curvature still
  jumps at the touch points, so a trunk needs the clothoid blend next.
  `arc_segment()` turns the fillet into a circular-arc `Segment` + anchor, so a
  filleted run can be a normal `Design`. Docs: `app/src/content/docs/docs/junction.md`; tests:
  `tests/test_fillet.py`.
- **Principle cards:** `reference/principles.json` holds eight cards — four
  primals, four archetypes — each with a gesture paragraph, exactly three
  numbers and a "not this" list. `scripts/principles.py` rebuilds
  `workbench/principles.html`; images attach by subject from `reference/manifest.json`
  (never hard-coded), so links cannot rot. `tests/test_principles.py` validates
  the cards, the corpus and the rendered page. Each primal card also carries a
  `check` block, and the tests assert the rendered grammar against it: segment
  count, maximum segment turn, maximum corner and end terminal. The board header
  links the page.
- **Primal first slice:** `curve_lab/primal.py` has one canonical grammar per
  element — earth (terraces with corners, taper), water (sweep and reversal,
  round), air (billowing arcs, round), fire (Euler tongue with a point). Render:
  `scripts/primal.py` → `workbench/primal.html`; tests: `tests/test_primal.py`.
  These are ahead of the gate on purpose and are sketches, not the four studies.
- **Section and Bundle:** `curve_lab/section.py` gives the read model —
  `Section(s, spine, tangent, width, left, right)` sampled by arc length, with
  left = `(-t.y, t.x)`. `curve_lab/bundle.py` gives the design box: a named
  set of full lines with an internal clearance and a footprint (sheaf, fasces,
  capital, acanthus leaves, fleur halves). `Bundle.check()` measures members
  only; the box is for placement, not clipping.
- **W03 first slice:** `curve_lab/grammar.py` ports study 01 from
  `ornament_set.js` as clothoid segments — straight runs, circle arcs and the
  petal's Euler span exact — with `Segment.corner` carrying the tangent jumps the
  old chain allows. All 12 nodes match the original within **0.030 units** (its
  3125-lattice snap). `scripts/study_01.py` writes `workbench/fleur-study-01.html`
  with the drawing and the node table. Not done: per-stroke terminals, the
  declared centre-seam contact, and studies 02–20.
- **Spiral parity:** `scripts/check-spirals.py` fits one clothoid per recovered
  cubic span (endpoints + tangents) and measures the worst distance to the drawn
  curve. All 586 Stage II spans fit. Median error per chord: `line` 0.00%,
  `euler` 0.01% (worst 0.12%), `arc` 0.02%, `logaesthetic` 0.01% (worst 0.16%),
  `member` 0.03%, `reflected` 0.03%. `hyperbezier` diverges as it must: 35.8%
  median, worst 78× chord. Writes `workbench/spirals/parity.json`.
- **Spike exponent dial (2026-10-28):** `pythagorean-spiral` now takes
  `power` in `design.spiral/lobe/curl` — turns run `k**p`, the clothoid at
  p = 1 (frozen digest test proves the old curl bit for bit), and every
  integer p closes exactly because the reversal cancels the same integers.
  `--power` on the CLI. **Join/fork landed too:** `Spiral.knots()`, `fork()`
  (angle as triangle steps or quarter turns, never degrees) and `joined()`
  asserting exact point and vector equality; the explainer's branch figure is
  now drawn by them. **Rails landed too:** `ribbon.py` offsets a chain exactly
  (miter of rational lines) with a rational taper, and `docs/GALLERY.md` +
  `docs/gallery.html` put six studies on it -- catenary, drapery, Corinthian
  volute, violin scroll, acanthus, fleur-de-lis -- each a filled ribbon. The
  float hybrid landed (`hybrid.py`): exact plan, double ink, 20,000 chords in
  0.03 s, closure still exact; `docs/EXTREMES.md` tests a 90-degree leaf corner
  (exact cusp) and the angles the lattice can hit. **Placement started:**
  `place.py` rotates inside the rational group, fits a 200 x 250 page and emits
  integers; `docs/TRANSFER.md` carries the 36 caps onto the new curve (median
  0.44% gap) and reports that the 150 terminal ends have no frame stored. The
  cloud study is `pythagorean-spiral/docs/CLOUD.md` + `cloud.html`: a toned
  photograph and a toned fresco under four layers of exact ellipse billows;
  the edge filter is optical, the geometry is rational. The veil strength is
  solved from the artwork area (`solve_veil`): only the bottom layer covers the
  works, to 5 per cent total, and the upper layers keep their body and stay off
  the work. Settings in `pythagorean-spiral/docs/veil-settings.json`. The solve
  is analytic, so a rendered-contrast check is still wanted. 127 tests there. This is the exact **spine
  layer**, central to the curve work, not a spike — it is just not yet
  imported by `curve_lab` (promotion gate in
  `pythagorean-spiral/app/src/content/docs/docs/handover.md`).
- **Span bridge:** `interpolate.design_from_spans(spans)` turns a recovered or
  grammar-produced cubic chain into a `Design`, one clothoid segment per span,
  marked G1. This is the entry point a W03 port consumes.
- **Spirals recovered:** `scripts/extract-spirals.py` pulls every `spine` path
  from the Stage II and LAC pages, keeps the page's own cubics and its
  `data-span` tag (`line`, `arc`, `euler`, `logaesthetic`, `reflected`,
  `hyperbezier`, `member`), and writes `workbench/spirals/stage-two.json` (20 plates,
  90 spines) and `workbench/spirals/lac.json` (31 plates, 31 spines) plus a gallery.
  Coordinates are page units with y down, recorded as found. Shared reading
  helpers now live in `scripts/recover.py`.
- **Clearance built:** `curve_lab/clearance.py` measures the minimum
  edge-to-edge gap between ink instances and lists crossings, allowing one only
  where a declared `Contact` covers it. Measurements carry a `2·tol` band, so
  the report says _violation_, _warning_ or _pass_ instead of pretending the
  last tenth of a millimetre is known. `render_piece()` was split into
  `build_piece()` + writer so drawing and measuring share one geometry build.
  Docs: `app/src/content/docs/docs/clearance.md`; tests: `tests/test_clearance.py`.
- **Terminals recovered:** `scripts/extract-terminals.py` cuts the outline ends
  out of the two ornaments pages at their `L`/`Z` seams and writes
  `workbench/terminals/stage-two.json` (20 plates, 88 ends),
  `workbench/terminals/lac.json` (31 plates, 62 ends) and a gallery
  `workbench/terminals/index.html`. The taper fraction is measured by nearest
  distance between the rails, not assumed: the medians are 17 per cent on
  Stage II and 18 on the LAC page.
- Added `workbench/ornament-board.html`: **85 plates** (45 catalogue ornaments
  P21–P65, 27 class I caps P66–P92, 9 class II leaves P93–P101, 4 presets
  P102–P105), **26 work items** W01–W26 and **11 decisions** D01–D11. The
  twenty fleur studies (P01–P20) are the subpage `workbench/fleur-studies.html`,
  defaulted to “Needs work”. The board has a beginner glossary, plain-language
  briefs, editable text per card, DeepSeek-pick sorting, priority/stage,
  drag/↑↓, notes, localStorage and JSON/order export.
- **Spine imported (this session):** `curve_lab/spine.py` is the one-way
  bridge from `pythagorean_spiral` chains; `workbench/spine-sheet.html` is its visual
  proof (sheet, join, declared contact). Gate 4 and the session order are in
  `docs/SESSIONS-int.md`.
- **Sandbox and spiral turns (this session):** `workbench/sandbox.html` is the
  hand-written index of the working pages; `workbench/spiral-turns.html` measures how
  many times a clothoid winds in a 100 grid and when the windings merge (about
  1.2 turns from rest at r=15; 7.5 turns at a 1-unit gap when already winding),
  plus the page bounds r_min=2w and r_max=L/2.
- **Practical curve (this session):** `curve_lab/practical.py` fits one
  clothoid per structural run and emits **34 cubics** (36 with one pin) instead
  of 1,164, at 0.42 mm worst deviation; `workbench/practical-curve.html` compares the
  two and prints the serif `C/@/&/~` counts. **Pins** let a branch chosen on the
  exact curve become an exact vertex in the practical one (pin error 2e-7).
  Fixed `bezier.fit_chain`, which read the next segment's tangent at a boundary
  and inflated every cornered fit.

## Risks / open decisions

1. **Accounts and roles are still absent.** The shared token (W11) and the
   per-address render limit (W12) protect the URL, but there are no named users,
   saved designs or audit trail. Rotate the Secret Manager version if the token
   leaks.
2. **Cold starts** at min 0 are roughly 1–3 s. Do not pay for min 1 unless a
   demo needs it; set it back to 0.
3. **Free-tier usage.** Stay within the monthly Cloud Run/Cloud Build/Artifact
   Registry allowances; the budget alert is only a warning.
4. **Large deploys (fixed).** App deploys are thin and skip the C++ compiler;
   the engine base must be rebuilt only when `vendor/`, `csrc/`, or
   `scripts/build-native.sh` changes. The base tag is pinned to `2026-10-26`.
   The Debian build is deliberate: the Ubuntu 24.04 artifact needs glibc 2.38
   and will not run on Debian bookworm.
5. **Caps are baked in.** New `out/caps/*.json` files need an app deploy (thin),
   not an engine rebuild.
6. **No persistence/accounts.** Designs live in the browser and are not saved.
7. **Reference tree is dirty and growing.** Untriaged images sit at `reference/`
   root, `reference/1/` and `reference/hard/`; the last hash/dedupe pass was
   2026-10-27. Nothing there is committed except the measured references and
   READMEs.

## Veil rebuilt on turn chains (2026-10-29, this session)

- **Two versions, both live on `docs/cloud.html`.** _v1_ is the original veil:
  the same ellipse composition, now with the veil factor on every layer (the
  drawing used to give it to `bank` alone while the report gave it to all, so
  the top went opaque while the numbers said 5 per cent). _v2_ replaces each
  ellipse with a turn-chain ribbon. The page carries both figures, both strips
  and the numbers side by side.
- **v1 is restored faithfully, including its under-shading.** The cloud read by
  shading, not by outline: every billow and crown had a darker under-lobe and a
  cream top. Those strokes were outside the opacity model; they are now a
  `shade` / `light` layer like any other, so the measurement counts them.
  v1's measured flaw is the original one: top row mean **0.54**, worst 0.72.
- **v2 is turn chains.** `design.lobe` (turns `k**p`, then the same integers
  reversed) through `ribbon.outline` with a rational taper: a closed rational
  polygon with pointed ends. Power dial = layer: haze p1, bank p2, billow p2,
  crown p3. 90 lobes from 30 puffs. Top row mean **0.07**, worst 0.28.
- **One model.** `pythagorean_spiral/veil.py` owns the geometry and the
  composite; `scripts/cloud.py` draws exactly those polygons.
- **2b: four standard patterns,** two on top (where the cloud meets the image)
  and two below, sampled and gated in `tests/test_veil.py`. v2 passes, v1 fails
  — that difference is the finding, not a bug.
- **2c: the slider.** One uniform layer of one cloud colour over the same four
  patterns, with `?veil=0.42` to set it from the URL. The number the operator
  picks there is the target the veil should be solved to; the model is not the
  authority on a design number.
- **The operator's number is 80 per cent opacity** (chosen on the 2c slider,
  now ranged 0-100 and sitting at 80). Both versions are solved to that peak,
  so the comparison is about _where_ the density lands, not how strong it is.
  v1: top row mean 0.43, worst 0.61 — over the image. v2: top row mean 0.09,
  worst 0.47 — the peak is in the sky above the works. Same transparency,
  different geometry.
- **The gate reads the row mean** (how much of the image is covered), with a
  looser allowance for a single bad corner: top mean ≤ 0.25 (worst ≤ 0.50),
  bottom mean ≤ 0.12 (worst ≤ 0.30). v2 passes, v1 fails on the top mean.
- 139 tests pass. `scripts/veil_test.py` writes both versions' numbers to
  `docs/veil-test.json`.

- **Pixel truth is now measured, and it agrees with the model.** The analytic
  model was predicting the browser's compositing a second time; that duplication
  is what let the report and the picture drift apart. `scripts/veil_measure.py`
  now renders the veil over a black field and a white field in headless Chrome
  and recovers alpha exactly, per channel, from `a = 1 - (Rw - Rb)/255` --
  independent of the composite colour, edges and overlaps included. ~26 s.
  Measured vs model at the same factors: v1 top mean 0.461 / 0.428, v2 top mean
  0.120 / 0.131, peaks 0.84-0.85 / 0.80. Agreement is within ~8 per cent, so the
  original failure was the drawing/model split, not the arithmetic.
- **Still half-wired:** `docs/veil-measured.json` exists and is correct, but
  §2b's table and `tests/test_veil.py` still read the model numbers. The one
  remaining step is to make the measured block the reported truth and keep the
  model as the design aid (the operator asked for both, not one).

## In flight (2026-11-01, uncommitted)

- **The input hub landed (this was the stated goal).** `workbench/manifest.json`
  is the only description of a page; `scripts/hub.py` reads it, pulls each
  page's **first `<svg>` as the thumbnail**, writes `workbench/workbench.html`,
  and injects a guarded one-line bar into all 17 pages. The hub opens with four
  plain-language decisions (curve / terminal / strand / sheet), one link each.
  `app/src/content/docs/docs/hub.md` explains it, including the one rule: **run `hub.py` after any
  page generator**, because a generator drops its bar.
- **Twenty-one named curves on the generators page**, each measured. Fourteen are
  exact, thin control scales and all: bean 12/273, bicorn 6/105, nodal 1/4,
  Tschirnhausen 1/27, bow 1/128, nephroid 5/1, astroid 5/1, epicycloid k=3 35/1,
  epicycloid k=5 231/1, trifolium 12/50, quadrifolium 15/125, cardioid 3/25,
  Bernoulli 4/41, Gerono 6/25, piriform 6/25. Sampled: squircle (smooth, genus
  3), heart (genus 4), pear (genus 2), cruciform (rational but unbounded).
  **The rule the table proves: a curve is cheap exactly when it has a
  singularity to run a line through.**
  `roulette(m, sign)` now builds the whole epi/hypocycloid family exactly
  (Chebyshev in `cos θ`, then `u = tan(θ/2)`), so any integer `k` is one call —
  `k = 1` cardioid, `k = 2` nephroid (epi) and the Tusi couple (hypo), `k = 3`
  deltoid, `k = 4` astroid.
  Corrections this session: `y²=x²(x+1)` is **not** Tschirnhausen (90° node vs
  60°); the piriform is the `x³` form, not `x⁴−x²y+y²` (which is empty); and the
  Bernoulli lemniscate **is** rational (genus 0 — its node at the origin plus the
  two circular points at infinity absorb the degree), contrary to an earlier
  guess in this file's own reasoning.
- **`app/src/content/docs/docs/ph-integer.md` + its HTML twin.** The corrected rewrite of the
  survey, generated by `scripts/ph_doc.py` from `loom`'s own arithmetic so the
  prose cannot drift. In the mkdocs nav under _The engine_. `mkdocs build`
  (strict) is clean. The twin is the same source through `markdown`, styled
  like `HANDOVER.html`; neither file is hand-edited.

- **`from_pairs` was wrong and is fixed.** It rotated Δ by _half_ the tangent
  angle (`c0, s0 = u0/h0, v0/h0`) instead of the full one, so the fit only
  closed when the segment started at θ₀ = 0 — exactly the vertex case every
  card happens to use. It now doubles by Euclid. Verified against
  `from_hermite` on five catenary spans: agreement to 1e-14, where the worst
  disagreement before the fix was 4.0 units. No callers, so no page output
  moves; 239 tests pass. **This also means §C's "both versions agree to the
  last digit" was prose, not a check — if it is kept, make it a test.**
- **The discriminant, exactly.** With direction triples (integer `h`), the
  closure quadratic's discriminant is
  `N / (h₀⁴ h₁²)`, `N = Y² − 4Xb`, `X = b(P²−Q²) − 2aPQ`, `Y = bP − aQ`,
  `a = (Δx·u₀ + Δy·v₀)`, `b = (−Δx·v₀ + Δy·u₀)`, `P = u₀u₁+v₀v₁`,
  `Q = u₀v₁−v₀u₁` — all integers. So "rational square" is a perfect-square
  test on `N`, with no floats.
- **Measured, and it is a negative result.** Over the full 92-rung pythagorean
  ladder (`max_h=400`), for the four catenary chords of Fig. N, **0 of 17,168**
  non-negative discriminants are squares. Freeing the node finds squares, but
  `k` then carries a huge denominator (3401, 32399, 615581 in a three-segment
  trial), so the control points are rational, not lattice. **The square test
  buys exactness, not integers.** That is why Fig. K snaps, and the next step
  is to say so on the page rather than build the chain as if it did not.
- **`generators` (the new input method + sandbox).** `scripts/generators.py` →
  `workbench/generators.html` (renamed from `loom`). Input is the _generator_,
  not the curve:
  `z′ = h(u²−v², 2uv)` with degree fixed by `n = deg h + 2·max(deg u, deg v) + 1`
  (Farouki–Sakkalis). Even degrees (4, 6) exist **only** via the `h` factor —
  the pasted plan omitted it, which is why n=4 and n=6 looked unreachable.
  Everything is `Fraction`-exact; control points and milestones are asserted
  integral before the page is written. CLI: `--n --h --u --v --m`.
- **Named curves, and the tiers they prove.** `homog_bezier()` turns a rational
  parametrisation into an exact rational Bézier by substituting `t = s/(1−s)`.
  - bean `x⁴+x²y²+y⁴ = x(x²+y²)`: **rational, exact**, control scale 12,
    milestones clear at **273** (denominators 1, 91, 3, 91, 1).
  - bicorn `y²(1−x²) = (x²+2y−1)²`: **rational, exact**, two branches (the two
    horns meet at ±1,0), control scale 6, milestones 48.
  - pear `x² = y³(1−y)`: quartic, cusp at the origin, genus 2 — **not rational**.
  - heart `(x²+y²−1)³ = x²y³`: sextic with cusps at (±1,0) and (0,−1),
    genus 4 — **not rational, and not smooth** (an earlier draft of the page
    said smooth; `|∇F|` vanishes at all three cusps).
  - piriform `a⁴y² = b²x³(2a−x)`, at a=b=1 `y² = x³(2−x)`: **rational,
    exact**, control 6, milestones 25. (`x⁴−x²y+y² = 0` is empty — discriminant
    `−3x⁴`; `x⁴+x²y−y² = 0` factorises into two parabolas.)
  - nodal `y² = x²(x+1)`: **rational, exact**, node angle **90°** — a nodal
    cubic, but _not_ a PH curve.
  - Tschirnhausen `27y² = (1−x)(8+x)²`: **rational, exact**, node angle **60°**
    — this is the cubic PH family itself (`r = a sec³(θ/3)`).
  - bow `x⁴ = x²y − y³`: **rational, exact**, triple point at the origin,
    genus 0, polynomial (`x = t−t³`, `y = t²−t⁴`), control scale 1.
- **The goal as stated 2026-11-01: unify every current input.** One central
  page, plain explanations, branching to the individual input pages. Not the
  twenty fleur studies.
- **RENAME DONE, locally, 2026-11-01.** Package is `curve_lab/`, directory is
  `~/developer/curve-lab`; imports, pyproject, Dockerfile, mkdocs site name,
  docs prose, page text, `.opencode` commands and the parity json all follow.
  Six commits, the last two being the package and the move; the session was
  moved with the directory so everything builds from the new root.
  **Still deployed under the old name, deliberately:** Cloud Run `clothoid-web`,
  secret `clothoid-token`, engine base `clothoid-engine`, budget alert.
  Renaming those mints a new service that bills next to the old one until it is
  deleted, and a renamed secret 401s the site if only one side moves. Keep
  "clothoid" wherever it means the _curve_; only the project name changed.
- **Correction to the "integer milestones are impossible" claim.** They are not:
  any finite set of rational parameters clears at the lcm of their
  denominators. What _is_ impossible is the chat log's "infinitely many integer
  points on the curve" — a bounded curve meets the lattice finitely often.

## Next move

**Done (2026-11-02): the heart half closes at its lobe tip.** The tip is the
double root of the sextic in `y`: `f = 0` and `f_y = 0` give `x² = 1+y²` and
`8y³ − y² − 1 = 0`, so `(x, y) = (1.139028…, 0.545330…)`. The sampler now stops
there and closes both branches on it; the old `x = 1.105` limit left a 0.508
jump in a 3.63 arc. Euler: 32 chords, **0.73%** of size, both ends within
0.003 units of the axis. The span chain is the honest open reading: 32 spans
for 1.44%, 4 spans for 8.21%.

**Done (2026-11-02): the heart family catalogue.** Five forms on
`workbench/heart-forms.html`; only the cardioid is rational. The next single
action is to measure the five (aspect, fill, cusp count) against the reference
and fit one with a clothoid chain at the fidelity budget — read them against
the French curves, catenaries and clothoids before choosing. The mirrored-
clothoid join is now measured, not a guess: on one finite arc the two
vertical-tangent contacts only crowd toward the eye (the hearts table), and the
minimum-width box is a double _normal_ (the clothoid-cut page), so neither
gives the join. A two-arc placement, or a different curve, is the open route.
Clouds from clothoid puffs use that same join.

What is left from this session, in order:

1. **The deployment still carries the old name.** `clothoid-web`,
   `clothoid-token`, `clothoid-engine`, the budget alert. Deciding to move them
   is the one thing that needs the operator: a renamed Cloud Run service is a
   new service billing beside the old one until deleted. Everything local is
   already `curve-lab`.
2. **`next-fhandoff-int.md` is stale** — it points at the chain above. Run
   `/fhandoff` to replace it.
3. **The hub wants one more pass**: four of the seventeen cards have no
   thumbnail because those pages build their figure in JavaScript. Giving each
   one static first SVG is a small job with a visible payoff.
4. **The branch is 110 commits ahead of `origin/main`.** Nothing is pushed.

The catenary thread itself is current: A–M are hodograph chains, the involute
(Fig. W) and the bouncing ball (Fig. X) are done, and every PH figure now carries
the reference curve and the triangles.

**The practical profile landed** (`workbench/practical-curve.html`): 34 cubics at
0.42 mm, with pins for branch points. Read `FIDELITY.md` before quoting any
count.

**The next real connection is the fill.** A ribbon width on a per-chord chain
crosses at every corner under the engine's rail builder; the filled shape is the
spine layer's miter job (`ribbon.outline`). Until that is wired, chain studies
are centre lines. After the fill: the canonical fleur, W04, the turned
terminals, and the primals in the order in `docs/SESSIONS-int.md`. The
plant-form arc after the offset page is in `goals.md`: endings (flower, seagrass,
cone terminal), lattice growth marks, then branches; no bare tip. The offset
page should show exact PH, Levien's fitted cubic-Bézier parallel, and the LAC
rail on the same source; the Levien method is a fitted option, not an exact
claim.

**Parked: the veil.** The measured column in §2b is unwired, the v1 caption
overstates what it is, and the three.js page is a study.

**Deferred, not dropped: the canonical fleur.** Build `fleur_canonical()` from the measured fleur
reference (`reference/fleur/png/metrics.json`: aspect 1.43, fill 0.17,
symmetry 0.83), with exact clothoid segments, the band as a `Bundle`, terminals
per stroke, the centre seam declared, and a silhouette render beside the
numbers. Old study 01 stays as history; do not conform the other nineteen
until the silhouette is approved.

**Superseded, kept for context: the junction object, then W03.** The fillet exists; what is missing is the
junction itself — a small object carrying the corner, the clearance that must
survive through the crotch, the fillet or clothoid blend, the taper, and the
declared contacts, with a report that gives the join grades and the gore. The
recovered spirals (`workbench/spirals/`) are its first test data: the S joints are
real joins that must come out G2 or be explained.

**Clearance and junction work**: a measured minimum gap between
strokes (the 5 mm local clearance), a crossing report that allows a crossing
only at a declared terminal, and a blend where a leaf meets a branch and a
branch meets the trunk.

**After W03/W04: the primal studies.** Fire, water, earth and air are a category
of their own (`app/src/content/docs/docs/primal.md`), gated on a finished framework: twenty fleur
studies with node parity, turned terminals, junctions with measured gores,
`Section` as a first-class model, and a web route. Order within it is earth →
water → air → fire, because fire needs the turned terminals. The archetypes
(fleur, acanthus, palmette) follow the primals.

**W03 — fleur grammar.** Port the old half-stroke grammar from
`ornaments/assets/ornament_set.js` (foot, tail, band, petal, lance, with its
lines, 5ⁿ arcs and Euler spans) onto `Piece`/`Trace` from W01 and the terminals
from W02. First target **P01**, study 01, at its old parameter values; keep the
report (spans, joins, copy error, fold) and no fill. Then W04 the twenty sets.

## Tooling notes

- `--headless=new` hangs Chrome on this machine; `--headless=old` captures
  screenshots fine. Prefer DevTools Protocol over CLI flags for emulation and
  measurement.

## Important paths and commands

| Path                                      | Purpose                                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| `web/server.py`                           | stdlib server and `/api/render`                                                              |
| `web/static/`                             | MVP page, JS, CSS                                                                            |
| `curve_lab/piece.py`                      | `Piece`/`Trace` multi-trace model and renderer                                               |
| `curve_lab/spine.py`                      | the one-way bridge from `pythagorean_spiral` chains                                          |
| `tests/test_spine.py`                     | chain import, sheet render and declared contact                                              |
| `scripts/spine_sheet.py`                  | builds `workbench/spine-sheet.html`                                                          |
| `scripts/spine_study_probe.py`            | measures a chain study's drift from P01                                                      |
| `docs/SESSIONS-int.md`                    | proposed order for the next sessions, gate 4 first                                           |
| `app/src/content/docs/docs/fidelity.md`   | **the accepted 1.4–1.6% accuracy budget** and its metrics                                    |
| `curve_lab/terminals.py`                  | `butt`, `point`, `arc`, `round`, `taper` cap geometry                                        |
| `tests/test_piece.py`                     | piece model, mirror, round-trip tests                                                        |
| `tests/test_terminals.py`                 | each terminal, extension, fold and width rejection                                           |
| `scripts/piece_sandbox.py`                | builds `workbench/piece-model.html`                                                          |
| `app/src/content/docs/docs/review.md`     | senior review: page model, PDF, outline, ids, CI                                             |
| `app/src/content/docs/docs/philosophy.md` | what a glyph is: parts, full lines, sections, joints                                         |
| `app/src/content/docs/docs/primal.md`     | primal ornaments: the four elements, their gate and order                                    |
| `workbench/piece-model.html`              | W01/W02 visual proof: traces, rails, mirror, terminal strip                                  |
| `Dockerfile`                              | thin app image; starts FROM the engine base                                                  |
| `engine/Dockerfile`                       | engine base: C++ build + Python runtime + `.so`                                              |
| `cloudbuild.engine.yaml`                  | build and push the engine base                                                               |
| `.gcloudignore`                           | small app-only Cloud Build upload                                                            |
| `.gcloudignore.engine`                    | engine-base build context                                                                    |
| `scripts/check-parity.py`                 | local/remote parity smoke test                                                               |
| `tests/test_web.py`                       | web API tests                                                                                |
| `tests/test_auth.py`                      | token auth and rate-limit tests                                                              |
| `app/src/content/docs/docs/handover.md`   | durable handover                                                                             |
| `docs/HANDOVER.html`                      | HTML mirror                                                                                  |
| `docs/BACKLOG-int.md`                     | execution detail for W01–W26                                                                 |
| `workbench/ornament-board.html`           | visual board: 85 plates, 26 work, 11 decisions                                               |
| `workbench/fleur-studies.html`            | subpage: the twenty fleur studies, P01–P20                                                   |
| `scripts/board/`                          | board generator, template, extractors and README                                             |
| `next-fhandoff-int.md`                    | two-line focused pointer                                                                     |
| `archive/notes/FLOWERS-int.md`            | the four-stem flowers sheet: mm units, Euler flowers, JSON/Node split, stem library          |
| `scripts/stems_print.py` · `.mjs`         | flowers geometry → JSON, then the SVG renderer                                               |
| `workbench/flowers.html`                  | the four-stem flower print sheet (8.5 × 11, mm)                                              |
| `workbench/stem-library.html`             | 177 labelled stems: S01–S109, S118–S157, S166–S167; SM1–SM26                                 |
| `TODO.md`                                 | focused checklist: heart-forms link/test and clothoid-cut regression                         |
| `goals.md`                                | the long arc: plant-forms → ornament-forms; offsets, endings, lattice growth marks, branches |
| `workbench/lac-parallel.html`             | evolute → parallel offsets sandbox (LAC and classical families)                              |
| `workbench/lac-parallel.js`               | the family/evolute/offset geometry                                                           |
| `scripts/stem_library.py`                 | the stem-library generator                                                                   |
| `.opencode/commands/fhandoff.md`          | write the focused handoff                                                                    |
| `.opencode/commands/fhandon.md`           | resume from it                                                                               |
| `~/.config/opencode/commands/focus.md`    | global: move session here, show focus                                                        |

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python -m unittest discover tests
.venv/bin/python web/server.py
# with the local server up and the remote reachable:
.venv/bin/python scripts/check-parity.py
```

```sh
# engine base: only when vendor/, csrc/, or scripts/build-native.sh changes
gcloud builds submit --config cloudbuild.engine.yaml \
  --ignore-file=.gcloudignore.engine .

# app: every UI/Python change (thin upload, no C++ compile)
gcloud run deploy clothoid-web --source . --region us-central1 \
  --allow-unauthenticated --memory 512Mi --cpu 1 --concurrency 2 \
  --min-instances 0 --max-instances 1 --timeout 60 --port 8080 \
  --set-env-vars HOST=0.0.0.0 --quiet
```

## 2026-11-04 — names for the two routes

- **turn-exact** — `pythagorean-spiral/`: exact rational turns and nodes, rational
  miter rails; the drawn cubics are fitted (~1.4%).
- **Euclid family chains** — `curve_lab/pyth_chain.py`: tangents taken from a
  fixed-`n` family of Euclid's formula; integer nodes and control points at
  scale 1; the turns are C1-fitted and the rails are floating point.

Neither name claims a role: either route can be a stem, a spine or a chain.
`Euclid families` alone means the triple families (the field plot); the route is
`Euclid family chains`.

## 2026-11-04 — the chain's exponent is −4/3

`κ ∝ s^p` is the generalised Euler-spiral family (p = 1 clothoid, 0 circle,
−1 log spiral). The n=1 chain is not a power law at a finite band, but the
fitted p drifts to **−4/3**: −0.835 (m ≤ 6) → −1.222 (25) → −1.305 (100) →
−1.325 (400). The algebra gives it: θ ≈ 2n/m, dθ/dm ≈ −2n/m², s ∝ m³, so
κ ∝ s^(−4/3); n only scales the constant. It is a member of the family, not a
new species. Fig. Y on `workbench/pythagorean-chain-editor.html`.

## 2026-11-05 — three explorations opened

- **Log spiral** (`workbench/log-spiral.html`): a constant-width parallel is **not**
  a log spiral — the tangent-to-radius spread grows with d/r (0.21° at 0.02, 2.6°
  at 0.2). What is exact: scaling (width ∝ r, a self-similar taper) and the
  evolute (spread 0.000000°).
- **p-triple plane** (`workbench/pyth-plane.html`): in (m,n), a and b levels are
  hyperbolae whose integer points are factorisations; vertex curvature radius is
  √a. In (a,b), fixed m is a parabola opening sideways. The involute of a
  parabola's evolute is exactly its parallel family (error 2e-15) — and those
  parallels are not parabolas (fit residual ~21% of d).
- **Multi-grid** (`workbench/multi-grid.html`): parts may sit on different grids;
  the composite is the lcm (1, 1/5, 1/25 → 25). Per-span grids cost 5^k
  (15,625 at six spans, 244M at twelve).

## 2026-11-05 — the exact taper, and the log-spiral width corrected

- `curve_lab/taper.py`: the partner of `r = a e^(bθ)` is `k·P(θ+φ*)` — rotated as
  well as scaled; width `= ω(k,b)·r`. `tests/test_taper.py` guards ratio
  constancy (1e-9), the partner's being a log spiral, and the constant-offset
  drift.
- `workbench/tapered-stem.html`: rails ×1 and ×1.12, asymmetry **5.25%**,
  terminal seam **2.63%** of the offset. Exact rails, not offsets.
- Correction: the first log-spiral page used the far normal intersection
  (1.60·r); the nearest distance is **0.3409·r**. Fixed and tested.

## 2026-11-05 — the showcase, the catalogue rule, the meter

- `workbench/showcase.html`: 18 families, 55 numbered panels plus an unnumbered
  ray fan; every figure links to `showcase-notes.html` (its own section). The
  top of the page is the structure: exact parallels (log spiral, circle
  involute, the string construction), smooth Euler chains, the integer spine
  drawn as ink with a cut and a branch, LAC ribbons.
- `workbench/curves-all.html`: 25 named curves from `generators.NAMED` and 15
  hearts from `heart_forms.FORMS`, rendered by the repo's own code — the answer
  to the four invented silhouettes that had been standing in for them.
- `scripts/ctx.py`: context meter (`input + cache.read` against the 1M window),
  a tally in `state/sessions.jsonl`, and `--watch` that beeps at 70% and 85%.
  Duration and turns are reported, not judged.
- `recheck` now 21/21, including "every named curve and heart is rendered from
  its own table" — the check that makes the enumeration rule enforceable.

**Local:** 200 on :8003. **Remote:** no `.run.app` URL is recorded anywhere in
the docs, so remote status is **not known** — carried, and a gap worth closing.
**Tests:** 44 modules green, last run 2026-11-05 (this session). **Git:** clean
at the commit below.

**Next move:** the graded table has 23 PASS curves; three are drawn nowhere —
the 3-4-5 Pythagorean spiral, the seagrass ending, the modulated-width study.
The hyperbola is the fourth gap (family 9 shows parabola and ellipse only).
Take the 3-4-5 spiral first: it is the exact spine and the signature result.

Tried and rejected: drawing catalogue pages from memory — produced a limaçon
labelled "bean" while the exact bean sat in `generators.NAMED`; replaced by
table-driven rendering and a failing check. A 90-minute session timer — the
store shows long sessions with the _lowest_ error rate (0.12 vs 0.47 per 100
turns), so duration is reported, not judged. (2026-11-05)

## 2026-11-05 — the 3-4-5 exact spine on the showcase

- `workbench/showcase.html` has family **20 · 3-4-5 exact spine** (ids
  `fig-19a`–`19c`, because the page's renumbering runs after the build):
  19a the 10-chord chain with all 11 integer nodes marked and
  `1+2+3+4+5-5-4-3-2-1 = 0` printed; 19b the cumulative turn plot returning
  to 0 and exiting east; 19c the rational rotation `(4x-3y, 3x+4y)/5`.
- The chain is built from `pythagorean-spiral/` itself (`spiral.load()` →
  `Spiral(Triple(3,4,5), 1)`), not re-derived in the script. Closure asserts
  `coeff == 0` and an axis-aligned heading; `integer_form()` gives the 11
  integer nodes at ×5¹⁵ = 30,517,578,125. The scale is a choice, not a
  property — node denominators are powers of the hypotenuse (AUDIT §2).
- Guards: `tests/test_exploration_pages.py::test_the_345_spiral_panel` plus
  updated row/id counts (19 rows, 1 four-row, 61 figure ids). `recheck`
  still **21/21**. Full suite: **1 pre-existing failure**, unrelated to this
  action — `tests/test_plant_forms.py::test_page_has_the_proof` expects 6
  `<svg>` in `workbench/plant-forms.html`; HEAD already has 7.
- Screenshot for the operator (not read by the model):
  `/tmp/curve-lab-345-spiral.png` (1120×900 viewport).
- Reading-list gap found and fixed in `state/READING-int.md`: the showcase
  generator/notes/test and the `pythagorean-spiral` package modules were not
  named. Next session should load them from the new Tier 2 row rather than
  search.

## 2026-11-05 — the four graded gaps are closed

- `workbench/showcase.html` now draws all four: the 3-4-5 exact spine
  (family 20), the **seagrass ending** (8d, `plant.seagrass`), the
  **modulated-width study** (4d, rails from `scripts/modulated_width.py`) and
  the **hyperbola** (9d, two branches plus asymptotes). Families 4, 8 and 9
  became four-across rows.
- The pre-existing `test_plant_forms` failure is fixed: the page has one
  full-width proof figure plus six cards, so the guard now counts 7, not 6.
  **Full suite green: 336 tests, 1 skipped.**
- `scripts/check-web.mjs` was tried and is not usable in this session: it
  expects the docs on :8002 and the app on :8000, both down; it is about the
  pythagorean-spiral docs pages, not the workbench.
- Commits: `560f67b` (gaps), `67c5879` (tidy guard), admin follows.
- **Next:** the first ornament proof from `goals.md` — one fleur using the
  plant-form grammar. `TODO.md` says so; `/fhandoff` should carry it.

## 2026-11-05 — catalogue completion after the gaps

Three more families, so the layers that finish a stroke and the rest of the
named table are drawn rather than only described:

- **21 · Terminals** — caps (butt, point, arc, round), tapers (taper, bulb,
  cone) built by `curve_lab/terminals.terminal_spans`, and a plot of
  `terminal_extension` in half-widths.
- **22 · Fitted parallels** — Levien's `fit_chain` on one cubic: fitted vs
  dense exact offset with the max error printed (1.8e-3 at tol 5e-3), a large
  offset with its cusp interval flagged, and error against tolerance. Always
  labelled fitted, never exact.
- **23 · The rest of the named table** — Tschirnhausen, bicorn and the nodal
  cubic, sampled from `generators.NAMED` via `homog_point`, not redrawn from
  memory.
- Page text now says panels run `a–d`. `todo.html` carries its hub bar.
- **Full suite green: 337 tests, 1 skipped. `recheck` 21/21.** Commits
  `dd3e84a`, `ad92e43`; admin follows.

## 2026-11-05 — the session clock is back

The operator restored the wall-clock timer that had been rejected as a session
limit. It is now a reporting device and a budget, not an error-rate argument:

- `scripts/timer.js` and `scripts/notify.js` copied from `ornaments/`; the
  `.timer.json` marker was already gitignored here. Start with
  `node scripts/timer.js 20m 60m "<label>"` in the background; `--check`
  reports elapsed/floor/cap; `--stop` clears it.
- Wired into `/focus` (global `~/.config/opencode/commands/focus.md`),
  `/fhandon` (step 0) and `/fhandoff` (report elapsed, then stop), and into
  `AGENTS.md` as a session-clock rule. `/fhandoff` now carries the wall clock
  beside the `ctx.py` numbers because they measure different things.
- Proved with a real start/check/stop (`0m elapsed`, marker cleared). No test
  suite entry: the tool is Node, guarded by the commands rather than unittest.
- **Stats:** start, floor, cap and stop now append JSON lines to
  `state/timers.jsonl` (override with `CURVE_LAB_TIMER_LOG` for scratch runs).
  `--tally` prints the last ten sessions and median/mean/total elapsed. The
  file is created empty here; the first real `/focus` or `/fhandon` writes the
  first record. `/fhandoff` runs check → stop → tally, pastes both numbers into
  the block, and commits the stats with the handoff.

## 2026-11-05 — the ornament proof track opened

The three named proofs in `TODO.md` are built, each from the module that owns
the geometry, each with its counts recomputed in the generator:

- **Fleur proof 01** (`workbench/fleur-proof.html`, `scripts/fleur_proof.py`):
  the grammar's 26 spans, rails at ±12.5, cone terminal R = 25 at the lance
  tip, a real branch off the band node with a seagrass ending, 16 integer
  nodes and two pyramid pairs.
- **Volute proof 01** (`workbench/volute-proof.html`): 33 chords on
  79-3120-3121, exact rational nodes, peak 765.8°, numeric rails at ±0.26 and
  a cone R = 0.52; seagrass branch off node 12.
- **Cruciform proof 01** (`workbench/cruciform-proof.html`): two `Junction`s
  (G1, r = 0.6, arc 0.9425, curvature step 1.667), two declared merges, seven
  `Section` stations, four cone terminals.
- **Ending fit pass** (`workbench/ending-fit.html`): all ten C sections from
  `euler_sections.SECTIONS` attached at 6 × offset; every one clears the rails
  by about the offset (min 0.50) and crosses only at the declared tip. The
  ending grades stand; no promotion.
- Guards: `tests/test_fleur_proof.py`, `test_volute_proof.py`,
  `test_cruciform_proof.py`, `test_ending_fit.py`; `scripts/check-proofs.mjs`
  is a Playwright layout gate for the four pages (4 × 3 viewports). `recheck`
  is now **25/25**. Full suite **349 tests, 1 skipped**.
- TODO review after the first proof: **no grade change**; the proofs exercise
  the ending/junction rules and do not add offset-table rows.
- Still open: the integer-lattice rule (grid-line crossings vs full integer
  points) and the modulated-width proof. Both are operator decisions/targets,
  not silently settled here.

## 2026-11-05 — the width track's proof, and the proof gate

- **Modulated width proof** (`workbench/modulated-width-proof.html`): the law
  w(u) = w0(1+64a u³(1−u)³) at a = 0.6, measured against a constant 2 × band.
  Ratio 1.600, seams exactly w0 at both ends, rail separation matches the law
  to 8.9e-16, 0.300 half-width deviation from the constant band, no rail
  self-intersection. This closes the Stage IV TODO item as a measurement, not
  a promotion.
- `scripts/check-proofs.mjs` is the layout gate for the five proof pages at
  1000/390/320 px; 15/15 pass. `recheck` **26/26**. Full suite **352 tests,
  1 skipped**.
- The clock is now also logging: `state/timers.jsonl` has the start/stop for
  this block, so the next `/fhandoff` can report wall time from data rather
  than memory. The 90-minute cap is still rejected; the clock is a budget, not
  an error-rate claim.

## 2026-11-05 — the grid page, and the grounding rule

- **`workbench/grid-explained.html`**: position and heading at every node are
  exact; the fraction is a **ruler** (52/25 = 52 ticks of a 1/25 ruler), not a
  drawing size; 1×62 and 2×31 sweep the same 90° with the same exact ruler; the
  grid is the **box**, not the path — a 270° chain is 79 × 79 with a 186-chord
  path, and the box stops growing after the vertical (90°) and horizontal
  (180°) turning points. 360° keeps the same box.
- The nuance: for a constant-radius circle the box is the **diameter** (the
  far side is −R); for an inward spiral the first turning points bound it; for
  an outward spiral the last turn sets it. "After vertical it curls in" is the
  inward case.
- **Grounding rule** added beside the three aspects: every design names a
  horizontal datum and a vertical element, visible or declared. Pages and
  recheck updated (32/32); the fleur, volute and cruciform state both.
- Full suite **369 tests, 1 skipped** at the last run; gate 21/21; recheck
  **32/32**.

## 2026-11-05 — the showcase is the catalogue

- `workbench/showcase.html` is now **476 panels in 165 rows of three**, with
  no four-across row. Seven table-driven families were added:
  25 named (`generators.NAMED`), 15 hearts (`heart_forms.FORMS`), 4 presets
  (`presets.PRESETS`), 4 conics, 10 Euler sections (`euler_sections.SECTIONS`),
  31 LAC spines (`workbench/spirals/lac.json`) and 316 integer cubics
  (`pyth_cubic.catalogue`).
- Every panel comes from its table; `scripts/showcase_catalogue.py` is the
  single list, and `showcase_notes.py` generates one note per panel from it.
- The duplicate hand-built named families were removed; the curated concept
  families remain. Tests require all 25 named `data-curve` keys and 476 unique
  ids; full suite **373 tests, 1 skipped**; recheck **32/32**.
- Page size 1.6 MB; the remaining large source is `stem-library` (177), not on
  the page.

## 2026-11-05 — flowers, French curves, leaves, C cubics

- Flowers family: **8e squircle of eight Euler spans** (45° each, fitted through
  endpoints and tangents) and **8f bicorn flower** (four quartic bicorns, 45°
  apart, eight cusps).
- New families: **French curves · 8** (three Euler spans each, curvature
  declared at the joins) and **Leaves · 8** (one section mirrored across its
  chord; the Euler span solved through two tangents is one of them).
- Integer **C** cubics: `case_c`/`catalogue_c` (P1=(a,b), P2=(2c−a,b)) — 316
  rows on `workbench/integer-cubic-catalogue.html`, separate from the S family.
- Showcase now **671 panels / 230 rows of three**. Cubic order is by
  control-polygon interior angle, shallow (88.7°) to sharp (46.3°).
- `c = 1000` is the hypotenuse limit: 158 primitive triples → 316 arm pairs.
  At c = 500: 80 triples / 160 curves, interior 46.8–88.2° (loses under 1°);
  at c = 200: 32 / 64, 48.0–87.0°.
- Full suite **378 tests, 1 skipped**; recheck **32/32**.

## 2026-11-05 — catalogue breadth, and the first W05 storey

- Showcase now **1010 panels / 345 rows of three**: added the whole 306-billow
  cloud and its six layers, the five drapery ribbons, the combined gallery
  (catenary, volute, violin, acanthus, fleur), the four primal grammars, and
  the 316 integer **C** cubics (by height) alongside the 316 S cubics.
- Flowers: 8e eight-Euler squircle, 8f four-bicorn flower. French curves (8),
  leaves (8), stems (177).
- **W05 storey 01, the monstrance** (`workbench/storey-monstrance.html`):
  baseline, foot, stem with rails, head, host, 24 p-triple rays, cross; grounded
  and naming its three aspects.
- **W05 storey 02, the pillar** (`workbench/storey-pillar.html`): plinth,
  torus, entasised shaft from two mirrored integer-controlled cubics (waist
  16.39 at y = 27.4 on a 15 → 9 taper), capital and an axis drawn as a ray.
  Width comes from the profile, so no parallel offset is claimed. **387 tests,
  1 skipped; recheck 34/34.**
- `c = 1000` = 158 primitive triples / 316 arm pairs. c = 500 gives 160 S
  curves and keeps the interior range within 1°; c = 200 gives 64.
- **382 tests, 1 skipped; recheck 33/33.** Context hit the 70% warning after
  this block (71.7%), so the hour was not filled: the next block should start
  from a fresh session.

## Current truth — 2026-11-06

- **Previous action landed:** W05 storey 02, the pillar; and the session went on
  to the showcase dot work. The pillar still holds (`workbench/storey-pillar.html`,
  `tests/test_storey_pillar.py`).
- **Local:** 200 on `:8003` (checked). **Remote:** no `.run.app` URL recorded;
  status unknown (carried 2026-11-05).
- **Tests:** 390, 1 skipped — run this session after the last code change.
  **recheck 35/35.**
- **Git:** clean at `73199e8`. Showcase **393 panels · 4.9 MB**; 37 sections,
  numbers unique and sequential.
- **Dots:** one finder, `scripts/dot_chain.dot_finder` — even spacing, both
  ends of every open curve, no duplicates. Audited on the built page:
  **13,409 dots, 0 off the ink, 0 unmarked open ends.** The 24-mark cap is a
  checkbox on the showcase, off by default.
- **Dot solver:** `workbench/dot-solver.html` + `scripts/check-dots.py`, 6/6
  cases. Image exception scoped to that sub-focus in `AGENTS.md`.
- **Integer cubics:** hits are the p-triangle joins; the q³ ladder (3/3/5/5/9/11/29)
  is on the catalogue page, with a 1× / 125× pair showing 3 → 9.
- **Risks:** 13a's sharpest step is still the p-triple turn at a node — its fix
  is the spine's arcs, not a spline; the board lightbox grid is in page units,
  not design units; the chord is fitted, not lattice-built, so a dot is a
  projected join rather than an exact integer point.
- **Current state (2026-11-08, handoff):** local server **200**; remote not
  probed (no deploy this session — carried 2026-11-06). Tests: full suite
  **72 modules OK**, 1 skipped, run this session after the last code change;
  **recheck 46/46**. Git: clean before the handoff commits, branch level with
  origin after the push; showcase **500 figures, 179 rows**; notes page ~11 MB
  because every note now carries its figure's SVG. The elastica start-point fix
  (κ = 0, not κ = m) is committed as `c7ec892`.
- **Next move:** build the sequence-curve family (see `TODO.md`): segment
  lengths from factorials and triangular sums with right-angle turns, and the
  symmetric closure schedule. Not started: context hit 72% when it was asked.
- **Tried and rejected:** starting the elastica at κ = m — κ′ = 0 there, so the
  integrator never leaves the turning point and the "curve" is a circle; start
  at the inflection. (2026-11-08)
- **Context:** 72.2% of 1M, 321 active min, 490 turns, WARN; timer cleared at
  the cap (this session's record: 60.01m, cap, 2026-11-07 01:35). Tally: 9
  sessions, median 52.6m, mean 45.0m, total 404.7m. Wall clock beyond the cap:
  the clock is a budget, not a quota; the work stopped on the context rule.
- **Panels refined (2026-11-08):** elastica now m = 2.2, 3.0, 3.8 (the m = 1.2
  member was a circle and is gone); the sinusoidal circle (n = 1) moved to the
  notes as the family's definition; the n = −½ parabola is drawn on a finite
  arc (0.55 of its range) so it no longer reads as a line; the quintic Hermite
  panel is now an S with varied tangents and accelerations, still G2. 500
  figures, 179 rows.
- **Families split, SVGs in notes, c423 G2 (2026-11-08):** the six families are
  now six sections, one curve per figure (19 panels; showcase 501 figures,
  180 rows). Every note now carries its figure's SVG inline, so a panel can be
  copied straight into Inkscape/Glyphs (notes page ~11 MB). c423 is the
  yin-yang rebuilt as four quintic Hermite spans, G2 at the three interior
  knots. GitHub: repo renamed **curve-lab**, remote over SSH/443 with a
  repo-scoped deploy key; AGENTS.md now says commit per action, push at every
  handoff, leave CI green.
- **Offsets by name (2026-11-07):** companions on **8e** (the squircle-of-eight
  Eulers, as one composite pair: 2 paths) and on the cusped/closed stem cards
  **c119, c120, c122, c126–135, c138, c140, c141, c143, c146** (per piece: 4–16
  paths each). The two-arc terminal is `curve_lab/plant.py::cone_terminal`
  (R = 2×offset, tip at √3·offset) — the next thing to work with.
- **Unresolved audit (2026-11-07):** swept HANDOFF/TASKS/BACKBURNER/goals. Added
  to `state/UNRESOLVED-int.md`: Stage III's four serif outlines (not wired), the
  uncertain combined curves, BACKBURNER B02 (Euler spiral → cubic fit), spiro
  as a G2 alternative, the ambiguity in "full cubic catalogue" (316/632 exist),
  and the canonical fleur (a form, not a curve). Features excluded on purpose.
- **All-of-it pass (2026-11-07):** kappa in NAMED; biarcs page (equal-radius,
  G1, R = √2−1); **Drawn pairs · 2** (Lissajous, yin-yang); qAC + discrete LAC
  page (c = 0 check 5e-5); Beta-splines written up in `app/src/content/docs/docs/junction.md` as a
  join option, not built. `state/UNRESOLVED-int.md` holds σ/τ, quartic
  Catmull–Rom and propeller for the operator's links. 482 figures; recheck
  45/45; 71 modules.
- **Research pass (2026-11-07):** kappa curve added to NAMED (29 named, 27
  exact; milestone scale 6.7e9 — exact but a ten-digit grid); Lissajous and the
  yin-yang boundary added as **Drawn pairs · 2**; `state/UNRESOLVED-int.md`
  holds σ-curve, τ-curve, quartic Catmull–Rom and propeller curve, waiting on
  the operator's links.
- **Arches and pillars (2026-11-07):** `workbench/arches-pillars.html`. One
  section mirrored about the centreline: if the halves meet inward it is an
  arch, if they branch outward it is a capital. Eight showcase sections,
  placed both ways and measured: three arches (cycloid 3.9° off vertical,
  astroid 8.5°, integer cubic 16.2°) and three capitals (squircle 11.6°,
  Euler steep 14.1°, log spiral 49.0°); two fit neither. Goals updated with
  the architectural branch; the next step is a whole bay.
- **Pell d, and constant width (2026-11-07):** `pell.py` now carries d = 2, 3,
  5, 6 (squares excluded). `reuleaux.py` adds the Reuleaux triangle three ways:
  exact 60° arcs (width 1), Bézier handles at 60° (radial error 2.4e-5), and the
  Pell 13/15 copy (closure gap 5.6e-4) — the demonstration that √3 is not a
  p-triple angle. recheck **39/39**.
- **Page structure (2026-11-07):** section 19's three spine panels, the reach
  chart (20c) and the fit-error chart (21c) moved to the notes page, where they
  render as illustrations with no back-link; the 19 text stays as the intro
  note. Composition and Primal moved to the end, before Rays. Showcase now 460
  figures, 163 rows.
- **Gen-Arch (2026-11-06/07):** `workbench/gen-arch.html` and a showcase family.
  Gen-Arch is r = a + b·φ^(1/c): c = −2 lituus, −1 hyperbolic, 1 Archimedean,
  2 Fermat. The radial of a LA curve is Gen-Arch with c = α − 1 (Salvi 2026),
  measured to 2e-16 on α = −2, −1, 2, 3. Three dials, now kept apart:
  α = LCH slope (κ ∝ s^(−1/α)), repo **p = −1/α**, c = α − 1 = −1/p − 1.
  **Correction:** C70's `p = 3` is α = −1/3, not α = 3; the stem cuts are
  relabelled `p = …`, never `α`. 465 showcase figures; recheck **38/38**.
- **Two figures (2026-11-06):** `workbench/discrete-clothoid.html` — equal chords,
  turns Δθ_k ∝ k quantised to p-triple angles; fitted exponent **1.001**, max
  error **0.31°** against a **1.35°** ladder gap; rational nodes at a 44-digit
  scale. `workbench/pyth-plane.html` — new **Fig. P4**: the evolute of y = x² is
  (−4t³, 3t² + ½), i.e. 27x² = 16(y − ½)³, with integer-t points; the copied
  27x² = 4(y − 2)³ is a different semicubical. recheck **37/37**.
- **Pell / √2 (2026-11-06):** `workbench/pell.html` — x² − 2y² = 1, the
  doubling law (x,y) → (x²+2y², 2xy), 3/2 → 17/12 → 577/408, and the addition
  law giving 99/70 from (3,2)·(17,12). Error is exactly 1/(2√2 y²); the page
  plots it log–log against the law. `scripts/pell.py`, `tests/test_pell.py`;
  recheck now **36/36**. The hub has a showcase link at the top.
- **Inventory, not sampler (2026-11-06):** the showcase gained a family of the
  cuts a stem is actually taken from — half a parabola, one hyperbola wing,
  **every one of the 31 recovered LAC spines cut at 90° and 130° of turn**
  (62 panels), and two Euler S spans (+30°→−30°, and at the 3/4 slope). 66
  panels; turns measured on the polylines: LAC 90.3–90.7° and 130.5–131.5°,
  S join 30.0° / peak 37.5° / end −29.6°. Showcase now 461 figures. The notes
  page carries a standalone explanation ("fig-spine-345") with no back-link,
  so notes can be prose as well as one-per-figure. Still missing from the
  inventory: the integer-lattice conics with Pythagorean slopes (pyth-plane),
  and the Pell page is queued.
- **Curve census (2026-11-06):** `semicubical` (Neile's parabola, y² = x³, the
  evolute of a parabola) is now in `NAMED` — 26 named, 24 exact, scales (3, 27)
  — so it also gained a stem card (178) and two showcase figures (395 total).
  Hit totals moved with it: 126 → 927. `tests/test_curve_census.py` now
  declares every curve outside `NAMED` (transcendental, conics, hearts) with
  its home and reason, so none can sit silently outside again.
- **Next move:** offsets / complementary side curves either side of every
  single-curve example — **done 2026-11-06**: `panel()` draws ±5% companions on
  every curve example (308 panels, 692 companion paths), one pair per drawn
  piece, and labels the rule (`fitted` 293, `exact` 13, `not an offset` 2). A
  curve is one curve even in pieces: hyperbola branches, lemniscate loops, cusp
  splits, and the Conversions ideal + quantised pair all qualify. Exempt: the
  three charts (3c, 19b, 20c) and the Rays panel. Reference: displayed Fig. 1a =
  key `0a`, the log spiral. The rule has its own line at y−32 so captions are
  not truncated. Test:
  `test_every_single_curve_panel_carries_companions`; `hub.py` must follow
  `showcase.py` or the page loses its bar (recheck 34/35).
- **Tried and rejected:** 3-4-5 turns for 13a at display scale — 36.87° reads as
  a kink; the 4.41° triple on the 3125 ladder is used instead. (2026-11-06)
- **Tried and rejected:** projecting dots off arbitrary grid crossings — the
  spacing was irregular by construction and left bare stretches. (2026-11-06)
- **Context:** 530k of 1M, 282 active min, 490 turns, ok; clock 106.4 min on
  the last record, tally median 35.9, mean 43.1, total 344.7 over 8.

## G3 work — 2026-11-08, updated 2026-11-09

The G3 showcase is now cubic-only: `workbench/g3-showcase.html` carries five
four-point spans per curve (the quintic G3 representation collapsed to cubics),
which is what Inkscape and the glyph pipeline need. The original quintic page
is preserved as `workbench/quintic-showcase.html`, titled “Quintic Béziers
every join G3”. The catalogue and the extend-and-cut page are unchanged and
still use the quintic conveyor; the cubic page is the glyph-facing view.

`workbench/g3-showcase.html` now uses quintic Bézier spans; every join is
measured G3 (position, tangent, curvature, curvature-rate). The bell is the
five-span interpolation the four-cubic attempt could not make G3. The cubic
curves collapse to cubics, carried as elevated quintics; the lattice cubic is
integer at ×6250. `workbench/g3-catalogue.html` attempts 232 candidates: the 29 named
curves, 24 heart forms, 21 integer cubics, 4 presets, 4 primals, 31 LAC spines,
90 Stage II spines and 19 other families. 160 are admitted (the circle is admitted but left to the notes page),
35 rejected with measured reasons (cusp, singular, or over 5% of the curve size). The curvature-rate formula was
corrected to `cross(r', r''')`; the old extra term is gone.

Next: fit the sampled hearts/squircle through a smooth polyline; then bring the
45° integer frame from the early bell notes onto the quintic bell and search for
integer points on the quintic controls. The extend-and-cut terminal is built:
`workbench/g3-cut.html` fits past a station, splits the span, keeps the left
chain and reports the cut deviation and G3 defect.

## 2026-11-09 — sequence curves landed; G3 catalogue at 166/232

- `workbench/sequence-curves.html`: five right-angle panels — factorials
  (4!…1!), triangular sums (T₄…T₁), the symmetric closure for n=4 and n=6, and
  the factorial closure. Every vertex is an integer.
- The closure `1,2,…,n,−n,…,−1` returns to the origin exactly: the return
  repeats each chord in reverse with the opposite sign, so the displacement
  cancels pairwise. `scripts/sequence_curves.py`,
  `tests/test_sequence_curves.py`, recheck 51/51.
- G3 status: the catalogue admits **166 of 232 (71.6%)**; target 186. The
  astroid is admitted as four smooth arcs, and the cubic showcase has cusp and
  deviation sections at the bottom. The remaining failures are 66: cusp/singular
  arcs still unsplit, and deviation over 5%.
- **Local:** 200 on `:8003`. **Remote:** unknown — only the placeholder
  `<your-service>.run.app` is recorded. **Tests:** 493 pass, 1 skipped
  (2026-11-09). **Git:** action committed; handoff commits follow.
- **Next move:** raise the G3 catalogue to the 80% target, 186 of 232, by
  splitting the remaining cusp/singular curves into smooth arcs and tightening
  the deviation cases, without relaxing the body-join gate.

Tried and rejected: the plain square-turn `1..n,-n..-1` schedule for general n
— only n=3 and n=4 close, so the page uses the signed reverse-chord return
instead. Invented C2/Catmull–Rom comparison curves — not from the original
showcase, replaced by astroid/oids/hearts. The equal-aspect `Frame` on the
acceleration graph — collapsed a 0–1 x-range against ±7 y into a strip; fixed
with independent x/y scales. (2026-11-09)

## 2026-11-11 — PH gallery; PHH/PPH pinned to 2D

- **Previous action did not land.** The 2026-11-09 handoff targeted the G3
  catalogue at 186/232 (80%). It was not done; the next-fhandoff was stale.
  `recheck` now reports **154 admitted, 78 rejected** of 232. The focus has
  moved to PH; the G3 80% target is not current.
- `workbench/ph-families.html` is the nine-card static PH gallery, generated
  by `scripts/ph_families.py`. It now has a **Plain English** panel at the
  bottom and a test (`tests/test_ph_families.py`). The cubic card is still the
  C-shaped arc; the full nodal Tschirnhausen alpha is the next fix.
- **Definitions are 2D only**: PH = polynomial Pythagorean-hodograph curve;
  **PHH = PH Hermite** (PH quintic interpolant through two points with
  prescribed tangents); **PPH = piecewise PH** (PH spans joined with
  continuity). The spatial/helix reading is out.
- **The 116 count did not reproduce.** Current `\bPH\b`: 32 docs-only; 18 in
  `PH-INTEGER.md`/`INTEGER-CUBIC.md`/`FLOWERS-int.md`; 196 docs+scripts. The
  generated `app/src/content/docs/docs/ph-integer.md` was created at `b2e56cf` with 12 and never
  116. Reconcile the note's pattern/snapshot or mark it stale.
- **Local:** `:8003/health` returns **404** (server not serving that route or
  not up). **Remote:** Cloud Run unknown; no URL recorded. **GitHub:** `main`
  pushed to `561bbf8`; CI run `42972105138` was not confirmed green; the watch
  was abandoned. **Tests:** 542 pass, 1 skipped (run 2026-11-11 on the
  `561bbf8` tree; carried after commit). **Recheck:** 54/54 at `561bbf8`.
- **Next move:** complete the 2D PH/PHH/PPH examination in
  `workbench/ph-families.html`; see `next-fhandoff-int.md`.
- **Tried and rejected:** the G3 80% target — stale and not attempted in this
  session; current 154/232. The 116 PH count — not reproducible with `\bPH\b`;
  reconcile or mark stale. (2026-11-11)

## 2026-11-11 — the PH ladder page, PHH/PPH pinned

**The occurrence audit is settled.** The operator's 116 is reproducible as
`git grep -o -E '\bPH' HEAD -- '*.md' | wc -l` at commit `8f26aa7`: it is a
_prefix_ count (PH, PHH, PPH, PH-families). The exact token `\bPH\b` gives 90
over `*.md`, 32 over `docs/` (with the generated HTML twin) and 18 over
`docs/*.md`. The note is not stale; the pattern is now written on the page.

**`workbench/ph-families.html` rebuilt** by `scripts/ph_families.py`:
definitions of PH / PHH / PPH in one block (2D only); the audit; thirteen rungs
from the cubic to n = 8 plus the rational circle, each with more than one
example and all four quadrants; the full nodal Tschirnhausen alpha with the
C-segment marked; the integer scale/hit table at m = 4; a live explainer
(generators, grid m, quadrants, d, break PH) in
`workbench/ph-families-app.js`, whose BigInt scale is tested against
`generators.PHCurve.scale`; and the PHH/PPH panel.

**New geometry:** `curve_lab/ph_hermite.py`. PHH is the PH quintic through two
points with prescribed tangents — endpoint hit exactly by the quadratic in `b`,
`2b² + 3(a+c)b + (3a² + ac + 3c² − 15Δ) = 0`, with the declared speed rule
`|a| = |c| = √|Δ|`. PPH is the C² continuation: the next span's `a` is the
previous `c` and its `b` is set by the previous end slope, so the join is exact
by construction; the page reports |Δz|, |Δz′|, |Δz″|, |Δκ| all zero.

**Tests:** `tests/test_ph_hermite.py` (14) and `tests/test_ph_families_app.py`
(JS scale vs Python). Recheck carries the claim. Suite green; 55/55.

**Not built (on the page):** the general five-parameter PH quintic family, the
classical PHH magnitude rule, a general C² PPH solve (five conditions per join),
the PH quintic transition curve, rational PH beyond the circle, the general
n = 7/8 families, and anything in 3D.

## 2026-11-11 (later) — the page finished, the names corrected, iteration cut

**The page is complete.** `workbench/ph-families.html` carries Figs 1–16 (the
rungs, the integer cubic, the rational circle), 17–19 (the ladder), 20 (the live
figure), the m = 10 section (Figs 21–25, 27–35 — 154 milestones over the same
fourteen rungs), Fig. 26 (the six-span split), C6 and C61 (fitted rails) and H1
(PH–Hermite/PPH). Exports: `workbench/integer-curves.svg` and
`workbench/tschirnhausen-stem.svg`, every coordinate an integer, guarded by
`tests/test_ph_families.py`.

**Vocabulary, corrected against the literature.** The interpolant is
**PH–Hermite**, not PHH: in CAGD _PHH_ is the **PHH-Bézier** approximation of a
hyperbolic **H-Bézier**. **PPH** is Piecewise Pythagorean-Hodograph, as the
literature has it. The page quotes both sources and gives the construction per
degree: cubic `b = (−a ± √(3(4Δ − a²)))/2` (checked 1.8e-15), quintic
`2b² + 3(a+c)b + (3a² + ac + 3c² − 15Δ) = 0`. _Milestone_ is the word for
`t = k/m`; _station_ already means one-coordinate-integer in
`app/src/content/docs/docs/philosophy.md`, so it is not used for these.

**Numbers that can be quoted.** The alpha `18y² = x(x−6)²` has integer points
`(18k², ±6k(3k²−1))` plus the node `(6,0)` — four in `t ∈ [−4,4]`. At `h = 3`
its controls are integers and ten points fall in the same window. The showcase's
lattice marks are now only true integer points (699 of them, carrying
`data-x`/`data-y`, checked by `tests/test_exploration_pages.py`); the old
evenly spaced arc-length dots are gone.

**Iteration.** `scripts/test.py` runs one module per process: default set
86.6 s → 42.6 s, `--full` ~110 s → ~95 s, whose floor is `test_fleur_sets`
alone. `scripts/pagecache.py` skips a page whose inputs are unchanged:
ph-families 4.4 s → 0.23 s, showcase 67 s → 0.19 s, g3 pages 35 s → 0.47 s
(`--force` rebuilds; cache in `state/build-cache.json`, gitignored).

**Green at this commit:** suite 577 tests OK, 1 skipped (parallel runner,
2026-11-11); recheck 55/55 (2026-11-11); remote not checked (no deploy).

**Tried and rejected:** the per-import dependency walk in `pagecache.py` — 0.7 s
per call and it can still miss a dependency, so it was replaced by hashing
`curve_lab/` and `scripts/` whole; the ten-module SERIAL list in `test.py` —
it made the parallel run slower than serial, since only the two modules that
rewrite `stem-library.html` actually compete.

**Next:** the operator's alternative route to integer points on the Tschirnhausen
by Pythagorean-triangle construction. They asked for it eventually to live in
its own directory and said **not to set the directory up yet**, so the first step
is the rule in prose, not code.

**2026-11-11 — session clock retired.** The wall clock came out of the workflow:
the memory pressure behind it was Chrome, not OpenCode's context, so it measured
the wrong thing. `scripts/timer.js` and `scripts/notify.js` moved to
`legacy/timer/` (`ROOT` and the chime path fixed after the move; `--check` still
answers). `AGENTS.md`, `/fhandon` and `/fhandoff` no longer start or report a
clock. `state/timers.jsonl` stays as history. `scripts/ctx.py` is the only
measurement now. Superseded: the "Session timer" section of TODO.md, and the
elapsed/tally fields in earlier handoff blocks.

**2026-11-11 — integer-hit chain: verified, and the focus rules loosened.** The
discrete triangle chain is built and checked, in `tph_tri_chain/` and not in
`curve_lab/`: `chain.py` (exact Fractions), `glyph.py` (SVG in cells),
`sandbox.py` (page), `t1.js` (d3 figure), vendored d3 7.9.2, `RESULTS.md` and
`results.html`. Verified: the curve meets the integer lattice only at t in 3Z
plus the waist at t = ±√3; pitch is q³, or 4q³ when the step width's top number
is odd; at twelve triangles the pitch is 108 at t=4, 256 at t=3, 500 at 12/5;
every vertex is an integer point, and the curve misses by T³/(12N²).

Rules changed this session, all recorded in `legacy/agent-rules-retired.md`:
instructions accumulate (AGENTS.md); the handoff file is a default, not the
priority of record; "add no code until the rule is written" retired; "held / do
not wire in" retired; the image ban replaced by a 150 KB / 1000 px limit, and
verified by reading back a 93 KB PNG.

Recheck 55/55. The single failure found was `workbench/todo.html` missing its hub
bar after regeneration — re-run `scripts/todo.py` then `scripts/hub.py`, in that
order, whenever TODO.md changes. Tests: 577 OK, carried from earlier today; the
suite was not touched this session. Local probe: `/health` returned 404, not
investigated. Remote: not checked, and no Cloud Run URL is recorded here.

Tried and rejected: two raw half-chains concatenated for the glyph — the nose
lands 1/64 off and the tips disagree (+1536 against −1528), so the right half is
mirrored instead. Also rejected: named HTML entities in SVG (XML refuses them and
the image goes blank); 3125 as a grid at twelve triangles (it needs step width
2/5, so t = 24/5); decimals in tables (they hide whether a point is rational);
and a 156k context window (it is 1M).

**Scope, next few sessions: `tph_tri_chain/` only.** Nothing outside it is in
play — not W01–W04, not `curve_lab/`, not the quintic pass. The thread runs until
the comparison below is fair, one action per session:

1. Fig. T1 labels, so the figure can be read (the current block).
2. One source of truth: either retire `RESULTS.md` / `results.html` or convert
   them to exact fractions. Two documents that disagree is the failure mode.
3. The like-for-like table on the sandbox page: midpoint against straight joins,
   same triangle count, exact values, with the length comparison written as
   fractions and square roots rather than decimals.
4. Stop. At that point the method can be compared on its merits.

"Finished" for this thread means: one page, exact throughout, legible figure, and
an SVG export in integer cells that Inkscape opens without rescaling.

**2026-11-11 — Fig. T1 labels fixed (item 1 of the tph_tri_chain thread).**
`tph_tri_chain/t1.js` now puts each vertex label in a left or right column, runs
a one-dimensional spread per column (gap 2), and draws a leader line for a
displaced label (3 of 25). The two tips label inward, the nose labels right, and
A–D sit above their rings with a paper halo. The canvas is 980 × 820 at a
uniform 0.25 px per cell, with an in-figure title, both axis labels, and a
15 px two-row legend. Measured, not eyeballed: `node tph_tri_chain/audit_t1.mjs`
prints 25 labels, 0 label overlaps, 0 letter-vs-ring overlaps, 0 overlaps among
all 76 text boxes, 0 boxes outside the figure, and 25/25 vertex pairs matching
`chain.py`. `tph_tri_chain/out/t1.png` is 980 × 822, 85.5 KB. The operator has
not yet looked at it; the visual call is theirs. Next in the thread is item 2
(one source of truth for `RESULTS.md` / `results.html`).

**2026-11-11 — iteration gate slimmed.** `scripts/test.py --slim` runs ten
engine modules (model, piece, clearance, fillet, junction, section, grammar,
pyth_triples, pyth_cubic, todo) in 3.1 s with no page built; it is a smoke
gate, not the commit gate. `node tph_tri_chain/audit_t1.mjs` now falls back to
the page on disk when :8003 is down, so the T1 audit never needs the server.
The two together take 5.7 s: `.venv/bin/python scripts/test.py --slim && node
tph_tri_chain/audit_t1.mjs`. The default set (40 s) and `--full` are unchanged.

**2026-11-11 — the thread rotated to the algebraic orientation.** The operator
was right: the standard Tschirnhausen (and this repo's own alpha form
18y² = x(x−6)²) has the loop along x, and the PH form (t − t³/3, t²) stood it
up. `chain.py` now carries x = t², y = t − t³/3, so 9y² = x(x−3)² exactly; the
exact coordinate is now x (x′ = 2t is linear) and the drift is in y. The mirror
in `t1_block`, `glyph.py` and the audit is in y, not x. Every derived artefact
was regenerated: sandbox tables and prose, `RESULTS.md` / `results.html`,
`out/lattice-t3.svg` / `.csv`, `out/midpoint.svg` (Fig. T2 transposed: B is
"x is exact", C is "y drifts"), and `out/t1.png`. All ten memo checks in
`chain.py` pass, and `make_results.py` reports 0 failures. The audit prints 25
labels, 0 overlaps, 25/25 pairs against `chain.py`; `out/t1.png` is 729 × 982,
86.8 KB. The visual call on the rotated figures is the operator's.

**2026-11-11 — TQ(k) page built.** `workbench/ph-quintic-lattice.html`
(`scripts/ph_quintic_lattice.py`) carries the Tschirnhausen-type PH quintic:
primitive, polynomial, `w = k(t²−1) + i`, so `y` is a cubic and only `x` is
fifth-degree. The hit period is periodic mod 15 — `15|k` gives every integer t
at scale 5, `3|k` gives 5ℤ at scale 5, `5|k` gives 3ℤ at scale 15, neither gives
15ℤ at scale 15 — so there is no ceiling on k, only k² growth in the control
numbers. TQ(15) is the headline (every integer t; controls 0…595 at scale 5;
arc 121 at t=1, 123005 at t=5); TQ(3) is the small-controls member (hits at
5ℤ). Every unit piece, reparametrised, is a quintic Bézier with integer
controls at scale 5, so the cuts are exact and the lengths are rational.
`tests/test_ph_quintic_lattice.py` (8 tests) checks the identity, the periods,
the piece controls, the lengths and the degree-5 chain grid (442,368, drift 31).
The page is in the manifest (80 pages) and links to `ph-families.html` and the
tph_tri_chain sandbox. Suite 84 modules, green; the page figure has 0 text
overlaps and 0 boxes outside its 940×500 viewBox.

**2026-11-11 — TQ page: six figures, k = 75, and one persistent headless Chrome.**
`workbench/ph-quintic-lattice.html` now carries six figures: the family
(TQ(3)/TQ(15)/TQ(75) side by side), TQ(75) in all four quadrants, the zoom on
the S and the inflection at (0,0), the three cut pieces, the grid-cost bars
(256 vs 442,368 vs 5, log), and x(t)/y(t) with the stops. k = 75 is the
headline: every integer t, grid 5, first piece controls (0, 5624, 11248, 14997,
14996, 14995) / (0, −150, −300, −425, −500, −500), arc 3001 at t = 1 and
3,075,005 at t = 5. The member table now says "every integer t / every 3rd /
every 5th / every 15th", counts the hits in t = 0…5, and drops the ℤ notation.
Browser work now attaches to one persistent headless shell on :9223
(`chrome-headless-shell`, no window, no Dock icon); `audit_t1.mjs` connects
over CDP and never launches a second Chrome. All six figures: 0 text overlaps,
0 boxes outside the viewBox. 8 tests, slim suite green.

## 2026-11-13 — PH curves at degree 6 and 7 (septic sandbox)

The quintic theory is settled and unchanged. The new work lives in
`workbench/ph-septic-sandbox.html` (panels A-D, generated by
`scripts/ph_septic_sandbox.py` from `scripts/ph_septic_panels.js`):

- **A**: general degree-7 polynomial, 14 sliders.
- **B**: PH septic, eight speed numbers, curve and chord terms side by side,
  solver for right angles and closure, named curves (half-heart, flourish-a,
  flourish-b, lazy-s-2), save + paste + download JSON.
- **C**: G2 Hermite interpolation (two points, two tangents, two curvatures),
  Levenberg-Marquardt over the eight speeds, residual 0.0000.
- **D**: 40 sample curves from small integer speeds, two per row.

Exact machinery: `scripts/ph_quintic_metrics.py` (bend, pitch, inflection,
closest, diagnostics at any degree), `scripts/ph_quintic_hits.py` (stops, exact
gcd, near misses), `scripts/ph_math.js` (one copy of the page maths).

`lazy-s-2` is the simple-number classic so far: speed (2, -3, 3, 0.5) /
(2, -12, 12, -0.5), bend 1.736, pitch 70.

Open: the CI run from the last push (`gh run list -L 1`), and the six TODO
items under "PH curves at degree 6 and 7".

## 2026-11-13 (late) — sandbox layout, two-slider speeds

Landed and pushed: `2e71f09` fine + decade slider on every speed (the solver
could exceed ±16 and the display disagreed), `3089156` sliders stacked and
full-width with the buttons under the images, `77029a3` the t^k label beside the
input. Local server 200; `check-ph-page.mjs` green (7 readouts). Tests carried:
649 tests from the last full run, 2026-11-12 (no code under web/, curve_lab/,
tests/ changed since). CI: runs 43347946554 / 43348118205 were in flight at the
earlier handoff; the only known failure was the review-doc check importing
`markdown`, fixed in 70262d4 / 84ff0b7.

Tried and rejected: widening the sample search to [-3,3] exhaustively — 2.5M
candidates at ~64 ops each timed out; [-2,2] plus a random [-4,4] sweep is the
working recipe.

## 2026-11-13 (later) — gallery D promoted to named curves

`scripts/septic_curves.py` now carries twelve named curves: the four shaped by
hand (half-heart, flourish-a, flourish-b, lazy-s-2) plus eight promoted from
gallery D, one per measured signature — small-loop, tight-loop, shallow-turn,
narrow-arch, vertical-s, tight-hook, straight-start, long-sweep. Each keeps its
gallery speeds unchanged; `test_the_promoted_curves_keep_their_gallery_numbers`
pins every stored metric to its sample's.

`workbench/septic-curves.json` and `workbench/ph-septic-sandbox.html` were
regenerated and `scripts/hub.py` run. In the browser: 12 named buttons render,
clicking **tight-loop** loads its speeds and reads bend 2.082 / pitch 210 /
inflection 0.441 / closest 0.197, no page errors. `check-ph-page.mjs` prints OK
(7 readouts, 6 save buttons). Test module 9 tests OK; default suite 91 modules
green, exit 0. Committed locally; not pushed in this action.

Tried and rejected: naming the curves by eye from the panels — the selection
comes from measured signatures instead (self-crossings by segment test at 1200
samples; bend/pitch/inflection/closest from `ph_quintic_metrics`), so each name
states a number. Rejected "hairpin" for the 180° shallow turn: the word already
means a turned terminal in `app/src/content/docs/docs/philosophy.md`.

## 2026-11-13 (later still) — the sandbox box bug, and the classic curve

Two defects reported from use, both fixed and committed:

- **Typing ate the sign and the decimal point.** `input` fired on every
  keystroke, and `syncBCell` wrote the field back; a partial entry ("-", "0.")
  reads as empty in a number input, so `-1` became `1` and `79.301` became
  `301`. Now a field is never written back while it is the source, and empty or
  non-finite text is ignored. `check-ph-page.mjs` retypes the default speeds key
  by key and fails if anything moves — proved by running it against the old
  handler (FAIL: `-3 -> 3`, `0.3 -> 30`).
- **The boxes clipped long numbers.** Panel B's speed boxes are now
  `field-sizing: content` (min 96, max 176 px), the decade slider is a fixed
  64 px, and the fine slider keeps the rest; measured at 1200/900/390 px with
  `-14997.123456` typed: no clipping, panel B inside the page. Panel A is
  untouched; the page's pre-existing horizontal overflow at 900/390 (104/614 px)
  is unchanged and is panel A's, not this fix's.
- **The formula block now prints the eight speeds** as well as x(t)/y(t), since
  the boxes take the speed numbers and the polynomial is what is displayed.

**The classic curve is exactly PH.** Speeds x `(2, -5, 6, 0)`, y
`(4, -20, 20, -2)` reproduce `bend 3.011 | pitch 105 | inflection 0.505 |
closest 1.068`, degree 7 (x 7, y 6), and the position polynomial character for
character (controls integer at 105). The earlier paste (bend 30.134) is not PH:
its z' is not a perfect square (residual 0.111 at t^4..t^6), so no eight speeds
reproduce it; the nearest square root gives bend 29.857, pitch 1.05e14.

**Two curves pinned from the operator's pastes:** `integer-105` above, and
`integer-70` — x `(2, -3, 3, 3)`, y `(2, -12, 12, 1)`, bend 1.290, pitch 70
(controls integer at 70; 1.143 -> 80). Both are exact, not replicas.

**The chord box, reworked into a comparison.** The old single box listed seven
vectors with a numeric column and read badly. It is now two boxes beside the
plot, on one scale: **B1** chains the terms head to tail in two shapes (blue
quintic T0-T4, red septic-only T5-T6) and rings where the quintic ends; **B2**
is a signed bar chart — position on a common zero baseline, not angle and
radius, because a sign is read from side and size from length (Cleveland's
ranking: position beats length, length beats angle/area). Each term is two bars,
x in ink and y in brown, on rows t^1..t^7, with the septic-only rows t^6-t^7 on
a tint. A compass/rose version was drafted and dropped: it reads worse for
signed values once the terms stop being parallel.

The plot, B1 and B2 sit in one row at 1200 px (449/281/281), fold to two rows at
1000 and one at 700; the chord viewBox is 400x460 with 18/17 px text so it stays
readable at a third of the width. Measured at 1200/1000/700: 0 text overlaps,
0 text outside either box. The numbers are printed in a line under the row
(`#b-terms-values`), not stacked inside the figure.

**A live JSON box.** `#b-json` is a read-only textarea under the paste row that
always holds the current curve in the shape `workbench/septic-curves.json` and
the paste box both take: name, speedX, speedY, bend, pitch, inflection,
closest, degree. It carries the name of the clicked curve and falls back to
"curve" after a hand edit. Proved by cutting it into the paste box: "1 curve
loaded", same readout.

**The size slider is a magnitude.** It spanned -16..16, so a zero mantissa sat
exactly half way across, which read as "set to middle" when the value was
nothing. It now spans 0..10 (the mantissa's own range, so it no longer snaps on
release) and keeps the sign already in the box: zero is at the left end, and
dragging `-2` to 7 gives `-7`. Typing a minus still sets the sign.

`scripts/shot.mjs` takes an optional CSS selector as a seventh argument and
shoots just that element: `node scripts/shot.mjs <url> <out.png> 1040 900
viewport .trio` gives the three boxes in one 954x300, 30 KB image.

## 2026-11-13 — is the septic more productive than the quintic? Measured

Four deterministic experiments, no sweeps (about 12 solver runs total):

1. **Full closure is degenerate.** `bend = arc/|chord|`, so `|C| = 0` gives an
   infinite bend. Every exactly-closed septic the solver produced is a tight
   coil (bend 1e5-1e6), not a shape. The curves worth keeping sit at 20-33%
   openness (`H` 0.222, `G` 0.218, `loop-105` 0.240, `double-loop` 0.290,
   `integer-105` 0.332); `classic-30` at 0.033 gives bend 30. Closure is a dial,
   and the tidy step is what pulls the curve back into the usable band.
2. **The third degree is load-bearing.** Dropping `t^3` from the same numbers:
   `loop-105` 1 crossing -> 0, `G` 1 -> 0 (bend rises to 21.2), `H` stays 0,
   `double-loop` stays 1. The two extra knobs are what hold loops at moderate
   openness.
3. **Automated tidy is the fragile part.** Holding a target openness is one
   equation in two unknowns; snapping the rest to integers and solving moved the
   last coefficient by 0.3-1.3 and the pitch from 1e9 to 1e11. The hand tidy is
   doing real stabilising work.
4. **No new curves by symmetry.** Swap, mirror-x, mirror-y and point-reflection
   of the nine named curves produced no new two-crossing shape. `double-loop`
   came from the close walk, not from symmetry.

Verdict: the septic is the better _search space_ (loops survive), the cubic and
quintic the better _output space_ (degree 7 controls are not what Inkscape
wants). A "close to a chosen openness" dial is the one control that follows from
this; the plain close button stays as it is.

**2026-11-13 — the operator's method, and the low-pitch field.** The walk is:
put the speeds near 50, vary one or two, press `close chord` (or `close to …`),
then tidy. That is the process behind `H`, `G`, `Cap-C`, `cap-T`, `fish-1`,
`drop`, `drop-2`, `double-knot`, `heart-2`.

Every named curve now also carries a low-pitch form in
`workbench/septic-curves.json`: `speedXLow`, `speedYLow`, `pitchLow`,
`closestLow`. Scaling all eight speeds leaves bend and inflection untouched and
scales `closest`, so the same shape can sit on a coarser grid; the fields are
chosen by lowest pitch over a fixed set of terminating-decimal scales
(`scripts/septic_curves.py`, `SCALES`). It is a second field, never a
replacement: names such as `loop-105` and `integer-70` state the original pitch,
so replacing would make them false. **`half-heart` is exempt** — the heart is a
recognised figure and its decimals are the accepted statement of it.

Measured: 26 of 27 non-exempt curves can be written lower; the floors are 7, 14
and 21, set by the `1/(k+1)` factors, not by the speeds. Every low form was
checked to keep the parent's bend and inflection to 1e-6 and to carry the pitch
its stored numbers actually produce.

## 2026-11-13 — the nth sandbox: degree 11, fitted curves, a gallery

**Landed.** `workbench/ph-nth-sandbox.html` (part 1) and `workbench/ph-nth-sandbox-2.html`
(part 2), generated by `scripts/ph_nth_sandbox.py` and `ph_nth_sandbox2.py` from
`scripts/ph_nth_panels.js`. Part 1 carries exact curves; part 2 carries 80 showcase paths
fitted to degree-11 PH speeds (`scripts/ph_fit_showcase.py --write 80`), each with its
source path stored, so a cell opens original (left) against fitted (right).

Controls on both pages: close chord, close-to with an openness dial, lift a quintic, a
coarsest-grid button, character offsets (per-side strength, bow/S/taper profile, end
shear), a rational tail hook, arc terminals on either end, a -45 view, a JSON box, and
save/rename/delete/transfer with duplicate-name confirmation.

**What this session proved, measured.** The number on the page called _grid_ is the
integer scale `1/N` at which every position coefficient is an integer: integer speeds
always give `N | 27720 = lcm(1..11)`; at degree 13 the constant is `360360`; decimals
break the rule because `w` is squared. A hook stored as magnitude and angle is irrational
and blows the grid to 1e14; stored as a rational pair `(dx, dy)` it can even lower it.
Monomial speed coefficients are ill-conditioned: 0.1% on `t^3` moves the fitted curve 38%
of its size, so rounding the numbers cannot simplify a fitted curve.

**Local:** 200 on `:8003`. **Remote:** no `.run.app` URL recorded, not probed (carried
2026-11-13, no deploy this session). **Tests:** full suite 97 modules green, `recheck`
55/55 (2026-11-13). **Git:** `ea969b8`, clean apart from this block.

**Risks.** The 3-figure "simplified" column is not shape-preserving — it is evidence of
the conditioning problem, not a tool. Saved curves live in `localStorage`, so a different
browser sees only the seeds. Part 2's fits are labelled `fitted` with their rms; nothing
there is claimed exact.

**Next move:** part 3 at degree 13 (`SPEED_DEGREE = 6`, 14 speed boxes, position degree
13), the natural test for cursive `m / v / w / u`.

Tried and rejected: rounding monomial speeds to three figures — the curve moved by 0.02
to 208 times its size; a polar hook (magnitude and angle) — irrational, grid 3.5e14;
refitting at degree 3 as a "rough grade" — collapsed or diverged on the LAC curves.

**Context:** 72.9% of 1M, 331 active min, 557 turns, WARN — the session stopped
adding work at the warning, not at the cap.

## 2026-11-13 (night) — the ladder, the pair, and what the formula can carry

The sandbox grew from one rung to five, gained a second curve, and the curve
family was measured against the log-aesthetic law. Everything below is checked
by a script in the repo, not remembered.

**Built.** The degree ladder (`11, 13, 15, 17, 19` — 12 to 20 speed numbers) with
a slider and a sign flip on every number; the complementary curve in 40% grey
with its own sliders, a crossing count and marked meetings; placement as a 3x3
affine matrix per curve in the saved record (`curve-lab.double-knot/1`), plus a
`turn` rule about the spine's centre because a centroid-rotation matrix would be
wrong the moment the numbers change; a `t from` / `t to` window with no clamp; a
`place the end` Newton solve on the top pair; an inflection count against the
ceiling `2k - 1`; and the explanation panel (arithmetic ladder, product grid,
length triangles, which-box-does-what, start-heading compass, Fig. E1-E4).

**Tools.** `ph_crossings.py` (self and pair crossings), `ph_find.py` (random
search on the two counts, `--write` to `workbench/found-curves.json`, which the
gallery fetches), `ph_root_family.py` (letter strokes by root position),
`lac_generate.py` (exact LAC spines from `(p, turn)`), `lac_fit.py` (is this an
LAC?), `ph_carry.py` (can the PH formula carry a target curve?), `lac_rosettes.py`
and `node_curves.py`.

**Findings worth not losing.**

- Position degree is always odd (`2k + 1`), so **12, 14 and 16 cannot occur**.
- The grid ceiling is `lcm(1..d)`: 11 -> 27,720; **13 and 15 both 360,360**;
  17 -> 12,252,240; 19 -> 232,792,560. Degree 15 is the cheap rung above 11.
- **Symmetry comes from roots placed symmetrically about `t = 1/2`.** `wave3` is
  roots `1/6, 1/2, 5/6`; `wave5` adds `1/3, 2/3`. A random search never finds
  these; the root walk does, and it found 183 symmetric curves in one pass.
- **The involute is an LAC at `p = 2`, exactly**: `rho = t`, `s = t^2/2`, so
  `rho^2 = 2s`. The circle is `p = 0`, the Euler `p = -1`, the log spiral
  `p = 1` (self-similar: scale 2 came back as 2.0002 and a turn of 39.63 deg
  against the predicted `ln 2 = 39.72`).
- **The PH formula carries any smooth target; the degree is the accuracy dial.**
  At `k = 9`: involute 3e-5, catenary 0, Euler 0, log spiral 0 of the size.
  The LAC law is the specification, the PH formula the representation.
- **Node curves are not LACs** (residuals 0.06 to 0.78): rolling circles,
  lemniscates, piriform, roses, strophoid, trisectrix, the sandbox cusps. They are
  joins. Even the recovered involute plate (Stage II Fig. 14 spine 4) is drawn 3%
  off the ideal.
- **Crossings with the horizontal flip are 0 for symmetric curves.** The lace
  comes from rotated copies about the centroid: `wave3` crosses 20 times at 180
  deg, 19 at 90.
- Fitted transcendental curves have no grid: `1/18,018,000,000,000`. Shapes only.

**Bugs fixed, all found by cross-checking two implementations.** The pitch and
`curve_polynomials` dropped the y terms when the x row was shorter (pitch read 1
instead of 14); the vectorised crossing count paired segment _i_ with _i_ (8
where the drawing crosses 3); numpy was an undeclared dependency, now pinned in
`requirements.txt` and installed by CI; a `t from` of 0 piled 350 duplicate points
on the origin; a duplicated control block left two of every id.

**Risks.** Fitted curves are shapes, not exact PH curves, and their grids are
useless. The gallery thumbnail is 200x150, so a spiral reads as a thick line
there; judge on the main plot. Saved curves live in `localStorage`.

**Next move.** Write the notes-page section (specification vs representation, with
both tables), then decide whether the 183 symmetric-root curves beyond `wave3`
are worth a page: the best so far is `x [1,0,0,0] y [-4,33,-75,50]` at 12
meetings with its 180-degree copy.

**Context:** 62.5% of 1M, 359 active min, 528 turns, verdict ok. **Git:** `b0bb749`.

## 2026-11-13 (night, status at handoff)

**The previous action did not land, and should not.** `next-fhandoff-int.md` asked
for part 3 at degree 13 (`scripts/ph_nth_sandbox3.py`, 14 boxes). That work was
superseded in the session above by the **degree ladder**: rungs at 11, 13, 15, 17
and 19 inside the one page, so a separate part-3 page was never built and is not
wanted. The next handoff says so instead of repeating it.

**Current truth.**

- **Local:** 200 on `:8003` (probed 2026-11-13).
- **Remote:** no `.run.app` URL recorded; the probe returned 000. Carried from
  2026-11-13, no deploy this session.
- **Tests:** carried, 100 modules green from `scripts/test.py --full` on
  2026-11-13; `web/`, `curve_lab/`, `csrc/` and `tests/` are unchanged since HEAD,
  so nothing was re-run.
- **Claims:** `scripts/recheck.py` 55/55 on 2026-11-13, `state/ACHIEVEMENTS-int.md`
  unchanged.
- **Git:** clean after this block except `state/sessions.jsonl` (the ctx log).

Tried and rejected: a random search for knot-like curves over small-integer speed
rows (scripts/ph_similar.py, 1500 draws) — it found zero symmetric curves, because
symmetry comes from roots placed symmetrically about t = 1/2 and a random draw
almost never lands there; the root walk replaced it and found 183 in one pass. Also
rejected: judging every node curve by the LAC law — most are not LACs.

**Next move:** the notes-page section, specification versus representation, with
both tables.

## 2026-11-13 (session) — new curves from the symmetric root walk

**Landed.** `scripts/ph_root_search.py` walks every mirror-closed root set up to a
chosen speed degree and denominator, over symmetric x rows only (a constant and
`c·t(1−t)`), and measures each curve. Symmetry about `t = 1/2` is an exact equation
on the coefficients, so random small-integer rows never land on it (1,500 draws, 0
hits); choosing the roots and multiplying out makes it true by construction.

**At speed degree 5** (12 speed numbers, the degree-11 rung): 57 curves pass the
shape filter. `wave3` comes back at the top of the degree-3 walk with 20 meetings
at 180° and 19 at 90°, which is the hand-found number, so the walk is calibrated on
a known case before it is trusted on new ones.

**15 curves landed** in `workbench/found-curves.json` (the gallery fetches it at
load, so no rebuild): three laces at roots 1/8, 1/10 and 1/12 with three roots at
1/2, giving 8, 8 and 10 self-crossings and 16, 12 and 14 meetings with their
half-turn copies. That beats `knot-6`'s six crossings from a four-number row.
Best: `lace-1of8-3`, bend 1.39, grid 1/1155, 8 self-crossings. Names state the
construction, e.g. `wave-1of4-1of3-1` = pairs 1/4 and 1/3 plus one root at 1/2.

**Proved.** `tests/test_ph_root_search.py` (7): mirrored roots give `q(1−t) = ±q(t)`
exactly, `wave3` is exactly `72(t−1/6)(t−1/2)(t−5/6)`, three non-symmetric rows all
fail. `tests/test_ph_root_found.py` (6): every stored row rebuilds from its own
name, is symmetric in integers, and its bend/pitch/inflections match a fresh
measurement. Suite 98 modules green; `check-nth-page.mjs` OK (gallery of 71, the
lace loads its rows). Commit `9158204`, pushed, CI run `43557627848` green.

**Screenshots** for the operator: `$TMPDIR/lace-1of8-3.png`, `$TMPDIR/lace-1of12-3.png`
(407×334, 10 and 13 KB). Not read by the model.

Tried and rejected: naming by the smallest pair only — `wave-1of4-1-2` came out for
a row with two pairs, which the name denied; now every pair is in the name and the
test checks it. Appending without a guard against the existing seeds — `wave5`'s own
y row turned up as a find; `write_found` now skips a row proportional to a seed's.

**Next:** the same exhaustive walk at speed degree 7 (16 numbers, ~45 min of compute)
and degree 9; then the notes-page section still owed (specification vs representation).

## 2026-11-14 — mirror-safe tweaks, and the register that keeps them

**Built.** The experimental page replaces its complementary curve with a "Tweak
the primary curve, mirror kept" panel: a size box and one button per balanced
pattern. Measured at size 0.2, every pattern holds the mirror gap at 0.0000 at
both step 1 and step ½, and the primary curve redraws at once.

The patterns, as additions at the given powers: `x: t1,t2 = -1,+1`;
`x: t2..t4 = +1,-2,+1`; `x: t3..t6 = +1,-3,+3,-1`; `y: t1..t3 = -1,+3,-2`;
`y: t2..t5 = -1,+4,-5,+2`. The y row needs the three-number form because it reads
as its own negative from the far end. The operator's own `+0.1/-0.1` habit is the
first row.

**Two faults found by use, both fixed and guarded:** the multiply by
`1 + size(t - t²)` was trimming the top two powers, and those are exactly the
terms that balance the change — hence "it goes lopsided"; and undo crashed after
a tweak had grown the rung, because a restored row was shorter than the boxes.
Both now have browser checks in `scripts/check-nth-page.mjs`, register rows 14
and 15.

**Also landed:** `scripts/register.py` runs the whole register — the fast
fixed-fault checks plus the browser gate — starting the server itself and
reporting a could-not-run as a non-zero outcome, so a skip is never a pass. Its
first run found three defects, all fixed. The data format is
`curve-lab.curves/2`: terms carry their power, measured numbers are labelled, and
`workbench/found-curves.json` validates before it is written.

**Focus now:** making new curves with the tweak panel and adding them to the
front of the experimental page's found curves, which now sorts newest first.

## 2026-11-14 (session) — the sandbox, the register, and what the curves can do

**The previous action did not land.** `next-fhandoff-int.md` asked for the notes-page
section on specification vs representation (membership and carry tables). It was not
done; this session worked on the sandbox pages instead. The front matter of
`ph-nth-serif-notes.html` was not regenerated with those tables.

**Built.** The experimental sandbox now has: a flat-spot ruler whose numbers stack per
copy (click the number to add, shift-click to remove), an explicit `fill from the dots`,
a fraction size box, and a `Tweak the primary curve, mirror kept` panel with balanced
patterns for the x row (`t1,t2`; `t2..t4`; `t3..t6`) and the y row (`t1..t3 = -1,+3,-2`;
`t2..t5`), plus a multiply of both rows by `1 + size(t - t^2)`. Measured: every pattern
holds the mirror at 0.0000, and the sizes are binary-exact only — a size of 1/3 took the
grid from 3,465 to 8.7e13.

**Measured, and these are the numbers worth keeping.** Legs shorten by moving the outer
flat spots inward (88% → 42% → 12%), not by cutting `t`: these curves' crossings span
t 0.02 to 0.98, and the largest exact span below the whole curve is 0.879. Half powers
are a dial, not a field: 0 of 400 random half-power rows made a knot, but one term at
`t^1/2` took a curve from 6 crossings to 9. A share of the coefficient is the cheap
lever: 1/4 of the 16 pair took the grid 3,465 → 693. Base pairs whose magnitude is a
multiple of five (`15`, `20`, `30`) give grid 693.

**Data.** `workbench/found-curves.json` is `curve-lab.curves/2`: `name`, `terms` (power
beside each value), `measured`, `provenance`, and optionally `truncation`. 169 records,
67 of them truncated by arc length (20% off each end). Every stored bend and grid
re-derives from its own terms. Records now carry `step`, so a curve made at ½ reloads at
½; absent means whole powers.

**Register.** `scripts/register.py` runs the fast fixed-fault checks and the browser gate
as one command, starting the server itself; a could-not-run exits non-zero rather than
being counted a pass. 17 rows. Green at this commit.

**Local:** 200 on `:8003`. **Remote:** no `.run.app` URL recorded; not probed, no deploy
this session (carried 2026-11-13). **Tests:** `scripts/test.py` green at `8f168c3` — 101
modules, no failures (119.6 s). Two reds were carried in and fixed: `test_ph_root_found.py`
read `speedX`/`bend`/`pitch` after `workbench/found-curves.json` became
`curve-lab.curves/2` (172 errors), and the experimental page's gallery test demanded no
gallery on a page that has one. Both guards are reversed rather than deleted (register rows
19, 20). **Git:** `8f168c3`, not pushed (no internet this session).

**Risks, in the order they will bite.** (1) The drawing is coalesced into one animation
frame, so any test or script that clicks and then immediately reads the DOM sees the previous
frame — the gate needs a 120 ms settle, which is why it once reported the rails failing. That
is a behaviour change, not a bug, and it will look like a bug to whoever writes the next
check. (2) Pan and zoom move the viewBox only: 20 pans in 473 ms, and the polyline stays at
700 points, so zoom no longer raises sampling — the earlier "jagged at high zoom" fix is moot
and sampling cannot be raised by zooming. (3) Open, unfixed: the pan sliders are coarse (one
step is one model unit, and these curves are a few units across); thumbnails of browser-saved
curves cannot be reproduced headlessly because localStorage is invisible to a headless run;
the three knot-cutting controls are parked on `ph-nth-exp-notes.html` and the truncation
decision (fitter consumes it, or the field goes) is still open in `TODO.md`. (4) There is no
d3 on the sandbox pages — they write SVG by hand, and d3 is vendored only in `tph_tri_chain/`;
if "standard across the project" was a request rather than a question, that is a deliberate
refactor and its own action, not a one-line change.

**Next move:** start the Bézier fitting step on one stored curve, with the span plan and
the deviation measured rather than eyeballed.

Tried and rejected: cutting legs in `t` (window, arc-length cut, exact sub-span rebuild,
integer-hit cut) — the crossings span the curve, and a half-power row is not a polynomial
in `t`, so no span shorter than the whole holds the knot; the three controls are parked on
`ph-nth-exp-notes.html`. Also rejected: tweak sizes of 1/3 or 1/7 (binary-inexact, grid
explodes), and coefficient-wise multiplication by `t(1-t)` (must be a polynomial product,
otherwise the mirror breaks).

**Context:** the operator reports 77% used. `scripts/ctx.py --log` reports 2.7% for
session `ses_e230985b1ffe`, which is not this conversation's id (`ses_e27b9fc53ffe`), so
the meter is not tracking this session — carried as ambiguous rather than trusted.

## 2026-11-14, 847bb1e — the specification/representation section

The focused action came true. `scripts/ph_nth_serif_notes.py` now emits a
"Specification and representation" section at the top of
`workbench/ph-nth-serif-notes.html`, and it says the thing in words: the
log-aesthetic law says what the curve must be (a specification), the PH formula
says how it is drawn (a representation), and neither implies the other — the
Euler spiral and the log spiral meet the law and are not polynomial, so no degree
carries them exactly.

Table 1 is membership of the family (circle p = 0, Euler p = −1, log spiral p = 1,
involute p = 2), computed by `lac_fit.best_power`, the same function
`lac_fit.py --classics` prints. The circle's row reads 0.1 because the scan skips
0; the page says why. Table 2 is the degree-`k` PH carry at k = 3, 5, 7, 9,
computed by `ph_carry`. Neither table is typed in:
`test_the_carry_table_is_computed_not_typed` recomputes cells and the page must
match to five places. Figures 1 and 2 are now numbered inside the figure, and the
two tables are numbered with captions.

Register row 18: the reproduce checks on `ph-nth-sandbox.html` and
`ph-nth-sandbox-2.html` compared the build stamp, so they failed whenever the
minute rolled over — a red suite with nothing changed. Both now drop the stamp
line before comparing.

## 2026-11-14, ec4ae68 — the flat-spot ruler, doubled

The ruler read 0 to 1 across the box, so every fraction crowded into the left
half and 1/19 and 1/20 were 2.6 px apart. It now runs **0 to 1/2 across the
whole width**, with a **second strip under it from 1 to 1/2** that names the
mirrors — 18/19 sits directly under 1/19 at 10.53%, so a spot and its partner
line up. Denominators reach 20 and now include 17 and 19.

Labels pack by their own width over six rows, so all 64 keep their names; the
gap between 1/19 and 1/20 is 6.4 px on a 1030 px page (it was 2.6 px). Only the
lower strip places spots — the upper is a read-out. Four pages inline
`scripts/ph_nth_panels.js` and all four were regenerated (11th, 11th-2,
sandbox, sandbox-2, exp).

## 2026-11-14, 1e677c0 — seven families above the found curves

The experimental page now opens with the seven families the operator named:
one outer flat spot, its mirror and three copies at 1/2 — `1/15` to `1/9`. Each
is five spots, so a `t^5` row. A button writes the spots into the field and
presses the same "fill from the dots" the operator presses (at step 1, so six
numbers land in six boxes), then scrolls to the strip. A rule separates them from
the found gallery, which stays below for later.

Measured by clicking each one: bend 1.148, 1.192, 1.250, 1.328, 1.431, 1.571,
1.772 for 1/15, 1/14, 1/13, 1/12, 1/11, 1/10, 1/9; grids 1/154, 1/231, 1/1386,
1/77, 1/42, 1/693, 1/22.

The tweak panel was rebuilt the same day (`4aedfdb`): one dropdown of the five
patterns, four press-buttons (-5, -1, +1, +5), undo, and "widen the ink" at s = 1,
5, 13, 39. The share-of-the-pair dial is gone — inert on the families, and its
divisors do not divide the common pairs (25, 36). The total-change line clears on
a family load, a gallery load, a fill, a step change and a typed number.

Two faults fixed at `7609051`. The readout said "grid n/a: fractional powers" with
no fractional power in use: `recipeMetrics` fell back to the numeric path whenever
the step was not 1. A row whose half boxes are empty is folded back to whole powers
(and padded, or a constant x row cut the powers off the squared row) and measured
exactly; a real half-power term still reports n/a. And the gallery and the speed
grid used `1fr`, which floors at content width, so a long cell pushed the page past
the window and the found curves ran off the right edge — both are
`repeat(2, minmax(0, 1fr))` now, measured clean at 900–1280 px.

**Next move:** not set by this session; the operator runs `/fhandoff`. Both carried
reds are gone (rows 19 and 20) and the experimental page keeps its gallery by the
operator's call. The serif notes section landed at `847bb1e`.

## 2026-11-16, 1b8774e — handoff

**Did the previous action land? No.** The block of 2026-11-14 asked for the Bézier fitting
step and named `scripts/bezier_fit.py` and `tests/test_bezier_fit.py`; neither file exists.
The session that followed worked on the page instead, so the action is still open and is the
next move below, unchanged.

**Local:** 200 on `:8003`. **Remote:** `000` — no `.run.app` URL recorded, not probed
(carried 2026-11-13; nothing deployed this session). **Tests:** carried — 101 modules green
at `1b8774e`, the last full `scripts/test.py` run this session; nothing under `web/`,
`curve_lab/`, `csrc/` or `tests/` has changed since. **Register:** `tests.test_regressions`
green, run now (14 tests). **Git:** clean at `1b8774e` except this block.

**What changed this session.** Pages: the serif notes section (`847bb1e`); a second
symmetric ruler, fold-into-whole-powers so a whole-power row on a step of ½ reports its grid,
a gallery split into Symmetric/Asymmetric by a 1 % mirror test, `copy this one` for saved
records, a manual focus (`focus` in the record), and the "possible families" section
(`7ac5852`). Data: `curves/` holds ten curves, each `curve.json` + `notes.md`, with figures
drawn from the flat spots and y stretched by a printed factor. Review page:
`workbench/curve-figures.html` — ten rows, page view beside factored view, accept/reject,
decisions returned as JSON. **None of those decisions has been made yet.**

**Risks, in the order they will bite.** (1) The census families draw as slivers because
`p = 1` against `q` of 10⁸; that is the shape, not a renderer fault, and the fix is a
balanced family, not a picture. (2) The context meter is retired (AGENTS.md, 2026-11-16): its
share did not match the session, so no percentage is quoted here. (3) The drawing is
coalesced into one animation frame, so a test that clicks and reads the DOM needs a beat.
(4) `curves/*/figure.png` are withdrawn where the page draws a line; `figure-exact.png` is
the only picture for those.

**Next move:** start the Bézier fitting step — fit `wide-knot-x20` with cubic spans, print the
span count and the maximum deviation as a share of the curve's size, and do the same for two
more stored curves.

**Context:** meter retired 2026-11-16 and not quoted. `scripts/ctx.py --log` reports 394
active minutes and 558 turns for this session; those are reported, not judged.

Tried and rejected: rescaling the row to fix the drawing — dividing by its peak gave a
10^-15-wide curve (scaling `w` scales the curve by its square) and 1/sqrt(peak) still degraded
a curve that draws unscaled at peak 2.7e5; the cause is cancellation, and the factored form
was the answer. Tried and rejected: a size threshold as a predictor of which rows the page
miscounts — it did not pick out the five that failed.

## 2026-11-16, senior review of the codebase

Asked for as a review; recorded here so it is not carried in someone's head.

**Sizes, measured.** Engine (`curve_lab/`, `web/`) 7,862 lines. Generators (`scripts/`) 55,899.
Generated pages (`workbench/`) 53,967 lines across 95 pages. Tests 9,092 lines, 105 modules.
Commits 821. The engine is small; the generators are seven times its size and the HTML they write
is as large again. That ratio is the finding: the product is 95 generated pages written as Python
strings.

**What is genuinely good.** Exact arithmetic as a stated invariant, not an aspiration. A bug
register with a test per row (`state/REGRESSIONS-int.md`, 20 rows). Pages generated, never
hand-edited. Written memory that lets a session start in minutes. 105 test modules.

**Five things to fix, in value order.**

1. **The numeric core exists three times and disagrees with itself.** `pitch` lives in
   `ph_math.js`, `ph_quintic_metrics.py` and four scripts written this session. They agree in exact
   arithmetic and disagree in doubles: the page said grid 1/5,148 where the exact answer is 1/36,
   with identical rows. That divergence is the cause of most of 2026-11-16's confusion. One
   reference implementation, exact, exported for the page to consume.
2. **Three figure pipelines, created this session.** `curves/<slug>/figure.png` (page capture or
   exact drawing), `workbench/figures/*.png` (169 HUD captures), and `figure-exact.png`/`.svg`
   beside the first. One curve, one picture, one path, one script; the gallery reads that path.
3. **The ad-hoc verification should be a test.** `scripts/curve_png_all.mjs` compares the page's
   grid and bend with the record's for every curve. Nothing in `tests/` does, which is why a stale
   stash and a wrong step both reached the operator. That check belongs in the suite.
4. **Tests assert strings and counts, not behaviour.** The clean-up broke tests demanding more than
   100 records and a named curve's flat spots. Every literal count (60, 109, 169, 50 markers) is a
   test that will fail for the right reason eventually. Derive expectations from data; assert DOM
   structure rather than substrings.
5. **3,846 lines of `ph_nth_panels.js` inlined into 100 pages** — 384,600 duplicated lines, and the
   reason one edit dirties 100 pages and eight generators. Serve it as a static file, or accept
   that "one page, one generator" implies one copy of the engine and stop inlining.

**Smaller observations.** Files over 1,800 lines that are 80 % HTML (`g3_showcase.py`,
`ph_families.py`) want template files, which would give escaping (a curve name containing a quote
can break a page), highlighting and readable diffs. `ctx.py` is retired but still present; it
belongs in `legacy/`. `family-census.json` is 1.2 MB of derived data: committed, good, but say in
one line where it comes from and that the sweep takes twelve minutes. The register tracks faults,
not absences — it has no row for "nothing compares page numbers with record numbers".

**Advice for the next session:** not more features. One action — make the page consume exact
precomputed numbers, and add the test that compares them. That is the difference between a lab that
finds curves and a lab that trusts its own display.

## 2026-11-16 (end), handoff

**Did the previous action land? No.** The block still asks for the Bézier fitting step and names
`scripts/bezier_fit.py` and `tests/test_bezier_fit.py`; neither exists. Unchanged and still next.

**Local:** 200 on `:8003`. **Remote:** `000`, no `.run.app` URL recorded, not probed (carried
2026-11-13). **Tests:** carried — 101 modules green at `7ed8afb`, the last full `scripts/test.py` run
this session; nothing under `web/`, `curve_lab/`, `csrc/` or `tests/` changed since. **Register:**
green, run now. **Git:** `1795a8e`, plus this block and the two operator screenshots moved to
`docs/evidence/`.

**What changed since the review block.** The tweak explanation moved to the notes page (the panel
keeps a title and a link); the gallery gained star and up/down ordering with a JSON box; the
clean-up list from the operator was applied — 109 curves to `workbench/moved-curves.json` and
`workbench/moved-curves.html`, 60 left in `found-curves.json`, numbered Fig. 1 to 60 with 54
symmetric and 6 asymmetric.

**Risks, in the order they will bite.** (1) The numeric core still exists three times and the page's
own arithmetic disagrees with the exact answer on large rows — the review's first item, still open.
(2) Three figure pipelines exist. (3) The gallery's star order and moved list live in the browser
until the JSON comes back. (4) Tests still assert literal counts, so the next data change breaks
them for the right reason.

**Next move:** the Bézier fitting step, unchanged.

**Context:** meter retired 2026-11-16 and not quoted; `ctx.py` reports 560 active minutes, 723
turns, verdict WARN — reported, not judged. The session is long by choice.

Tried and rejected: rescaling the row to fix the drawing (10^-15 curve at 1/peak; 1/sqrt(peak)
degraded a curve that draws unscaled) — the cause was cancellation, the answer was the factored
form. Tried and rejected: a coefficient-size threshold as a predictor of which rows the page
miscounts — it did not pick out the five that failed. Tried and rejected: hiding moved curves at
load — the late re-render brought them back; the fix is to apply the archive inside every render.

## 2026-11-16 (final), handoff

**Did the previous action land? No.** `scripts/bezier_fit.py` still does not exist, so the Bézier
fitting step is unchanged and remains the next move.

**Local:** 200 on `:8003`. **Remote:** `000`, no `.run.app` URL recorded, not probed (carried
2026-11-13). **Tests:** carried — 101 modules green at `faf8546`, the last full run this session;
nothing under `web/`, `curve_lab/`, `csrc/` or `tests/` changed since. **Register:** green, run now.
**Reading list:** `scripts/reading_counts.py --check` passes; counts current. **Git:** clean at
`faf8546`.

**What changed since the review block.** The gallery gained star and up/down ordering with a JSON
box; the operator's clean-up was applied (109 curves to `workbench/moved-curves.json` and
`workbench/moved-curves.html`, 60 left, Fig. 1–60, 54 symmetric and 6 asymmetric); the tweak
explanation moved to the notes page; the reading list got a refresh script, a `/fhandoff` step and
three rows for this session's files; and the browser-only state now has one-press export
(`operator-list.json`: saved curves, moved list, star order), verified with seeded data.

**Risks, in the order they will bite.** (1) The numeric core still exists three times and the page's
arithmetic disagrees with the exact answer on large rows — the review's first item. (2) Three figure
pipelines exist. (3) Saved curves, the moved list and the star order live only in the browser until
`export everything` is pressed. (4) Tests still assert literal counts, so the next data change will
break them for the right reason.

**Next move:** the Bézier fitting step, unchanged.

**Context:** meter retired 2026-11-16 and not quoted; `ctx.py` reports the numbers above, verdict
WARN, session long by choice.

Tried and rejected: rescaling the row to fix the drawing (10^-15 curve at 1/peak; 1/sqrt(peak)
degraded a curve that draws unscaled) — cancellation was the cause, the factored form the answer.
Tried and rejected: a coefficient-size threshold to predict which rows the page miscounts — it did
not pick out the five that failed. Tried and rejected: hiding moved curves only at load — the late
re-render brought them back; the fix is to apply the archive inside every render. Tried and
rejected: quoting the page's own grid on large rows — it is wrong in doubles (1/5,148 against an
exact 1/36 on identical rows), so the record is the authority.

## 2026-11-16 (later) — the senior review, in its own words

Recorded 2026-11-16, at the operator's request: "include all that in the handoff."
The summary of this review sits earlier in this file, under "2026-11-16, senior
review of the codebase". This block carries the review's own words, so a later
session reads the argument rather than a paraphrase. Provenance: one senior-dev
pass, DeepSeek V4.1 Flash 1017, 7 min 5 s.

**Where it stands.** The review landed at `1795a8e`; its four highest-value items
became rows in `TODO.md`. The three handoffs after it (`5b12485`, `296ba50`,
`82d85c0`) all kept the Bézier fitting step as the next move, so the review's
advice has not been actioned yet. The fifth item, on tests asserting counts,
never became a row.

### The shape of it

| area                           | measured                     |
| ------------------------------ | ---------------------------- |
| engine (`curve_lab/`, `web/`)  | 7,862 lines                  |
| generators (`scripts/`)        | 55,899 lines                 |
| generated pages (`workbench/`) | 53,967 lines across 95 pages |
| tests                          | 9,092 lines, 105 modules     |
| commits                        | 821                          |

The engine is small and the generators are seven times its size. That ratio is
the whole story: the HTML is the product and it is written as Python strings.

### What is genuinely good

- Exact arithmetic is a stated invariant, not a hope: `Fraction`, whole rows,
  exact arc as a polynomial integral.
- A bug register with tests (`state/REGRESSIONS-int.md`, 20 rows). That is rarer
  than it should be.
- Pages are generated, never hand-edited — the one rule that keeps 95 pages
  honest.
- Written memory: LTMemory, HANDOFF, TODO, READING — a new session can start in
  minutes.
- 105 test modules for a research lab is real discipline.

### Five things I would fix, in value order

1. **The numeric core exists three times and disagrees with itself.**
   `pitch` is implemented in `ph_math.js`, `ph_quintic_metrics.py`, and four
   scripts added that day. They agree in exact arithmetic and disagree in
   doubles: the page said grid 1/5,148 where the exact answer is 1/36, with
   identical rows. That single divergence caused most of that afternoon. One
   reference implementation (Python, exact), exported as data the page consumes,
   kills the whole class.
2. **Three parallel figure pipelines — the reviewer's doing, that day.**
   `curves/<slug>/figure.png` (page capture or exact drawing),
   `workbench/figures/*.png` (169 HUD captures), plus `figure-exact.png`/`.svg`
   beside the first. One curve should have one picture, one path, one script,
   and the gallery should read that path.
3. **The verification written ad hoc should be a test.**
   `scripts/curve_png_all.mjs` checks the page's grid equals the record's for
   every curve. Nothing in `tests/` does that, which is why a stale-stash bug and
   a wrong-step bug both survived to the operator. That check belongs in the
   suite.
4. **Tests assert strings and counts, not behaviour.** That day's clean-up broke
   tests that demanded more than 100 records and a named curve's flat spots.
   Every literal count (60, 109, 169, the 50 markers) is a test that will fail
   for the right reason eventually. Derive expectations from the data; assert
   DOM structure, not substrings.
5. **3,846 lines of `ph_nth_panels.js` inlined into 100 pages.** That is 384,600
   lines of duplicated JavaScript in the repository, and it is why an edit to one
   file lights up 100 dirty pages and 8 failing generators at once. Either serve
   it as a static file, or accept that "one page, one generator" implies "one
   copy of the engine" and stop inlining.

### Smaller observations

- `scripts/` has files over 1,800 lines that are 80 % HTML (`g3_showcase.py`,
  `ph_families.py`). Template files would give escaping, syntax highlighting and
  readable diffs. Right now a name containing a quote can break a page — that
  risk was hit with curve names.
- `ctx.py` is retired but still on disk; fine, but it should move to `legacy/` so
  nobody wires it back up.
- `family-census.json` is 1.2 MB of derived data committed. Good — but it should
  say in one line where it comes from and how long the sweep takes, so no one
  regenerates it blindly (12 minutes).
- The register has 20 rows; two faults that day were found by the operator, not
  by it. The register tracks faults; it does not yet track absences like "no test
  compares page numbers with record numbers".

### What I would advise for the next session

Not more features. One action: make the page consume exact precomputed numbers,
and add the test that compares them. That is the difference between a lab that
finds curves and a lab that trusts its own display.

## 2026-11-17 (night) — the exact core, the lost buttons, and the stale crossing counts

**Did the previous action land? No.** `next-fhandoff-int.md` still asks for the Bézier
fitting step and `scripts/bezier_fit.py` does not exist. The operator parked it in words:
"we need the curves and the engine to be complete before we go cubic bezier."

**Local:** 200 on `:8003`. **Remote:** `000`, carried from 2026-11-13, not probed.
**Tests:** 106 modules green at `26d8a3c` (`scripts/test.py`, 86.6 s). **Register:** 24 rows,
green. **Git:** clean at `26d8a3c` plus this block. **Tag:** `page-works-2026-11-16` at
`f24301f` — a page whose rails draw, whose side-curve controls exist and whose buttons hold
every stored curve.

**What landed, in the order it was asked for.**

1. **One exact numeric core.** `curve_lab/measure.py` holds grid, bend, arc, inflections,
   closest in `Fraction`; `scripts/ph_quintic_metrics.py` is a facade over it. The page prints
   a stored curve's numbers from its record, labelled "(exact, from the record)", while the
   loaded rows are untouched. `loop-13-15-17-mid-1` reproduced exactly: record 36, page 5,148.
2. **The saved-curve buttons.** `workbench/operator-list.json` holds 179 curves built from the
   stored records by `scripts/operator_list.py`; a browser with no list is seeded from it, so
   the B panel shows 212 buttons instead of 33. A failed read can no longer become a write:
   backup + mirror on every save, repair on load, `undo the last change`, `restore a list`.
   `scripts/check-saved.mjs` proves six of those, including a pair record.
3. **The gallery carries every stored curve** — 60 found, 109 moved, 10 kept — and the
   experimental page keeps the complementary-curve box (it used to cut it out of its own
   build, which is why the side-curve button could not exist there).
4. **`Look closer`** is its own section: the optical controls no longer sit among the ones
   that change the numbers.
5. **`scripts/build-pages.py`** rebuilds all eight pages that inline the shared JavaScript;
   `tests/test_page_assets.py` fails when a page is older than the shared file. This is the
   fault that made a correct rails control look dead.
6. **Crossings are one number again: crossing pairs.** 100 stored counts predated the
   parameter-pair dedupe. `scripts/crossing_audit.py` recomputes, `--write` restores,
   `tests/test_crossings.py` guards. `lace-1of10-1of5-3` is 5 pairs at 3 places.
7. **`scripts/reading_counts.py`** was blind to numbered rows; it now refreshes Tier 0 and
   `tests/test_reading_counts.py` guards it. `/fhandon`'s stale 846-line note and its retired
   no-image rule are corrected, and `READING-int.md` now says the opening message adds to
   Tier 0 and never replaces it.

**Risks, in the order they will bite.** (1) Every page still inlines `ph_math.js` and
`ph_nth_panels.js`; the build script and the drift test catch a forgotten rebuild, but the
review's item 5 — serve one copy — removes the class. (2) Three figure pipelines still exist;
collapsing them needs the operator to say whether the review page's factored views survive.
(3) Tests still assert literal counts (60, 109, 169, 50). (4) Saved curves, the moved list and
the star order live in the browser until exported.

**Next move:** the two-arc cone terminal — one arc from each rail end, radius
`R = 2 × offset`, tangent at the base and meeting at the centreline tip, with the
arc centres stated. The `cone` already in `curve_lab/terminals.py` is a width law,
not this construction, so the new one needs its own name. It is goals.md work item
2 and it finishes the terminal layer the review left alone.

**Context:** meter retired 2026-11-16 and not quoted. Session long by choice; the operator
asked for the night.

Tried and rejected: testing against a fresh browser profile while the operator works in the
light one — it proved the source and not the page, and a stale inline copy looked like a dead
control. Tried and rejected: comparing inlined JavaScript byte for byte — some generators
substitute inside the copy on purpose; the build-time test is the honest check. Tried and
rejected: clustering crossings by position to report "meeting places" — the count then
depends on scale, so it is not a property of the curve.

## 2026-11-17 (later) — S1 landed: the cone terminal, both modes

**Did the previous action land? Yes.** S1 of `state/PLAN-int.md` is done: the
engine function, the symmetric mode, the proof page and the tests.

**Local:** 200 on `:8003` (probed at handoff). **Remote:** `000`, carried from
2026-11-13, not probed. **Tests:** 108 modules green, carried from `7362b32`
(`scripts/test.py`, 83.4 s, 2026-11-17) — nothing under `web/`, `curve_lab/`,
`csrc/` or `tests/` differs from HEAD since. **Register:** 14 tests, green, run
now. **Git:** clean at `cb63932` except the session log.

**What landed.**

- `curve_lab/terminals.py`: `cone_terminal()` — two 60° arcs, `R = 2 × half`, each
  centred on the _opposite_ rail's end, meeting at `√3 × half`; `symmetric=True`
  with `centre` and `tangent` snaps the rail ends to a mirror pair and puts the
  tip on the centreline, reporting `shift` and `axis_twist`. Eleven tests.
- Two bugs the tests did not catch, found by looking at the page: the tip's
  perpendicular was not normalised, and the second arc left the tip along the
  incoming tangent (a loop at the point). Both fixed; both visible only in the
  rendered figure. Lesson: draw the figure and look at it.
- `workbench/cone-terminal.html`: Fig. C1a default (tip off the stroke, 8.53°
  twist) and C1b symmetric (tip on the centreline, 12.000 snapped).
- The false "engine has no image input" rule is gone from every file; images are
  450 KB / 3000 px. Context-budget instructions are gone; DESIGN records why.

**Risks.** (1) The default cap still leans on a curved spine; symmetric mode is
the answer and the caller must pass the spine's tangent. (2) The figure is drawn
from straight rails; a curved spine's joins are not shown. (3) Page not yet in
the hub manifest.

**Next move:** S2 — the integer cubic's exact PH offset rail beside the Levien
fit on the same curve.

Tried and rejected: reporting a suite result from `tail -4` — it hides the
`FAILED` blocks above the summary, and I twice called a red tree green; grep for
`FAILED` or read the whole summary. Tried and rejected: comparing the inlined
panels byte for byte — some generators substitute inside the copy on purpose, so
the build-time check is the honest one. Tried and rejected: clustering crossings
by position to report "meeting places" — the count then depends on the figure's
scale and is not a property of the curve. Tried and rejected: verifying in a
fresh browser profile while the operator works in the light one — it proves the
source, not the page.

## 2026-11-17 (later) — S2 landed: the exact PH rail, the lattice grid, a mirror candidate

**Did the previous action land? Yes.** S2 of `state/PLAN-int.md`: `integer-105`'s
exact rail beside the Levien fit, plus the lattice grid the action asked for.

**Local:** 200 on `:8003` (probed at the session start). **Remote:** not pushed —
the operator's rule is no internet unless asked. **Tests:** 109 modules green
(`scripts/test.py`, 84 s, 4 skipped without `--full`). **Register:** 14 green.
**Git:** `da3e8f5`, clean except this block and the session log.

**What landed.**

- `curve_lab/ph_offset.py`: the exact PH offset as a ratio of two polynomials,
  `O = C + d·(−y', x')/σ`. Exact `Fraction` points, `lattice_scale`,
  `first_interior_hit`, `hits_at_scale`, and a float sampler for fits/drawings.
  No Bézier control data: cubics are the export step.
- `scripts/integer_ph_rail.py` + `workbench/integer-ph-rail.html` (manifest and
  hub entry). `integer-105`: pitch 105 gives **2** lattice points; the first
  interior hit is **t = 1/2, grid 3360** (32× the pitch); the rails share that
  grid only at **d = 41/1120** (normal (40/41, −9/41)), and at d = 3/100 the
  rail needs **688,800**. The station translates to (0, 4130) with the rails at
  (120, 4103) and (−120, 4157). It is **not** a mirror: half-turn gap 37%,
  mirror gap 49%, tangent 12.7° off vertical, x = 0 met four times.
- The fit is measured (45 spans, 9.2e-6 = 4.4e-6 of the 2.068 size) and printed
  as a number, not drawn.
- **Mirror candidate, not adopted:** `u = 1`, `v = (2t − 1)²`. Half-turn gap
  0.000, tangent at the midpoint exactly horizontal, y axis crosses once.
  Grid 15: midpoint (6, 5) → (0, 5) after a shift of −2/5; rails at d = 1/15
  give (0, 6) and (0, 4); the +rail's first interior hit is **grid 5**.
- `tests/test_integer_ph_rail.py` (14 tests): normal equations in `Fraction`,
  pinned polynomials, the grid numbers, the station, the label-swap guard, the
  candidate. Recheck claim added; DESIGN, TODO and LTMemory updated.

**Risks.** (1) Adopting the candidate changes the primary curve. (2) The lattice
search is t = k/q up to q = 200 — not a proof against an irrational-parameter
hit. (3) A rail hits the lattice only when d is chosen for the normal there.

**Next move:** the operator's choice — keep `integer-105` (exact rail, no mirror
axis) or adopt the symmetric candidate (exact rail and mirror axis). Otherwise
S3, the `Section` wiring.

Rejected: reading the page's speed pair as the derivative (that made the curve
look non-PH; it is PH because the pages write `C' = (u² − v², 2uv)`); giving the
rail Bézier control data (two negative weights, a 3.0e27 denominator, and a
Bézier form the operator asked to defer); drawing the cubic fit; calling the
four-crossing midpoint line a mirror.

## 2026-11-17 (end of the long session) — JS core, book plates, the lab; real curves next

**Did the previous action land? Yes.** S2 landed, then the JS exact core, the
book plates and the square/rectangle lab.

**Local:** 200 on `:8003`. **Remote:** not pushed — no internet unless asked.
**Tests:** 111 Python modules and 18 JS tests green; register green; recheck
56/56 at the run before the lab work. **Git:** clean at this commit.

**What landed.**

- **S2:** `curve_lab/ph_offset.py` and `scripts/integer_ph_rail.py`; the exact
  rail for `integer-105`, the first interior lattice hit at **grid 3360**
  (t = 1/2), the rails sharing it only at **d = 41/1120**, and the symmetric
  candidate `u = 1, v = (2t − 1)²` at grid 15.
- **JS core:** `workbench/exact.js`, `poly_exact.js`, `ph_offset.js`, 18 tests
  pinned to the Python numbers; `scripts/test.py` runs `node --test`;
  `state/PORT-int.md` sets the boundary (browser JS, Node for tests, Python
  where it is debugged).
- **Book plates:** `book/` with six symmetric plates, 300 dpi, tight crop,
  white, no text, two-column gallery; `scripts/plate_export.py`,
  `plate_curves.py`, `plate_png.mjs`, `png_dpi.py`; 7 tests.
- **The lab:** `workbench/square-frame.html`, `workbench/square_lab.js`,
  `curve_lab/square_assembly.py`. The leg bisects the 90° corner; the curve is
  placed on one edge and mirrored/quarter-turned for the other three; the frame
  takes counts across and down and an a/b pattern; the leaf is curve a below
  and flipped b above. Measured: arch/arch tips 90°/90°, S/arch 90°/0°.
  1 pt stroke floor at 1–4 in.
- **Records:** founder's log has a Current focus, the plan marks S2, the next
  action is B7.

**Risks.** (1) The lab still offers the four sandbox cubics; B7 is the fix.
(2) The book waits; the set and trim size are not chosen. (3) The JS port is
partial: the rail lab, crossings and grid remain Python. (4) The leaf's tip
pair must match before a leaf goes in the book.

**Next move:** B7 — real curves in the lab, normalised to the chord.

Tried and rejected: the four sandbox cubics as the lab's curve set (they are
placeholders); lace plates (|d·κ| = 735, no visible rail); a second
implementation of a page; Node as a build dependency; calling a station a
mirror.

## 2026-11-17 (final) — the plate path is JS

The book plates and the central designs now run in JS: `workbench/plate_math.js`
(the spine, the character rails, the caps that close the ribbon, and
cross/leaf/arch/frame) and `scripts/plates_export.mjs` (SVG, 300 dpi PNG,
gallery). The Python plate files are deleted — `plate_curves.py`,
`plate_designs.py`, `plate_export.py`, `plate_png.mjs`, `png_dpi.py` and
`tests/test_plate_export.py` — so there is one implementation, not two.

`tests/js/plates.test.js` guards the maths and the files: 6 tests; the gate now
runs 24 JS tests. The gallery has two framed symmetric designs (cross, leaf) above the 27 single
curves; the arch is a single plate and a lab form, because a natural-leg arch
frame overlaps itself. Every character rail is closed at its ends.

B7 then moved the lab onto the same data and maths: the curve set is inlined
and checked (empty, count, zeros), and the four sandbox cubics and
`square_lab.js` are gone.

**Stars and the picker.** The lab stars a design to `localStorage`, downloads
`starred.json`; the exporter adds those plates under **Framed Quintic symmetric
figures** above **Simple framed symmetric central figures** and the singles. A
picker at the foot of the lab shows all 28 curves with their rails and symmetry;
click to load one. **Next:** B8, the chain form.

## 2026-11-17 (later still) — B7 landed: the lab on the real curves

The lab now loads the saved set and draws with `workbench/plate_math.js`: the
curve, its character rails, the closed ends, and cross/leaf/arch/frame. The four
sandbox cubics and `workbench/square_lab.js` are deleted. The curve data is
**inlined into the page** (no fetch, no load wait), and the single arch is the
default. Controls: curve a/b, form, counts, a/b pattern, leg or natural legs,
print size, fill, alternate, frame.

Tests: 6 page tests and 15 JS tests. **Stars and the picker.** The lab stars a design to `localStorage`, downloads
`starred.json`; the exporter adds those plates under **Framed Quintic symmetric
figures** above **Simple framed symmetric central figures** and the singles. A
picker at the foot of the lab shows all 28 curves with their rails and symmetry;
click to load one. **Next:** B8, the chain form.

## 2026-11-17 (Astro) — the app is Astro; the lab and its save are live

**Decision:** the operator chose Astro for the final app. No React; local file
support; it must run on Next and other servers.

**Running:** `app/` with Astro **5.18.2** + `@astrojs/node` **9.5.5** on
**:4321**. Astro 7 refused this machine's Node 22.4.1 (it wants >=22.23.4);
Astro 5 accepts it. A global Astro 5.18.2 is installed. The old grid-8 project
is on 4.15.

**What works.** The lab page imports the shared `workbench/plate_math.js` and
`workbench/real-curves.json` (Vite fs.allow to the repo root). A star stores the
current design in localStorage; **save to workbench** posts to `/api/stars` and
writes `workbench/starred.json` through `app/src/lib/stars.js` — plain Node,
validated ids, temp file + rename. The download stays as the fallback. A browser
run verified: 88 cards, star, save, file on disk.

**Tests:** 4 save tests in `app/tests/stars.test.mjs`, now in the gate with the
17 JS tests; 110 Python modules.

**Not yet:** the book gallery and the other pages are still generated HTML. The
Python engine and the spline connector stay; A4 is the Node bridge.

**Network off** by the operator: no installs or fetches from here. `zod` is the
one runtime addition; `@astrojs/check` and Prettier were removed (incompatible
in this install, unrepairable offline). `npm run build` and `npm test` are the
app gate.

**Next:** A2, port the book gallery into Astro; then pages on touch.

## 2026-11-17 (fhandoff) — A2 did not land; the app and the gate are current

**Did the previous action land? No.** The previous next action was A2, the book
gallery into Astro. `app/src/pages/` holds only `index.astro` and the `api/`
route, and `book/index.html` is still the generated page. This block restates
A2; it does not invent a new action.

**Local:** 200 on `:8003` and on `:4321` (probed now). **Remote:** `000`, not
pushed, carried (last checked 2026-11-17; no deploy this session). **Tests:**
108 Python modules and 21 JS/app tests, carried from the run before the handoff
commit; the tree is clean, so nothing under `web/`, `curve_lab/`, `csrc/` or
`tests/` moved. **Register:** green (run now). **Git:** clean at `96aea81`.

**Changed since the last block.** The default gate now sends the two 42 s
sandbox page modules to `--full`: **69 s** here on a loaded 4-core machine, from
91 s; `--slim` is about 2 s. The Astro page has navigation, the gallery has a
deliberate empty state for stars, and the save payload is parsed with zod.
`@astrojs/check` and Prettier were removed (ESM/require error; missing native
binding) and are unrepairable with the network off; `npm run build` and
`npm test` are the app gate.

**Risks.** (1) The gate is still 69 s here with 59 Chrome/node processes; an
incremental runner is the real fix. (2) Astro 7 waits on Node >=22.23.4; this
machine is 22.4.1. (3) The old generated pages remain until ported. (4) The
Python engine and the spline connector stay; A4 is the Node bridge.

**Next move:** A2 — the book gallery into Astro.

Tried and rejected: `@astrojs/check` — `ERR_REQUIRE_ESM` from the language
server in this install; Prettier + `prettier-plugin-astro` — no native binding;
Astro 7 — Node 22.4.1 below its floor; further installs — the operator stopped
the network.

**After the handoff (2026-11-17):** the light browser now opens one local
saved-tabs page, `workbench/tabs.html`, listing only the focus tabs;
`scripts/chrome-curve.command --save` writes it, `--saved` opens it, and
`--default` opens the focus pair. `071ae33`; see LTMemory §Browsers and links.
The git line above (`96aea81`) predates this commit; the next `/fhandoff`
rewrites the block.

## 2026-11-17 (A2) — the book gallery is the Astro page at /book

**Did the action land? Yes.** `app/src/pages/book.astro` renders three sections
in the operator's order: the plates starred in the lab (`workbench/starred.json`),
the cross and leaf (`book/plates.json`), then the 27 singles. `app/src/lib/gallery.js`
reads both files on every request, so a saved star appears without a rebuild; the
caption for each card comes from `workbench/plate_compose.js`, the compose call
the exporter now shares instead of owning. PNGs are served by
`app/src/pages/api/plate/[id].js` from `book/plates/` (id checked against the
plate-name pattern, path checked against the plate directory), so 5.8 MB is not
copied into the app. `book/index.html` is deleted and `scripts/plates_export.mjs`
no longer writes it; it still writes SVG, PNG and `render.html`.

**Proof.** Built server on :4399: `/book` 200, 29 `<img>` (2 designs + 27
singles), captions identical to the retired page ("cross · 3×3 frame ·
new-symmetric · character rails · curve half-turn"); `/api/plate/cross-frame-1-t-exp-c-0201`
200 `image/png` 463,827 bytes; a traversal id gets 400. With a temporary
`starred.json` (`u-bowl-arch-1-t-exp-c-0301`) the star appears under Framed
Quintic symmetric figures, ledger reads "1 starred", and its card says the PNG is
not exported yet — then the temporary file was removed. `npm test` 11 pass,
`npm run build` green, `scripts/test.py` 108 modules + 28 JS tests green.
7 new app tests in `app/tests/gallery.test.mjs`; the plates test now fails if
`book/index.html` returns.

**Tried and rejected.** Requiring `../workbench/plate_compose.js` by relative
path — the Astro build moves `gallery.js` into `dist/server/chunks/`, so the
require resolved there and every page was a 500. Fixed by requiring the absolute
path under the resolved repo root.

**One file left alone.** A fresh export rewrote `book/plates/involute-fit-1-t-exp-c-0116.png`
(127,615 → 128,140 bytes, same 3000×2447). The composer is identical before and
after this action, so this is the current Chrome rasterising that thin spine-only
plate differently from the 13:23 export; the PNG was restored to keep the commit
scoped. Worth re-exporting deliberately, not as a side effect.

**Git:** `7fd71ad`, local only — no push (the operator has not asked).

**Next move:** A3, port pages on touch: each moved workbench page is deleted from
its generator in the same commit, and the shared maths stays one file.

## 2026-11-17 (hub) — `/` is the hub; the lab moved to `/lab`

**Landed.** `app/src/pages/index.astro` is a scrollable hub of **100 live
cards**: the lab and book gallery first, then the 86 manifest pages under the
manifest's own four intents (curve 64, terminal 2, strand 6, sheet 12), then 12
workbench pages the manifest does not name (PH sandboxes, cone-terminal,
flowers, curve-figures and the rest). `app/src/lib/pages.js` builds that list
from `workbench/manifest.json` plus the folder; `app/src/pages/pages/[...file].js`
serves `workbench/<file>` with a path check, so a preview is always the current
generated page. The shell is the admin-dashboard layout (sticky sidebar, top
bar, card grid) in curve-lab's cream, gold and Georgia; the Flowbite Astro
admin dashboard (MIT) is credited in `app/README.md` for the layout only — no
Tailwind or template code is used. The lab moved to `/lab`; `/book`'s lab link
follows.

**Proof.** Built server: `/`, `/lab`, `/book` 200; 100 `<iframe>`; sidebar
anchors `#app #curve #terminal #strand #sheet #unlisted`;
`/pages/ph-nth-sandbox.html` 200, `/pages/ph_math.js` 200 `text/javascript`;
`/pages/../astro.config.mjs` 404. Rendered at 1400 px: cards, captions and the
lab/book frames (the lab's 3.52 × 2.54 in readout and the book's two designs)
draw correctly. 4 hub tests (every manifest page shown once, every disk HTML
listed, app pages lead, page wiring); 15 app tests, 108 Python modules and 32 JS
tests green. `e9effbe`.

**Four senior fixes after the first render.** The book's empty state pointed at
`/` (now the hub) instead of `/lab`; `galleryRoot` was doing two jobs and is now
`repoRoot`; `buildHub` computed a `counts` object nobody read; the template had
no credit line.

**Known cost.** 100 iframes make a 26,438 px page. `loading="lazy"` holds the
offscreen ones back, but scrolling far loads many pages with their own JS. On
this 8 GB machine that is the Chrome pressure the project already knows; if it
bites, the fix is a "load previews" switch per section, not fewer pages in the
list.

**Next:** how the phone sees the site — LAN (`npm run dev -- --host`, then
`http://172.17.5.202:4321`), or a Cloudflare quick tunnel with
`vite.server.allowedHosts`. Hosting (Netlify/Pages) waits on the public task,
because `/pages/**`, `/api/plate/**` and `/book` all read the repo from disk.

## 2026-11-17 (tunnel, services) — the phone gets in without a terminal

**Landed.** `cloudflared 2026.11.1` at `~/bin/cloudflared` (prebuilt; Homebrew
was compiling Go and was stopped). `app/src/content/docs/docs/tunnel.md` + generated twin: quick
tunnel, named tunnel with the no-zone dead end written down, get in/get out,
symptom table. `scripts/tunnel.sh` for the named tunnel; `scripts/service.sh`
for what is running now: two LaunchAgents (`com.curvelab.app`,
`com.curvelab.tunnel`) that start at login and restart on death, so neither
process belongs to a terminal or an agent session.

**Proof.** Killed the app's pid: `launchd` gave a new pid, port back in ~14 s,
`/` 200. Restarted the tunnel: new quick address
`https://retention-staying-fence-empire.trycloudflare.com`, 200 from here.
`scripts/service.sh status` prints both states, the local code and the phone's.

**Found on the way.** Probing a quick URL the instant it is printed caches an
NXDOMAIN on this Mac, so `curl` says "Could not resolve host" while the tunnel
answers 200 when pinned to its IP. `status` now distinguishes the two, and the
run book says `sudo killall -HUP mDNSResponder`.

**Residual, stated plainly.** Not hosting: sleep, shutdown or logout ends the
URL, and a quick tunnel takes a new name each restart (`scripts/service.sh
url`). A named tunnel ends the second problem once a domain is on the Cloudflare
account; the account has no zone, so `cloudflared tunnel login` cannot complete.

**Git:** `1edec6c`, local only.

## 2026-11-17 (S4) — 179 stored curves, 0 gaps

**Landed.** `scripts/curve_audit.py` prints one row per curve in
`workbench/operator-list.json` (179) with five fields: grid, crossing-pair count,
picture, note, page. Grid, picture and page were already complete. The crossing
count was missing on 59 records and is now recomputed by the router
(`stable_crossings`); `--write` fills it into the record that owns it
(`found-curves.json`, `moved-curves.json`, or `curves/<name>/curve.json`), never
into the generated list. Notes come from the record, the folder's `notes.md`, or
a derived line from the roots it was built from, marked `(derived)`.
`tests/test_curve_audit.py` fails when the count is not 179/0.

**One bug found while reading the output, not the data:** a crossing count of
**0** was being reported as a gap; `wave-1of4-2` really has no crossings. The
check now treats only `None`/`""` as missing.

**Public prep, same session.** All 16 tracked reference images now carry a
licence record (the three fleur PNGs point at the SVG they were rendered from),
`tests/test_reference_licences.py` guards it, and the history scan found no secret
value — three key-shaped hits, all the secret's name in deploy docs.

## 2026-11-17 (curve finder) — the family, the loops, and what solving buys

**The stored finds are PH curves with a recovered generator.** `lace-1of8-3`'s
`v` row is exactly `(t−1/8)(t−7/8)(t−1/2)³ × 512` and `u = 1 − 2t + 2t²`; the
odd/even sign alternation the operator remembered comes from multiplying those
roots out. So the lace family is one mirrored pair plus a middle count, and the
pair position is the single interesting number.

**Properness is not "no loops".** A loop is a finite failure of injectivity, so
a self-intersecting curve is still proper; `curve_lab/reduction.py` catches only
covers. Crossings need `z(t)=z(s)` solved, not a segment scan (the first scan
reported fifty crossings on a straight line by counting collinear pairs).

**The parametric family `x = Q − P, y = Q + P` (P odd, Q even)** is the useful
design space: mirror about `y = x` is free; `Q = 0` gives exactly the line
`y = −x`, so the even coefficients are the shape and the odd ones redistribute
the parameter; the curve meets the axis where `P = 0`, and its tangent is 45°
where `P' = 0`. Crossings are **solved**: `Q(t₁)=Q(t₂)`, `P(t₁)=P(t₂)` are two
linear equations. Eight solved crossings are on `/finder`, ranked cusp-free by
branch angle (best 61°, family limits); `cross+45deg at t=1/4` also forces the
tangent at one branch to be parallel to the axis.

**Weighted derivative balance** (`Σ w_k z⁽ᵏ⁾(t₀) = 0`) is linear and splits into
P and Q. As an identity it forces a constant curve (since `(I−D)T = z'`); at a
point it is a usable condition. Weight profile decides how motion is spent:
`2⁻ᵏ` and `1/k²` give speed ratios up to 120, while `1/(2ᵏk!)` flattens it to
about 6. One condition per degree over-determines and zeroes coefficients; the
**minimum-norm** solution keeps every degree alive.

**Instruments:** `curve_lab/features.py` (flats, inflections, symmetry, bend),
`curve_lab/nodes.py` (resultant crossing solver, unproven), `curve_lab/reduction.py`
(covers). `/finder` stars to `workbench/finder-stars.json` with a backup.
Known gap: curvature peaks report cusps (κ 440–747) without saying so.

## 2026-11-18 (Tschirnhausen) — the old work was exact; the elevation is parked

`tph_tri_chain/RESULTS.md` already answered the rational question: with
`x = t²`, `y = t − t³/3`, integer hits are exactly the multiples of 3 and other
rational stops are exact at a stated pitch. The node is at `t = ±√3` and stays
irrational. Not an approximation — a different (and larger) result than a
rational node would have been.

`scripts/tschirnhausen.py` adds the degree-elevation experiment: the cubic
elevates to degree 7 identically (verified), and a solved handle move puts a
crossing at `t = ±1` (±0.007) and `t = ±½` (±0.123). The drawn results are
slivers, because one handle cannot bend an elevated septic near its ends; that is
recorded in `TODO.md` as parked, with the PH cost stated on the cards.

## 2026-11-18 (connectable curves) — mobile arcs and ends-first, both exact

`scripts/mobile_arcs.py` cuts the mobile between two rational parameters: the
endpoints and end tangents are exact fractions printed on each card, and
`arc −1 to 1` turns exactly −90.0° across the arc. `scripts/ends_first.py` builds
a degree-7 curve from position, tangent and second derivative at both ends
(twelve conditions, two free coefficients per coordinate), then spends the free
coefficients on a crossing at t = 1/4 and 3/4 — verified exact on all three cases.

Grid check under the operator's rule (ratios from 2, 3, 4, 5): a mobile on those
keeps grids of 5, 10, 15 and 50. `5-12-13` and `8-15-17` tilts introduce 13 and
17 and the grids jump to 4250 and 13260 — exact, but no longer simple, so the
default tilts are 3-4-5 only.

Known weakness, in TODO: the ends-first cards are shallow because the end
curvatures given are ±1; that input is the lever, not the solve.

## 2026-11-18 (finder page) — ids, starred first, best picked

Every curve now carries a stable `id` (`family-<sha1(definition)[:8]>`), assigned
by `finder_store.save_family`, so a star survives regeneration. The page renders
three blocks: **Starred** (by id, at the top), **Best so far** (13 curves marked
`featured`, one or two per new method), then the rest by family. Stars are stored
by id with name, family and definition; the save carries a base hash and is
refused with 409 if the file moved. 61 curves, build and 23 app tests green.

## 2026-11-18 (symmetry) — 45° and x-axis answered, labelled, featured

Every stored curve (318: finder families, the 60 finds, the 109 moved, the 88 in
the lab) was tested against 14 rational mirror axes and the half turn.
`scripts/symmetry_audit.py` does it with numpy in 14 s.

**45° (y = x): 30 curves.** The whole `Q/P` family and its loops — exact by
construction, `x(−t) = y(t)`.
**x axis: 13 curves.** The limaçons, the mobiles, the rational roses and the
Tschirnhausen base.
Vertical 167, half turn 83, y = −x 4. Oblique: **one** hit, `3-4-5, crossed` at
slope 1/2 (gap 0.0044) — an ellipse about its own tilted major axis, not an
ornament axis. No 3/4 mirror exists, as the operator suspected.

`finder_store.mark_symmetry` writes the measured gap onto each card as a flag
("mirror y=x (gap 0.0000)"), so a regeneration keeps it. The page's featured set
is balanced: four for y = x, six for the x axis, four chainable pieces.

The sandbox page (`phNthSymmetry`) tests **only** the vertical axis; that is why
these cases were open there.

## 2026-11-18 (close) — records, rotations, and the tree is clean

**Landed since the last block.** Every finder curve carries a `record`: kind,
formula, variables, grid and a sandbox verdict (`scripts/curve_record_view.py`).
Tschirnhausen is off the board. The sandbox's finder section carries only the 5
starred curves. A new section on the sandbox page, _Rational rotation: a mirror
you can turn_, shows the vertical mirror and the same curve turned by
`q = 1/2, 1/3, 1/4, 1/5` — axes `−3/4, −4/3, −15/8, −12/5` — with the 45° attempt
drawn from floats and labelled not exact. One loadable PH curve with whole rows
(`u = 2 − t − 2t²`, `v = 1 + 2t − t²`, mirror slope −3/4 at gap 0.000000) sits at
the top of a new **Symmetric** section on the finder.

**Why 45° is impossible on the grid.** Rotating a PH curve multiplies its _speed_
by `e^{iθ/2}`; the rows stay rational only when `tan(θ/2)` is rational. p-triple
angles pass (`3-4-5`: `tan = 1/2`, rows whole after `√5`); 45° fails
(`tan 22.5° = √2 − 1`). Recorded in `state/DESIGN-int.md`.

**Measured state.** Local `:4321` 200. Register green. App tests 23/23 (carried
from this session's runs). Python suite 114 modules (carried, code dirs
unchanged). Recheck 65/65 (carried from the run after `hub.py` restored the
missing bar). Remote: repo private, anonymous fetch 404 (carried 2026-11-18).
Git clean at `ce9875b` before this block's commit.

**Risks.** (1) The rose `k=4` card stores only half a turn (t ∈ [−1,1]), so the
page cannot show the diagonal symmetry the algebra proves; closed curves need a
full-turn sampling. (2) The finder's symmetry test now scales tolerance with
sampling density, which fixes closed curves but makes the flag threshold
curve-dependent — worth stating on the page. (3) No finder curve loads in the
sandbox except the new PH one; the kind counts are 29 position, 25 rational, 1 PH.

**Next move:** Sprint 1 of `state/SPRINT-int.md` — the grid bill for all 56
curves.

Tried and rejected: the ends-first generator as a shape source — six end
conditions leave the top powers free, the crossing correction then plunges the
curve far outside its chord (x −20 on a 2-unit span) and it draws as a sliver; a
better basis (Bernstein with local handles) is needed, recorded in TODO.
Rotating a PH curve by 45° — needs `√2`, so no rational rows exist.
Tschirnhausen — classic but adds nothing; off the board.

## 2026-11-19 — the data layer, Astro 7, and the naming desk

- **Node 24.22.3** from the official tarball at `~/node24` (Homebrew cannot build
  it on macOS 12); it is on PATH. **Astro 7.4.13**, Starlight 0.43.1, adapter 11.
  The app's fast tests are 13 in about 2 s; the rendering tests are `test:full`.
- **SQLite through Prisma is the record**: names, importance, rotation, pieces,
  border uid, stars, plate stars, users and sandbox saves are rows. The database
  is gitignored; `workbench/curve-registry.json` is the seed. The migration
  proved 262 curves, 262 notes, 262 sets.
- **Backups**: `.backup` snapshots on dev start, before a build and before a
  migration, integrity-checked, the last 20 in `state/backups/db`; `npm run
  backup` and `npm run restore`; WAL on.
- **GitHub is the off-site copy** for the exports: `scripts/sync-data.sh` runs
  every five minutes from a LaunchAgent.
- **Pages**: `/illuminations` 241 figures (50 found, the picked finder curves,
  3 roses, all of B); `/figures` 262 bordered PNGs with the border margin;
  `/names` the 212 chosen curves; `/finder-candidates` the 50 unstarred pool.
- **Next**: finish the naming, then the pictures. Sprint 1 (the grid bill) is
  parked behind them.
- **Open**: stars are keyed by name (aliases keep a rename safe; a uid foreign
  key is the proper model); there is no automated database test; the polyline
  frame maths is a second copy; 2 dependency alerts remain.

### Session close — 2026-11-19

- **Landed:** SQLite through Prisma as the record; automatic snapshots and a
  five-minute GitHub sync of the exports; Astro 7.4.13 on Node 24.22.3 with the
  fast app tests (13 in about 2 s); the handoff, `fhandon` and `focus` commands
  matched to the tree; the memory freshness test in the fast gate.
- **Next:** the 212 names on `/names`, then the pictures.
- **Tried and rejected:** `brew install node@24` — macOS 12 is Tier 3, no
  bottles, and it broke the existing `icu4c` link; the official tarball at
  `~/node24` is the working path.

## 2026-11-19 — the app shell, the finder's stars, the naming desk

- **One header on every page** (`app/src/components/AppNav.astro`,
  `app/public/vendor/app-shell.css`): brand, draft mark, "this page is the X",
  and a menu that does not link to the page you are on. Skip link to
  `main#main`; the theme's colours only. `app/scripts/check-pages.mjs` checks
  all 12 pages.
- **`/illuminations` stopped inlining 238 SVGs**: 82,689,119 bytes → 307,907
  bytes, 0.96 s → 0.069 s. Each figure is `/illuminations/fig-N.svg`, cached
  for a week with an ETag, loaded lazily; the build is memoised by data mtime.
- **The finder's star click was throwing** (`title is not defined`), so a star
  was never added and never saved. Fixed; un-starring now names its removal.
  Stars are one per curve (`app/src/lib/star-list.js`), and sections cannot
  overlap (`app/src/lib/finder-sections.js`) — the source of the 5 duplicate
  cards.
- **The naming desk** can save a name that is only its construction ("amper",
  "knot-6"); ten of the 212 rows could not be saved before. Drafts are stored
  only when the box differs from the saved name.
- **Measured:** 12 pages 200 with one header; `/finder` 56 cards, 0 duplicates;
  `/figures` 262 PNGs; `/illuminations` 238 figures; app tests 21/21; the
  register 14/14; `check-names` 212 rows, save survives a reload; `check-stars`
  round trip leaves the server at its 6 stars.
- **Data intact:** the three saved names from the check (`c-0091`
  `loop-t1of2-3of4`, `c-0094` `cross-small-knot`, `c-0101` `cross-2-loops-45`)
  are in the database with their 01:01 and 01:37 timestamps, and `/names`
  renders them at the top by importance.
- **Next:** the operator inspects the 12 pages; then the naming of the 212, then
  the pictures. Sprint 1 stays parked behind them.

### Session close (later, 2026-11-19) — the static gate, and names that stay visible

- **TypeScript and ESLint are the gate.** `npm --prefix app run check` runs
  `astro check` then `eslint`; both are clean (0 errors, 0 warnings; 33 implicit
  `any` hints). The first run found 42 errors, all in page scripts.
- **Page logic moved out of the pages**: `app/src/scripts/names-desk.js`,
  `finder-stars.js`, `illuminations.js` (lab already imported its own). A page
  script is now one import.
- **The saved name always wins over a browser draft.** `draftState` (tested) drops
  a draft older than the record; empty drafts are not drafts. `/names` prints
  "saved <time>" per row. Verified in a browser: a stale draft is discarded and
  `c-0094` shows `small-knot` with "saved 2026-11-19 01:01".
- **Measured:** `npm run check` clean; app tests 28/28; `check-pages` 12 pages;
  `check-names` 212 rows; `check-stars` 6 stars before and after; the register
  green (14 tests).
- **Next:** the operator names the 212; then the pictures; Sprint 1 stays parked.

## 2026-11-19 — the measured set, the rails, and two new variants in flight

- **Every curve is measured.** `CurveMetric` (one row per curve): grid, bend,
  arc, chord, inflections, closest, crossing pairs, meeting points, bbox, area,
  curvature median, three symmetry gaps, and `method` exact/sampled — 206 exact,
  56 sampled. `scripts/analyse_curves.py` computes, `load-analysis.mjs` writes
  through Prisma. `state/SIMILARITY-int.md` gives every curve's three nearest
  neighbours and the **77 empty cells** of (crossings x inflections): the search
  list for curves that do not exist yet.
- **The border is a band, everywhere.** The motif's amplitude is capped at 30%
  of its chord; the per-curve whack-a-mole is gone and `c-0037`/`c-0038` came
  right on their own. Stored per curve: `perSide`, `borderTurn`, `border_uid`.
- **Character offsets are data**: `offsets`, `widthPct`, `plus`, `minus`,
  `profile`; the rails are drawn and their band filled, in the centre and on the
  border. Every frame has an A plate and a `-B` twin; 180 PNGs.
- **The leaf is two curves** (curve + its mirror across the chord through the
  feet), filled pale: the first two-tone glyph. Weights were split (2.6 central,
  1.4 border) and the tone deepened on the operator's account of the halo.
- **Recovery parity and job ownership**: `scripts/recover.sh` (check/backup/
  restore, naming what a restore overwrites), `Session` and `Job` rows, and
  `scripts/jobs.mjs` refusing a claim that overlaps an active one.
- **The message bus** (`bus/`): HTTP + JSON over SQLite, durable, ordered,
  at-least-once, long-poll; first traffic sent and acknowledged.
- **The map**: `state/EXPLORATION-int.md` — the pendulum mobile, Gaussian
  transforms, tweaks as rows, rails everywhere, tails, the review, the empty
  cells. `state/DESIGN-TODO-int.md` ranks the 262 curves by open design task
  (164 want a corner _stop_, 67 suit a rotated corner, 64 show a seam crossing).
- **The essay**: "The logic of beauty" is in the README, on the hub, and in the
  philosophy page.
- **In flight**: variants **C** (corner rule) and **D** (C + tangent seam +
  50%/9% proportion), each with a paragraph per A/B/C/D block; the print export
  (`scripts/book_export.mjs`) exists and is paused until the plates are judged.

### The hour's sandboxes — 2026-11-19

- **`/sandbox`**: the visual adder — every term of a polynomial drawn alone,
  three across with a plus, the sum large at the same scale; five families,
  including `x − x³ + x⁵ − x⁷`. And **`z = b i`**: even terms give x, odd give y,
  signs rotate; the odd-only case is shown as the degenerate vertical line it is.
  Data from `scripts/sandbox_curves.py`, a registered format; the page is in the
  nav and in the page check (13 pages).
- **`scripts/where-is-my-phone.sh`**: Shortcuts first, a message second, Find My
  third; the number lives in `~/.config/curve-lab/phone`, never in the repo. The
  operator reports Messages is not working on this Mac, so the Shortcut is the
  real route when it exists.
- **Measured on the imaginary idea**: odd-only is a point in x; one even term
  opens it (grid 90090, 0 inflections, bend 1.009 — almost straight). The
  substitution makes wings and tails, not knots.

### Focus realigned — let the prime mover drive new families (2026-11-19)

- **The standing direction is the prime mover** (`state/PRIME-MOVER-int.md`): a
  pair `PMx, PMy` travelling the unit circle over `PM ∈ [−2π, 2π]`, walked by
  p-triples from `(25, 0)` to `(24, ±7)`, the two directions distinct sets. A
  fixed triple never closes at 2π (Niven); the three routes are written down.
- **Seven new curves entered the collection, starred:** six looped integer
  Béziers (`bezier-loop-1..6`, whole controls, 2–3 crossings each) and one
  mobile `k = 8/3` at equal radii. Registry 269 curves, 269 sets, notes equal;
  `check-db` green; figures rendered.
- **What was tried and did not pay:** coupler curves (5 of 900 looped, none more
  than twice), parity symmetry over `t ∈ [−1,1]` (symmetry, almost no crossings),
  the two-pair root sweep (flat ghosts — crossings in a microscopic fold), the
  Chebyshev Lissajous family (known, parked by the operator).
- **The one change of hands:** DeepSeek2 owns git from now; DeepSeek1 decides,
  reviews and writes the handoff.

### The circle taken out — the prime mover's method (2026-11-19, late)

- **The typo hunt is over; the page is green.** Defaults are the thin triple `(56, 783, 785)`
  with quadrants I and IV ticked (a check fails if either slips); Fig. 1–4 headings carry the
  triple, the mode and the station count; figures are numbered in page order 1–8; Fig. 9
  follows them.
- **The method is settled and written down** (`state/DESIGN-int.md`): a circular part is a
  constant on the walk, so it is invisible; removing a radial part cannot reshape a
  parametric curve (it only re-stations it by `t = Y/(1+X)`); a linkage rosette is exact only
  when its closure discriminant is a rational square, and the parallelogram family is the one
  that qualifies (60 sets, 20 directions).
- **Built and proven:** `scripts/circle_split.py` (four implementations, all identities exact
  in `Fraction`), `scripts/circle_plots.py` + `app/src/lib/plot-figure.js` (Fig. 9: seven
  panels, axes, grid, 15 px legends, cubic Bézier chains), `scripts/linkage_exact.py`
  (closure rule + search), tests for all three.
- **The database:** `c-0270 lens-56-783-785`, `c-0271 four-fold-56-783-785`, and the three
  named lace curves renamed to `lace-2-eight-3`, `lace-balloon-3`, `lace-arch-x-1` (aliases
  kept). Registry 271, sets 271, notes 271; `check-db` green; figures rendered.
- **Faults fixed with guards:** the figure index was overwritten by a partial run (regression
  37, merge + index test); the closure test divided by an irrational distance and reported
  every linkage as impossible (regression 38, rational line-and-circle test).
- **Spec is a checklist now:** 73 items, 64 ticked, 9 open, rendered as checkboxes at
  `/spec/prime-mover.html`; the generated pages carry a source hash and `tests/test_spec_pages.py`
  fails when one is stale.
- **Tried and rejected:** a foundry over odd polynomial maps (`scripts/curve_foundry.py`) —
  the top-scoring curves were flat lenses with no crossings, no better than the astroid
  already stored; the lace sweep to new `p` values (1/7, 1/9, 1/14…) — flat folds, not new
  character; splitting the parametric circle at the constant term `P(0)` — every lace curve
  starts at the origin, so `P(0) = 0` and the split is empty. The mean split replaced it.

### The reform entered as a record — 2026-11-19

- **`c-0272 lace-2-eight-3-circle-parameter`** is in the registry and the database
  (272 curves, 272 sets, 272 notes; `node app/scripts/check-db.mjs` green), `kind: path`,
  `base_uid: c-0028`, not starred.
- **It is the re-stationing, not `z·(P − C)/P`.** `P = x² + y²` is zero where the lace
  curve passes the origin, so the rule as written in §12 has poles there and cannot be a
  record. The stored curve is the same outline sampled at `t = Y/(1+X)`: 61 stations at
  `t = k/60`, each with its own exact rational circle point, and
  `C = 72796373224/42945377475 ≈ 1.6951` in the note. The decision is in `DESIGN-int`.
- **The proofs:** figure `app/public/figures/c-0272.png` (600 px, index merged, 272
  entries); row in `workbench/circle-split.json` under `reformed`; guard
  `tests/test_circle_split.py::test_way_4_the_reformed_curve_is_saved_as_its_own_record`
  fails without the row, the note's parameter or C, the figure, or an exact station.
- **Spec §15 box ticked** and `/spec/prime-mover.html` regenerated; the count line now
  reads 72 ticked, 10 open, recounted from the file (the old 64/9 had gone stale).
- **The tree carried another session's uncommitted work** (79 paths, including
  `tests/test_regressions.py` and the sandbox pages). This action staged only its own
  paths and did not touch those.

### Fig. 10, and the table the operator asked for — 2026-11-20

- **The stations now come from the driver's own table**, not a re-invented walk:
  `scripts/pm_reform_probe.py` writes `workbench/pm-reform.json` with `k`, `a`, `b` and the exact
  `X`, `Y`, both directions, the same rule as `driverRows()`.
- **`/prime-mover/` Fig. 10** draws the lens map on that table, then the same 21 stations through
  `z·(P − C)/P`: `C = 5004584177013258352947126468503097895474231/6071532165918824830441735684871673583984375`
  ≈ 0.82427. The reformation turns the plain lens into a four-petalled figure with a pinch at the
  origin.
- **Spec supersession:** §12's "cannot change the shape" holds for the re-stationing, not for the
  mean-`C` reform — `C` is the mean of `P`, so the reform always passes through the origin and
  the outline does change. Written in §12 and §15 in the same commit.
- **The guard:** `app/scripts/check-prime-mover-page.mjs` now checks Fig. 10 has two panels, both
  axes and a 15 px legend; Fig. 9's count stays at seven and Fig. 5's at six.
- **Not yet done:** the record for a _new_ curve from this figure (A, then B/C/D). The figure is a
  probe on the page, not a stored curve.

### The hybrid desk — 2026-11-20

- **`/hybrids/`** is up: 343 cards, one per candidate of `x = C(t)^p, y = S(t)^q` with the
  middle-term polynomial of `(x+y)^n` used in 2D — colour (a tint) or radius (a scale).
  Each card has keep / later / reject; each decision is a `SandboxCurve` row, so a save
  cannot touch another card.
- **The figures are files**, not one page: `app/public/hybrid-figures/<id>.svg`, written by
  `scripts/hybrid_figures.py`; the list is `workbench/hybrids.json`.
- **Stations are one pass of the rational circle** (`t = u/(1−|u|)`, `u = i/100`): exact
  fractions, no sin, no cos. Crossings come from the router in the generator.
- **Contact sheets** for reading the whole family at once: `workbench/hybrid-sheets.html`
  (colour sheet + six radius sheets).
- **Guard:** `app/scripts/check-hybrids-page.mjs` — 343 cards, sampled figures load, two
  keeps survive a reload, no page errors. `/hybrids/` is in `check-pages` (17 pages).
- **Not done:** a kept candidate does not yet become a registry record; that is a separate
  step, and the operator decides which.

### Promotion, and the visible copy — 2026-11-20

- **`app/scripts/export-sandbox.mjs`** writes `workbench/sandbox-curves.json`: every
  `SandboxCurve` row, with a header naming each field. This is the visible copy the
  operator asked for; the sidechat adds the rest of the `data/` files.
- **`scripts/promote_hybrids.py`** turns each kept candidate into a registry record:
  uid, name `hybrid-<p>-<q>-<block>-<use>`, `params`, `formula`, exact `grid`, measures in
  the note, path. Proven end to end on `h-colour-5-3` (c-0273, check-db green, figure
  rendered), then removed, because the operator has not chosen yet.
- **`tests/test_hybrids.py`** guards the three drifts: a candidate without a formula, a
  figure missing from disk, a keep with no registry record.
- **The grid of a promoted hybrid is large** (561 digits for 199 stations); it is stored
  exactly in `grid` and its station rule is in `params`, because the lcm is the honest
  number and a rounded one would be a lie.

### The hybrid record's shape — 2026-11-20

- **Every figure carries its equation.** Each SVG has `<title>` and `<desc>` with the
  searchable form (`x = cos^p(t), y = sin^q(t)`, plus the `P` polynomial), so an outside
  search can match the file itself.
- **Each card prints two formulas**: the searchable one in cos/sin, and the internal one in
  `C`/`S` (`C = (1−t²)/(1+t²)`, `S = 2t/(1+t²)`), stored in `workbench/hybrids.json` under
  `formula.internal`.
- **The mature field set is on the record at rest**: rotation 0, pieces 1, borderUid null,
  perSide 9, borderTurn 0, offsets 0, widthPct 0, plus 0, minus 0, profile null. `Note`
  gained `formula`, `params`, `grid`, `stationRule` (schema pushed; check-db green).
- **Known gap:** character rails cannot be drawn on a hybrid yet. `plate_math.group` builds
  rails from polynomial `speedX/speedY`, and a hybrid is rational, stored as a path. The
  placeholders are ready; a path-based rail is a future spec.

### The conversion slot — 2026-11-20

- Every registry record now carries
  `conversion: {algorithm, status, target, formulaNext: null}`. 268 are `rows`, 2 `path`,
  2 `prime-mover`; the hybrids are `native`. The null is the reserved space for the
  improved formula, not a missing value.
- `scripts/reserve_conversion.py --write` added it to all 272; a promoted hybrid carries it
  from birth, with `status: native`.
- `Note` gained `algorithm` and `conversion` (schema pushed, check-db green); the guard is
  `tests/test_hybrids.py::test_every_record_reserves_the_conversion_slot`.

### Stars and the name on the hybrid desk — 2026-11-20

- The card now carries the naming desk's three judgements: **decision** (keep/later/reject),
  **stars 1–10** (the same `data-imp` widget as `/names/`), and **name** (typed, stored as
  `curveName`; the row key stays the candidate id).
- Promotion uses `curveName` when set and lifts the stars to `importance`. One row per card,
  so a rename cannot lose a decision.
- Guard: `app/scripts/check-hybrids-page.mjs` — keeps, seven stars and a typed name survive a
  reload.

### Reuse, not reinvention — 2026-11-20

- **The hybrid figures are drawn by `figureSvg`**, the app's own builder (axes, grid,
  legend, cubic Bézier chain) — `scripts/hybrid_figures.py` now writes data only and
  `scripts/hybrid_figures.mjs` renders the files. The hand-rolled SVG writer is gone.
- **The stars widget has one definition**, in `app/public/vendor/app-shell.css`; `/names/`
  and `/hybrids/` both use it and neither page carries a copy.
- **Data safety carried over from the naming desk:** a failed read turns saving off
  (`state.readOk`), a failed save restores the previous value, and the stars/name/decision
  live in one row. Guard in `check-hybrids-page.mjs`: with the GET answering 500, a click
  makes zero POSTs.

### The desk now speaks the naming desk's words — 2026-11-20

- Buttons are **Save / move to notes / reject** (stored `saved` / `notes` / `rejected`);
  `promote_hybrids.py` takes `saved`.
- **Drafts**: a name typed but not yet saved is kept in `localStorage` and restored after a
  refresh, flagged "draft, not saved" — the 2026-11-16 loss cannot repeat here.
- **Write safety**: no write before a successful read; a failed save restores the old value.
- **Figures render eagerly** (343 × ~5 KB); the blank cards were lazy-loading plus a swapped
  width/height in the SVG writer, both fixed.
- Guard: `app/scripts/check-hybrids-page.mjs` — saved name, seven stars, unsaved draft across
  a refresh, and zero POSTs when the GET fails.

### The rejected record — 2026-11-20

- `workbench/hybrid-rejected.json` holds every rejected candidate (id, p, q, use, block,
  crossings, formulas, date) — JSON only, no SQLite. Nothing is removed; a rejected curve
  that is later saved gains `reinstated: true`.
- `scripts/record_rejected.py --write` merges new rejections; `scripts/sync-data.sh`
  refreshes it (and `workbench/sandbox-curves.json`) before staging.
- Guard: `tests/test_hybrids.py::test_every_rejected_candidate_is_on_record`.

### The desk is the shortlist — 2026-11-20

- `/hybrids/` now shows **46** candidates: rejects hidden (unless reinstated) and the 28
  wonks moved to `/hybrids-wonk/`. Order is by stars, highest first; the group headings are
  the star counts.
- The template (`app/src/components/HybridDesk.astro`) takes `{ title, rows }` groups, so a
  page decides its own headings; `/hybrids-wonk/` is a page file and nothing else.
- The page check no longer expects a fixed 343; it asserts a live board, and it snapshots
  and restores any card it touches.

### The wonkies — 2026-11-20

- 28 wonks → 56 wonkies: each wonk cut at the 45° line `y = x` into two halves, **NW** and **SE**, each stopping at the cut.
  `scripts/make_wonkies.py` writes `workbench/wonkies.json`; `scripts/wonky_figures.mjs`
  draws them with `figureSvg`.
- `/hybrids-wonkies/` lists them in two groups (upper / lower) with the desk's cards, so a
  wonky can be starred, named, saved or rejected.
- The cut: stations either side are exact, the crossing is on the drawn line between them —
  stated in the file and on the page.

### Wonk is staging, not a family — 2026-11-20

- No tag is stored. A candidate is a wonk only while named `wonk-<n>`: renaming it moves it
  from `/hybrids-wonk/` to `/hybrids/` under the new name. Proved: rename one → wonk page
  28→27, desk 46→47, new name visible.

### Wonkies recover onto the desk — 2026-11-20

- Saving or naming a wonky moves it from `/hybrids-wonkies/` to `/hybrids/`, with its stars
  and name. The pair page is staging, like the wonk page.
- Proved end to end: one save moved the desk 46→47 and the wonkies page 56→55; the row was
  then removed, so the pages are back to 46 and 56.

### The transform slot — 2026-11-20

- Every registry record now carries
  `transform: { degrees, matrix: [[a,b],[c,d]], exact }`, identity by default (272 records).
  `Note.transform` holds it.
- 90/180/270 are integer matrices and exact; 45 stores `"√2/2"` entries and `exact: false`,
  because the half-turn rule in `DESIGN-int` makes 45° a display turn, not an exact one.
- Guard: `tests/test_hybrids.py::test_every_record_carries_its_transform`.

### Every piece of the cut — 2026-11-20

- A wonk crosses `y = x` more than twice, so the cut gives 4, 6 or 8 pieces: **140 wonkies**
  from 28 wonks, labelled `NW-n` / `SE-n`, each stopping at the line.
- The halves rebuild the closed curve between one pair of crossings; the double is one piece
  mirrored across `y = x` (an exact swap of x and y).
- Page: `/hybrids-wonk/`, 28 text rows + 140 cards.

### Every saved row is now a record — 2026-11-20

- `scripts/promote_saved.py` turned **125 saved rows** into registry records (c-0273 … c-0397):
  the 69 hybrids and the 56 doubles, each carrying `params` (kind, parent, half, p, q, block,
  cuts, ends), `formula`, `note`, `transform` (identity) and `conversion` (native).
- Names are made path-safe on the way in (`1/2-butterfly` → `1-2-butterfly`), because a name
  is a file name; the desk keeps the name as typed.
- `check-db` is green at **397 curves, 397 sets, 397 notes**; `prisma generate` was needed
  after the `note` column was added.
- The cut rule is frozen and written in `state/SPEC-hybrids-int.md` with the per-wonk table:
  crossings solved, inserted into the polygon, 0 of 68 pieces cross the line, slivers under
  20 stations dropped. Wonks that pass the origin give 3–5 pieces; that is geometry.

### Admin after the join fix — 2026-11-20

- The `render correct y / n` control is removed: all 56 doubles joined correctly and the
  control had done its job. `hybrids.js` was rewritten in one pass after a bad patch left
  `mountHybridDesk` undefined; `node --check` and the page check are green.
- **Every double carries the 45° preset** in `transform` (matrix with `√2/2` entries,
  `exact: false`) — in `workbench/doubles.json`, in the 56 registry records and in the
  database notes. The drawings are not turned yet.
- Next on the list: a clean rotated formula (delaying the cosine by half), so the 45° is
  arithmetic rather than a matrix.

### Mirrors and turns on the desk — 2026-11-20 (late)

- **⇋ on every card** makes a mirror double across the y axis, joined at the ends with
  straight segments, saved as `mirror-<id>` and placed directly after its parent. The joins
  are measured and stored; the note says DW and the join lengths.
- **Turn buttons** (`45 · −45 · 90 · −90 · 0`) rotate the drawing and store the matrix; 90 is
  exact, 45 is `exact: false`.
- `scripts/make_mirror_doubles.py` does the same in bulk and reports which ends meet (60 of
  60 with the current cut).
- The desk now hides any card moved to notes or rejected.
- Guard: `check-hybrids-page.mjs` — turn saved in the row and shown after reload.

## 2026-11-20 — character rails reach the plate, the ground goes transparent

- **The plate now obeys its four values.** Three faults stacked: `print_plates.mjs` read
  `workbench/sandbox-curves.json`, which a later commit moved to `data/sandbox-curves.json`,
  and a missing file meant "no values" — every plate used the defaults; the row builder
  carried a **duplicate `character:` key** whose second copy set plus and minus to 0, so the
  rail was a parallel offset by construction; and the tune API called a script that does not
  exist. All three fixed. The one law is `scripts/lib/plate-row.mjs` (note → desk row →
  defaults), guarded by `tests/js/plate-row.test.mjs` and register row 39.
- **`/tune/<uid>` draws again.** `(await import(...)).default` returned nothing under Vite
  for a CommonJS file outside `app/`; it uses `createRequire` now. It also starts from the
  saved desk row rather than the registry, and its caption says what the band measures and
  when the fold guard cut it. Register row 40; spec and scars in
  `state/SPEC-tune-lab-int.md`, `state/PROBLEMS-tune-lab-int.md`.
- **`/tune/` is a live lab** — curve picker, width / plus / minus / profile / turn, redrawn
  in the browser by the same `plate_math.js` served at `/api/plate-math`, with the readout in
  shares of the curve's size. Guarded by `scripts/check-tune-lab.mjs` in the browser gate.
- **The ground is transparent.** The white rect is gone and the screenshot uses
  `omitBackground`. Measured: 83.3 % of `c-0001` clear, all corners alpha 0. Masters (3000 px)
  and web copies (1600 px) are both grey+alpha, colour type 4, and **both gitignored**:
  397 + 397 files on disk, 100.3 MB and 63.6 MB. A clone rebuilds them; a deploy uploads the
  working tree, so the images still ship.
- **Working pages are served** at `/workbench/<file>`, read from disk, so `adder.html` and
  `wobble.html` open through Astro with no copy.
- **`state/RESPONSIBILITIES-int.md`** — overlap is allowed; a shared file is not a reason to
  wait. Read at `/focus` and at sidechat startup.
- **Path curves.** `refinePath` (centripetal Catmull-Rom over the stored points) and
  `pathGroup` exist and are measured, but the **band fill explodes** at corners and
  self-crossings (`c-0273`). The plate stays spine-only and `print_plates.mjs` says why in
  place. 185 records are stored as paths, with 39 to 901 points each.
- **The freshness guard was passing on a typo.** An H2 dated `2026-13-11` made `max()` win
  over every real date. Corrected to `2026-11-13`; the guard now fails when the handoff is
  older than the last code commit, which is what it is for.

### Close of the handoff, 2026-11-20

- **Git:** `main` is level with `origin/main` at `f9a55967` (DeepSeek2's alpha rows). The
  working tree carries DeepSeek2's uncommitted files and sidechat's two `SC-` notes; none
  of them are this session's.
- **Tests, run at this handoff:** `scripts/test.py --fast` 11 modules green (5.2 s);
  `tests.test_regressions` OK; `npm --prefix app test` 0 failures; `reading_counts.py`
  reports the counts already right.
- **Carried, last checked 2026-11-20:** `scripts/recheck.py` 65/65. Cloud Run revision,
  limits and budget not re-read: nothing was deployed or changed there.
- **The previous action did not land.** `next-fhandoff-int.md` named the path-curve band
  fill; `tests/js/plate-path.test.mjs` does not exist, and `print_plates.mjs` still prints
  the spine only for a path. It is carried, unchanged, not replaced with new work.
- **Tried and rejected:** `pathGroup` on the refined walk drawn as a filled band — the
  offset crosses the spine at corners and self-crossings, and on `c-0273` the fill becomes
  solid blobs with spikes. Rejected as a plate feature; the function stays in
  `plate_math.js`, unused, and `print_plates.mjs` says why in place.

## 2026-11-21 — the sidechat's TypeScript port of the exact core

- **`curve_lab/measure.py` → `app/src/lib/measure.ts`** (BigInt fractions), parity
  against the Python core on all 212 rows with speed data: **0 mismatches**
  (`app/scripts/parity-measure.mjs`; grid exact, bend/arc/closest within 1e-9,
  inflection lists position by position). Smoke test `app/tests/measure.test.mjs`
  pinned to the Python numbers.
- Three port faults caught by parity and fixed: numerators added across
  different denominators in the arc loop; the `limitDenominator` tie-break
  compared against the loop-mutated tail instead of the original self; the
  early return tested the raw 2^k denominator instead of the reduced one (a
  dyadic like 15055/32768 must return immediately, or the loop divides by
  zero). Written up for the docs in `state/SC-NOTES-measure-port.md`.
- The gallery rename completion: `bfd0d000` renamed `book/plates.json` →
  `old-plates.json` and updated `gallery.js` but not the test — `gallery.test.mjs`
  and the two remaining `plates`/`platesDir` paths now read `old-plates`, and the
  test is green (6 pass).
- The reset files are in place (`state/SC-READING-int.md`,
  `state/SCmemory-int.md`, `state/SCToDo-int.md`); `SCToDo-int.md` names the
  TypeScript conversion as the sidechat's long-term track, `clearance.py` next.
- No internet since 2026-11-21 by the operator's word: commits are local and the
  push is held until it is back.

## 2026-11-21 — the tuning desk, the width guard, and the save state

- **A new curve is a record.** On `/tune/<uid>`, _save as a new curve_ takes a name and gives the
  curve the next letter uid on its spine (`c-0002a`), copies the geometry, writes the registry,
  the Curve/Note/CurveSet rows and the desk row, renders the plate, and the curve appears beside
  its parent on `/plates`. The order is by uid for now; the ten stars take over later. _save_
  writes the row and rebuilds that plate. A name collision is refused and names the owner.
- **The width no longer jumps.** The fold guard solves `distance × peak ≤ 0.9` directly instead of
  halving in powers of two: `c-0002` caps at 2.29 %, `c-0001` at 2.01 %. All 397 plates were
  re-rendered with the corrected guard; 2 are spine-only.
- **One maths for the first paint and the live redraw.** The page re-reads `plate_math.js` on
  every request and draws its first paint with `tune-render.js`'s own `frame` and `bandSvg`. The
  used width and the picture now match until a value changes. Guards:
  `tests/js/plate-guard.test.mjs`, `scripts/check-tune-lab.mjs`.
- **The save says what it is doing.** The buttons post with the page's script, disable while the
  write and the render run, and say `saving… / saved / not saved: …` beside them. Width, plus and
  minus have paired numbers and sliders.
- **Tried and rejected:** a local pinch cap for the rails (2026-11-21). The operator: "you cant
  cheat and use another way to make the character rails." `plate_math.js` is the one law.
- **The stored outlines keep their precision.** The registry had copied 56 sampled paths with
  `round(px, 2)`, coarser than the step between samples: `c-0143` drew as a staircase, not
  y = x². `scripts/repair_registry_paths.py` rewrote only the `path` field of `c-0088`–`c-0143`
  from the finder source at six decimals; `curve_registry.py` now stores six; the data export is
  refreshed; `tests/test_registry_paths.py` is in the fast loop (register row 44).
- **The 56 `polyline` records draw their offsets on the page too.** `/api/curve` now sends
  `kind`; `polyline` takes the plate's rail branch and `path` stays spine-only, so the page and
  the plate agree. The default is 1.5 %. `check-tune-lab` pins `c-0143` as a band and `c-0273`
  as a spine. The 56 figures were re-rendered with the smooth outlines.
- **The unsaved default width is 1.5 %**, not 6 %, in `plate-row.mjs`, the tune page and the lab;
  a saved row keeps its own values. The plates were re-rendered with both changes.
- **The path records print two rails.** The path rail's fold cap is continuous (same law, the
  half-radius rule, a ceiling that moves at most 0.25 per unit of arc length). All 129 `path`
  records join the 56 `polyline` ones; `c-0273` prints two bands, the page matches, and the
  plates are re-rendered. Registers 44, 45; guards `tests/test_registry_paths.py`,
  `tests/js/plate-path.test.mjs`, `scripts/check-tune-lab.mjs`.
- **The new-curve name box holds a real free name** (`<curve>-v2`, stepping up when taken), not a
  placeholder; clearing it says "type a name for the new curve". The operator's own `c-0001a`
  (`amper-thin`) exists on `/plates` beside `c-0001`. Register row 46.
- **The wonks are out of the collection.** The 27 `wonk-…` records (wonk-21 was never promoted)
  were removed from the registry, database, plates and figures; the recorded decision is that the
  wonks are working halves and the 59 `double-…` records are the kept ones. The wonk desk rows
  stay, so `/hybrids-wonk` still has its source. `scripts/remove_curve_records.mjs` reports and
  backs up the seed.
- **`/plates` shows the curated set** — 194 of 371: rating 2/10 or more, plus a variant of a kept
  parent (`c-0001a`). Each card prints a provenance sentence: the rating, or the parent and its
  rating, then the saved note (or the formula/family/source). 1-star and unrated are out; demoting
  a 2-star to 1 removes it. Register 47; `app/src/lib/provenance.js`.
- **Every curve states its stars.** The rating (the note's `importance`, 1–10) is explicit on
  every record; unstarred says `none`. `loadRegistry` sets `record.stars`, `data/curves.json`
  carries it on every row, and `/figures` (176 `none`), `/curves/<uid>` and `/tune/<uid>` print it;
  `/plates` prints it in the provenance. Guard `tests/test_curve_stars.py` (fast loop).
- **The ten stars are clickable and stored.** On `/tune/<uid>`, a click writes the note's
  importance through `POST /api/curve-stars` (0 = none), refreshes the JSON copy and every page;
  the set star clears it. The label says `stars 3/10` or `none`.
- **A side-curve sandbox is up.** `scripts/side_curves.mjs` → `/workbench/side-curves.html`: the
  spine, today's width rail, a similarity ×0.94 and a 2° rotation for `c-0269`, `c-0273`,
  `c-0350`, with turns and gaps. The rail adds 49/17/23 turns over 10°; the algorithmic partner
  adds none of its own. The gap is proportional, not constant — the next decision.
- **Marginalia is the docs ornament theme.** Every curve at a quarter of the text width: the
  title, an `h2` companion, a blockquote corner, the footer and the sidebar, plus `/ornaments/`
  four-up with all 371. Template record `app/src/theme/marginalia/README.md`; generator
  `scripts/marginalia.mjs` (SVGs gitignored, manifest tracked, predev/prebuild). Build and check green.
- **Next:** `/fhandoff`; then the ten-star order on `/plates` when the operator names the ten.

## 2026-11-21 (late) — the review desk, Marginalia, and the per-construction rule

- **The review desk** `/review/` (`d70f8652`): the whole collection with its plate and provenance,
  three scopes (the plates 194, unrated, every curve), checkboxes and select all, one bulk star
  write (10/5/2/1/none or a number), the count and the refusal in place. Spec and problems files;
  `app/scripts/check-review.mjs` (no write); the plates page links to it.
- **Ten stars clickable** on `/tune/<uid>` (`f009fe3a`): POST `/api/curve-stars` writes the note's
  importance (0 = none), refreshes the JSON copy, and the pages follow.
- **The plates show the curated set** (`b7bef36c`, `6eb1780b`): 194 of 371 (2+ stars, or a variant
  of a kept parent), a provenance sentence per card, and the star order with each variant beside
  its parent. The wonks are out (27; the 59 doubles stay; the wonk desk keeps its rows, `66af54b5`).
- **Marginalia is the docs theme** (`d423cf97`, `2ed649f6`): every curve at a quarter of the text
  width — a curve in the title, an `h2` companion, blockquote/footer/sidebar ornaments, and the
  `/ornaments/` contact sheet four-up; the stroke is overlapping dots (no Béziers); the template
  record is `app/src/theme/marginalia/README.md`; the SVGs are generated and gitignored.
- **Side curves are per-construction partners only** (`42c5aaba`, `53d95659`, `5e04d696`,
  `8261aadb`, `1e75914b`). The operator's rule: no parallel curves as a general side curve (too
  mechanical), except scrollwork and a few select cases. The sandbox
  `/workbench/side-curves.html` draws the spine and two partners — a smaller construction on the
  right (parameter − d_R) and a larger one on the left (+ d_L) — with a 3 pt colour legend,
  optional cap lines, and d3's scales, axes, curves and caps (the installed bundle at
  `/api/d3js`). The row family's parameter is the speed scale (position ×(1∓d)²); the mobile,
  double and hybrid parameters are stated on the page.
- **The row family at collection scale** (`85798af9`): `/workbench/partner-preview.html` draws one
  row per family — spine, right partner (speed × 0.97) and left partner (speed × 1.03), each with
  its cap line — in units of each curve's largest radius, with the mean gap per side. The cards
  are d3 (the `/api/d3js` bundle); the page carries the draft A label from its generator.
- **The gate runs in tiers, prints every failure, and can be read-only** (`scripts/gate.py`):
  `--status`, `--fast`, `--commit`, `--pages`, `--full`, `--changed`, `--read-only`, `--url 4322`,
  with a lock at `state/gate.lock`. The page suite is now `app/scripts/check-all.mjs`, which runs
  all six checks and lists every failure in one pass; `check-pages --changed` checks only the
  routes in the diff. The built server on :4322 is the stable target while another agent edits
  (the dev server reloads on every source change and aborts navigations); the browser checks
  retry an interrupted navigation once and use a 90 s budget. Read-only runs write no name and
  no star, so a gate can run while the operator reviews.
- **Fixed in that batch:** the dev script binds 127.0.0.1 (register 48); the framed PH nth gallery
  flattens saved pairs to their primary and drops a nameless record (register 49); `/prime-mover/`
  no longer scrolls sideways (the plot scales, long fractions wrap); the names check counts the
  non-candidate curves from the database instead of a remembered 212.
- **The plate preset is the first two curves** (2026-11-21): width **1 %**, plus **2.5**,
  minus **0.1**, on a bow. The note migration had written 0 into width, plus and minus for the
  untouched curves, and the note won over the desk, so those plates drew a 0 % band
  (plus = minus = 0 is a parallel offset). Every plate's side curves are the **per-construction partners** (register 53): a row's
  speed rows scale by (1 ∓ d), so its position scales by (1 ∓ d)² about the origin; a stored
  path (the doubles and flourishes) scales linearly. The saved width is d (default 1 %), and a
  scaled copy cannot tangle. The character rail law and its guard remain the tune page's. The plate
  **SVG is the plate**: `node scripts/print_plates.mjs --svg-only` writes all 371 in a few seconds;
  the 300 dpi PNG is a separate, slow export. `/review/` and `/plates/` show the SVG from
  `/api/print-plate/<uid>?format=svg`, uncached, so a reload shows the current law. The print
  reads the saved values from `data/curves.json`, not a stale notes export. The whole set is re-rendering at the new preset. Still wrong:
  `c-0006` carries a saved 8 % (plus 6); the guard now cuts it to 2.84 %. The character bow is
  **in** the fold guard as of register 51: `c-0001` cuts from 1 % to 0.7 % and the widest rail is
  at 0.89, not 1.28. The ribbon still overwraps visually at a tight loop; that is what the
  per-construction partner is for. `c-0260` still renders 3000×88 with no rails (the guard floor);
  the partner is its fix too.
- **The figures sheet is paginated** (2026-11-21): fifty figures a page, eight pages, the last
  page twenty-one; the range and the pager are on the page, and `app/src/lib/figure-pages.js`
  carries the arithmetic with its own test. The split with DeepSeek2 is in `state/PLAN-int.md`:
  the side-offset curves and the bordered illumination variants C/D are theirs; the figures
  sheet and the curation surfaces are ours.
- **The 11-degree/NURBS reduction** is DeepSeek2's: the protocol, the corrected spec and the
  reducer draft are merged; the amendments are in their spec (reduce the curve _and_ fit each
  rail; a reduced curve is a new variant record; report the total miss).
- **Next:** the plates migration per family, starting with the row family (the sandbox is the
  worked rule); the operator names the scrollwork/select exceptions; DeepSeek2's reductions.
  The regenerated `plates-web` copies are uncommitted generated files; the deploy ships the tree.

## 2026-11-22 — side curves: equal offsets, and the starting point

- **The model:** DeepSeek2 is back on `opencode-go/deepseek-v4.1-flash` (the `sidechat` agent
  and `~/.config/opencode/sidechat.json`). DeepSeek1 owns the side curves; DeepSeek2 owns the
  NURBS and the Inkscape flow (`49ea8179`).
- **The side curves are offsets, not scaled copies** (`3ceba869`). One character law: the two
  sides take **one strength**, the average of the saved plus/minus; the bow profile is zero at
  both ends, so the start and end gaps are the base and the ends balance. The scaled-partner
  attempt and its test are gone.
- **The plates:** the rows use `PLATE.group`, the stored paths the one-law `pathGroup`, both at
  the symmetric strength. The SVG is the plate; `/review/` and `/plates/` read
  `/api/print-plate/<uid>?format=svg`. The SVGs in the tree were generated **before** this
  commit; regenerate the set **once** with the finished law, not to prove speed. The operator:
  "once a curve is generated algorithmically, it is done; the page is done when they are all
  finished."
- **The open focus: the starting point.** Where a curve's offset endpoints differ from the
  spine's by (dx, dy), move the curve's starting point by (dx/2, dy/2) so the gaps at the start
  and end match. The operator: "if the difference at the end is 10x 10y, then move the starting
  position by 5 x and 5 y to balance." `tests/js/plate-offset.test.mjs` covers the equal sides
  and equal ends; the shift and its test are next.
- **The plain-number formatter** and `/reduce/` are DeepSeek2's; leave them. No internet.
- **The fast pass** `node scripts/print_plates.mjs --svg-only` writes all 371 SVGs in a few
  seconds; the 300 dpi PNG is a separate, slow export.

**Probe (handoff, 2026-11-22):** HEAD `8caf3161`; local 4321 and 8003 both **200**; remote
**carried**, not probed (it only changes on deploy). `git status`: 384 modified — the
regenerated plates and DeepSeek2's reduce/plain-number work — and 4 untracked:
`app/scripts/parity-reduce.mjs`, `app/scripts/probe-clean.mjs`, `inkscape/ph_handles.py`,
`state/SC-READING-int.md` (DeepSeek2's in-flight; left alone). Fast suite 14 modules green
(7.7 s); register 18 green; app tests **carried** at 66 pass (2026-11-21); database **carried**
at 371/371/371 (2026-11-21). No new claim, so `recheck` was not run.

**The previous action did not land.** `next-fhandoff-int.md` at `8caf3161` named the
starting-point shift; no shift code or test is in the tree. The equal-offset law (`3ceba869`)
did land. The next action is unchanged.

**Tried and rejected:** the scaled-copy partner (`scripts/lib/plate-partner.mjs`) — the operator
saw the original curve scaled, thin on the right and wide on the left; removed in `3ceba869`.
Also rejected: a global bow factor in the guard (over-cut the reference band) and the per-path
pinch cap (a second construction; `docs/SIDE-CURVES.md` §2).

## 2026-11-22 — the plate preset is 4 %, and the page stopped reloading

- **The preset doubles again.** The operator: "increase the current distance apart of the offset
  curves for c-22 and following at least double so i can see it better." The untouched plate
  preset is now **4 %** width, plus 2.5, minus 0.1, bow (`scripts/lib/plate-row.mjs`); it was
  2 %. 366 of the 371 records have no saved width, so they take it; the five saved rows keep
  their own numbers. Measured with `group` and `pathGroup`: **47 curves widen, 35 of them at
  least double** (c-0023 and c-0024 go 2.00 → 4.00 %); the rest are already cut below 2 % by
  the fold guard. All 371 plate SVGs regenerated once with
  `node scripts/print_plates.mjs --svg-only` (about 10 s), so `/plates/` and `/review/` serve
  the new law from `/api/print-plate/<uid>?format=svg`.
- **The 100 plain spines now draw a broken band** (operator: "Break the band at each sharp
  turn ... only for display purposes. keep it internally as an equation we can send back and
  forth to inkscape"). `workbench/plate_math.js` gains `splitGroup`: where the uniform guard
  would refuse (safe width below the 0.2 % floor), the band is drawn at the asked width on the
  stretches that fit, lifted across each sharp turn, tapered onto the spine over about an
  eighth of a run. The record is untouched — a row curve stays its speed pair, a stored curve
  its path, and no break is stored anywhere. Measured: **371 of 371 plates now draw a band**
  (269 continuous, 102 in runs); c-0046 (curvature 4858 at t = 0.497) goes from a bare spine to
  four runs. `tests/js/plate-split.test.mjs` checks the gaps, the fold limit on every drawn
  run, and that the record is not edited.
- **The page reloading constantly is fixed.** The launch agent `com.curvelab.app` re-ran
  `npm run dev` every 10 s; it fails on Node 22 ("Node.js v22.4.1 is not supported by Astro"),
  but its `predev` step ran `scripts/marginalia.mjs`, which **deleted** `app/public/ornaments`
  and rewrote all 371 SVGs each time. The dev server watches that folder, so every open page
  reloaded on the same beat. Playwright on `/review/?scope=unrated`: **3 navigations in 20 s
  before, 1 in 22 s after**. The writer now uses `scripts/lib/write-if-changed.mjs` (an
  unchanged file keeps its inode and mtime) and prunes only ornaments whose curve has left the
  registry. Register row 56.
- **Outside the repo:** the launch agent itself points at `/usr/local/bin/npm` (Node 22) and
  loops; it should use `~/node24/bin` or be unloaded. It no longer reloads pages, but it still
  takes a database snapshot every ten seconds.
- **Scope of the break:** it is in the plate writer (`scripts/print_plates.mjs` calls
  `splitGroup`); the tuning page still draws the uniform guard's band, so a cusp curve is
  spine-only there. Moving the tune page onto the same function is the next step if the
  operator wants it.

## 2026-11-22 (later) — the thickness is measured, and the preset is a 2 % gap

- **The operator's review of the plates:** the good starting set is c-0022–c-0043 and c-0161,
  `c-0001a` is good, and of the rest "half are too thin and half are too thick ... you should
  have algorithms to figure that out already and fix it before i even see it. right? check the
  thickness". They were right: the preset was a fixed number, so a curve the fold guard bound
  drew 0.4–0.9 % and a curve it did not drew 7.9–9.2 %.
- **The preset is now a measured gap.** The reference curves measure 1.9 % (`c-0001a`) and
  2.3 % (`c-0161`) of the curve's own size, so `scripts/lib/plate-row.mjs` solves the base
  width for a **2 % drawn median gap** (`TARGET_GAP_PERCENT`). A saved width still wins.
- **The solve is per run.** The bow is small near a curve's ends, so each run solves its own
  base (`base = target / median bow factor`) and is recut at that base, twice, so it cannot
  fold. Before that, end runs sat at the curve-wide base and drew 1.3 %.
- **The stored paths get the same treatment:** `splitPath` in `workbench/plate_math.js` breaks
  the band at a sharp turn and normalises each run, so c-0089…c-0142 and c-0273… no longer
  draw hairlines.
- **Measured after:** every one of the 371 plates draws a median gap between **1.96 % and
  2.01 %** (10th–90th centile) and a widest gap of 2.24–2.45 %. Before: 0.01–9.2 %.
  `tests/js/plate-gap.test.mjs` fails outside 1.5–2.6 %; register row 59.
- **One known outlier:** `c-0006` (curlicue) carries the operator's saved 8 % / plus 6 and still
  draws a very wide band. Saved widths are not normalised; say if that one should be.
- **Not changed:** the tune page still uses the uniform guard (`group`), not the broken,
  normalised band. Moving it is the next step if wanted.

## 2026-11-22 (later still) — the break is withdrawn

- **The operator corrected the break:** "it breaks too many places. just keep the side curves
  with tight thin, but as thick as reasonable until they start to buckle, and i will manually
  adjust. you can make a note if there are buckles in the curve for the tuner."
- **What is gone:** `splitGroup`, `splitPath`, the per-run base solve and the tapered ends. A
  plate draws one continuous band again.
- **What stays:** the measured preset. A curve with no saved width is asked for a 2 % drawn
  gap; the fold guard cuts it to the largest safe width, so a tight curve is thin rather than
  broken. The 0.2 % floor that hid a band entirely is gone: only a curve with infinite
  curvature (no safe width at all) is drawn as a spine. `c-0006`'s saved 8 % is still used as
  asked.
- **The buckle note for the tuner:** `group()` and `pathGroup()` return `asked`, `width`,
  `buckles` and `buckleNote` ("buckles above 0.04 % — asked 1.01 %, cut so the band cannot
  fold"). `/tune/<uid>` prints it beside the band width, and the tune lab's readout says the
  same.
- **Measured, 366 preset curves:** 306 draw a band, 60 have no safe width and stay spines,
  283 were cut below the ask. Median gap across the set is 0.08 % of the curve's size, 90th
  centile 1.99 %, and nothing exceeds the 2 % target (max 2.22 %).
- **The open trade-off, stated plainly:** on the 60 cusped curves a continuous band is a
  hairline (c-0046 0.14 %, c-0065 0.02 %, c-0273 0.01 %); the only way to see a band there is
  to break it, which the operator has just refused. If they want breaks only where the
  continuous band would be under, say, 0.6 %, it is a small flag, not a rewrite.

## 2026-11-22 (final) — the inside hugs the spine, the outside stays wide

- **The operator's diagnosis was the missing law:** "figure out which side is buckling and
  make that thin, and the outer rail can be wider ... the curve on the inner side should be
  close to the spine, the curve on the outside can be wider."
- **What the band now does, per station:** the signed curvature says which normal side holds
  the centre of curvature; that rail is the inside. There the distance is
  `min(base × (1 + strength × profile), 0.9 / κ)`; on the outside it is
  `base × (1 + strength × profile)`. No break, no taper, one continuous band.
- **A saved width can only lower the plate**: `min(saved, preset)`, so `c-0006` (8 %, plus 6)
  is no longer a slab. The desk keeps the saved number.
- **The tuner is told and can see it:** `group()`/`pathGroup()` return `width`, `widthPlus`,
  `widthMinus`, `buckles`, `buckleNote`; `/tune/<uid>` prints the cut side and draws the wide
  side a second time at 1.5× in amber, as a guide (nothing saved).
- **Tests:** 40 JS green, 22 register green. The three tests that assumed a symmetric band
  (midpoint = spine, parallel at any width) are amended with the operator's words.
- **Measured:** `c-0046` inside 0.10 % / outside 2.32 %, `c-0065` 0.04 % / 2.32 %,
  `c-0023` 1.01 % / 2.32 %, `c-0001a` unchanged at 1.74 %.

## 2026-11-23 — plates settled, glue sandbox, six classical curves

- **The plate band is one law, per station.** Inside a turn the rail is capped at 0.9/κ; outside
  it keeps the ask. An unedited curve sits at a **1 %** gap (saved widths win); a saved width
  can only lower the plate. After the change every plate draws a band (269 continuous, 102 cut).
  Red dots mark the outside rail's self-crossings (future cut points, `book/print/cuts.json`);
  blue marks the start, green the end (a closed curve shows blue inside a green ring).
- **Turns and bearings are tools, not edits.** `scripts/set_turns.py` (absolute or `--delta`) and
  `scripts/set_bearings.mjs` (blue dot at N/NE/…) write the registry; `app/scripts/sync-turns.mjs`
  copies the turn into the database note, which had drifted 45° for days.
- **Data.** All 381 curves have notes with text; 272 were filled from the generated description.
  `data/curves-readable.json` is the one readable file (equation in words, measurements, turn).
- **Gaps.** `state/GAPS-int.md` and `/extra-curves/`: 28 named classical curves still missing,
  139 empty crossing × inflection cells (counted over the 262 measured curves only).
  **Six were created today**: astroid, cardioid, deltoid, nephroid, trifolium, quadrifolium —
  sampled paths, `c-0402`–`c-0407`, with figures, notes and plates.
- **Tschirnhausen** is in the collection as four sampled records (`c-0398`–`c-0401`), shown under
  "Added on request" on `/extra-curves/`.
- **The glue sandbox** (`/glue/`) joins a curve ending on slope 3/4 to one starting on −7/24: a
  cubic whose ends lie on the typed directions, so both slopes are exact; directions are
  p-triples (4:3, 24:−7), so the control points are fractions. It also offers a **rational** mode
  (negative weights loop) and **Levien's parallel fit** (4 spans, worst miss 0.0042, from the
  repository's own port), and a **band** that draws the connector's two side curves with caps.
- **Not done / open.** G3 is impossible for a cubic (8 numbers, 10 conditions) and needs a
  quintic; a true loop at the join also needs the quintic. The tune page still uses the old
  uniform band in places. The 13 absent uids in `c-0338`–`c-0364` are still absent.
- **Tooling.** `said` (recent messages; `/said/`), `said --who deep2` (`/deep2-said/`), and
  `workhorse` (`jobq add …`, then run `workhorse` in a third terminal) so slow jobs never block
  the chat.

- **Later in the same session:** six more classical shapes joined (`epicycloid-k3`,
  `epicycloid-k5`, `hypocycloid-k5`, `bow`, `bicorn`, `gerono`, `c-0408`–`c-0413`), and the
  gap list now compares names with punctuation removed — `epicycloid k=3` had been counted as
  missing while its record sat in the registry. **17 named classical curves remain missing.**
  The workhorse queue has a page at `/jobs/`.

## 2026-11-23 (later still) — hearts, class V, cusp dots, three more batches

- **`/hearts/`**: the Sacred Heart (flame, cross, rays, a decorative **C**) and the Immaculate
  Heart (sword, roses, rays, a decorative **M**). The heart is sampled and says so; everything
  is a slider so proportions can be judged. **Nothing stored yet** — the operator picks one.
- **`/class-v/`**: half a Tschirnhausen trimmed, mirrored and joined into a gothic arch; apex
  angle, width and height printed; turn 0/90/180/270 and a y-stretch (default 90° and 2×). The
  stroke and its side curves are continuous and pinned by `tests/js/class-v.test.mjs`.
- **Cusp dots**: 50 double-wonk plates carry a larger **blue** dot at each cusp, `#7290c0`,
  chosen to print as the same neutral grey as `#8d8d8d`. Detection is on the source stations,
  not the smoothed spine.
- **Curves**: three batches of six (to `c-0419`): 393 in all, database 393/393/393; the missing
  classical list is down to **11**. **Known fault:** the multi-branch records `c-0416`
  (cruciform) and `c-0418` (absx-gerono) draw as fragments — the branch split is a heuristic
  on jumps; the next step is to store branches as separate arrays instead of one path.
- **Plate health**: the rail spikes are rounded at cusps (`roundSpikes`), so the barbs are gone
  on the worst curves.

- **`ai-news/`**: the bootstrap pack for another AI — `README`, start-here, map, the last 40
  commits, the data counts, the open faults (`07-questions.md`), a glossary, six code excerpts
  with file:line, four plots and two plates. 242 KB. Regenerate the data parts with
  `.venv/bin/python scripts/ai_news.py`; the prose is hand-written.

## 2026-11-23 (end) — chat-display, the ding, and what is next

- **`/chat-display/`** is the name and the route for an answer's long form: one markdown file in
  `app/src/data/chat-display/` becomes a page at `/chat-display/<slug>/`; the chat carries one
  line. KaTeX is installed and maths typesets; the first appendix is `offsets.md`. Spec:
  `state/SPEC-chat-display-int.md`.
- **The ding** is `~/bin/ding` (a macOS chime and banner, borrowed from grid-8's `notify.py`); the
  job queue now dings when a job lands; DeepSeek2 has the note on the bus (id 160).
- **Next action — the offset crossings (steps 1–4), not started.** Remove the inside cap and the
  `roundSpikes` bevel, let the character rail cross itself, mark every crossing with a red dot,
  hide the little loop as an invisible span, and record the spans in `book/print/rail-holes.json`.
  This changes the law the register's plate-guard tests encode, so both tests and
  `state/DESIGN-int.md` need amending in the same commit. Probe today: c-0046 three crossings a
  side, c-0065 fifteen and twelve, c-0273 two and one.
- **Also open:** the multi-branch records (c-0416, c-0418) still fragment; G3 needs a quintic;
  the human figure waits on the operator's choice.

## 2026-11-23 (handoff) — truth at the block

- **HEAD `ad4cc590`** (DeepSeek2's ruff fix; my last commit `1e1f0674`). Local 4321 **200**, 8003
  **200**. Register **OK**. Fast suite **carried**: 14 modules green, 2026-11-23, no code change
  since; database last checked 393/393/393 the same day (carried).
- **The previous action did not land.** The start-point shift is absent: no shift case in
  `tests/js/plate-offset.test.mjs`, no shift code in `plate_math.js` or `print_plates.mjs`.
- **Untracked, DeepSeek2's:** `app/scripts/parity-reduce.mjs`, `app/scripts/probe-clean.mjs`,
  `state/SC-READING-int.md`. Left for them, not deleted.
- **Next move:** the offset crossings, steps 1–4 (see `state/PLAN-int.md`).
- **Tried and rejected:** the local pinch cap — the operator: "you cant cheat and use another way
  to make the character rails"; the scaled partner — the operator saw a scaled copy, thin on one
  side; breaking the band at every turn — "it breaks too many places"; a two-handle least-squares
  fit for the offset — 4.5 % on a quadrant against 0.53 % for one measured parameter; Quarto —
  a second publishing toolchain duplicating Astro.

## 2026-11-23 (the rail crossings landed)

- **Landed:** the character rail keeps the ask at every station — no inside cap, no smoothed
  normal (the `roundSpikes` bevel). A fold is shown: every crossing on either rail is a red dot,
  and the loop between the two passes is hidden and recorded. `book/print/rail-holes.json` holds
  **263** curves; `book/print/cuts.json` **299**; all **393** plate SVGs regenerated once.
  Register rows 51 and 59 amended with the reason, row 60 added; the guard is
  `tests/js/plate-holes.test.mjs` (c-0046, c-0065, c-0273: cross, span, dots = record), run by
  `PlateRailCrossingTest`.
- **Not done:** the 3000 dpi PNG set was not re-rastered. The SVG is the plate; the PNG export
  is the separate slow pass (`node scripts/print_plates.mjs`).
- **Also written, nothing built:** `state/SPEC-side-pillars-int.md` — thin side pillars for the
  illustration border, one outside-edge line each, base and capital.
- **The tune page, same day (operator: "tighten up the vertical css, and put some more curves
  below it to confirm it works for all kinds"):** the readout moved under the preview so the
  left column has no empty band, the grid stacks below 860 px, and a six-figure strip draws the
  page's own four values on a row curve, a stored path, a branch record and a wonk double —
  each caption carries the measured crossing count. The readout names the fold instead of a
  cut. The first paint now draws the amber guide, so a redraw with unchanged values is the same
  picture; `scripts/check-tune-lab.mjs` had failed on that difference and now passes.
  `state/SPEC-tune-lab-int.md` updated in the same commit.
- **The hub, same day:** four windows open as stills (`app/public/hub/`, made by
  `scripts/hub_shots.mjs`) and the live page loads when its window is reached or is clicked;
  the small print under each says still, loading, or live. The desks menu lists each item with
  an italic note on the same line, so it is wider and not longer. `check-pages.mjs` now guards
  the four windows and no empty one.
- **Branches, same day:** `PLATE.branchesOf` is the one rule — a record stored in `branches`, or
  a `path` with a jump over a quarter of its size, is drawn one group per branch. The tune page,
  its strip and the live redraw ask it first; c-0416's four arms no longer draw as fragments
  joined by chords. Guard: `tests/js/plate-branches.test.mjs`.
- **Next:** the human figure in the centre (`TODO.md`), then the book set.

## 2026-11-23 (who built what — the split, stated once)

The operator: "make sure your handoff and deep2s stuff are not mixed together."

- **This session (DeepSeek1), today:** the rail crossings (dots, hidden spans, `rail-holes.json`),
  the tune page's readout and other-kinds strip, the hub's stills and notes menu, the fold
  record (`state/FOLD-int.md`), `PLATE.branchesOf`, and `state/SPEC-side-pillars-int.md`. The
  paths are in the blocks above; each was committed on its own.
- **DeepSeek2 (the other main agent):** the NURBS reduction and `/reduce/`, the
  Inkscape round-trip, the plain-number formatter, and their untracked scripts
  (`app/scripts/parity-reduce.mjs`, `app/scripts/probe-clean.mjs`, `state/SC-READING-int.md`).
  The split is written in `state/PLAN-int.md` §Split.
- **The two blocks "2026-11-23 (later still)" and "(end)"** above record that agent's work —
  hearts, class V, cusp dots, `ai-news/`, `/chat-display/`, `workhorse`, `ding` — as project
  truth. They are not this session's work and this session did not claim them.
- **The rule this session follows:** stage the paths of its own action only, never
  `git add -A`; do not revert or commit anything of theirs. A shared file is not a conflict
  (`state/RESPONSIBILITIES-int.md`); a lost edit is.

## 2026-11-23 (sidechat check) — the named action was already landed

- **`next-fhandoff-int.md` is stale.** It names the offset crossings (steps 1–4); that work is in
  the tree at **`1f4ce27f`** (12:46 today), register row 60, and
  `node --test tests/js/plate-holes.test.mjs` passes **10/10** (c-0046, c-0065, c-0273:
  cross, hidden span, dots = record). Nothing of that action was left to do.
- **Not this session's tree:** 402 uncommitted paths, of which 371 are
  `app/public/plates-web/*.png` with a **2026-11-21** mtime (the un-rastered PNG set, register 52)
  and the rest include the untracked figure sprint (`app/src/pages/figure-desk.astro`,
  `scripts/figure_sprint1.py`, `deep2/notes/figure-sprint-1.md`, `tests/js/emblem-dots.test.js`).
  Left alone; nothing staged.
- **Next row, not started:** the start-point shift. It needs one word from the operator — _which
  two endpoints_ "the difference at the end" is measured between (the two rails at the end? the
  rail's start gap against its end gap?) — because the note's arithmetic ("10x 10y at the end,
  move the start by 5x 5y") supports either reading, and a wrong reading changes every plate.

## 2026-11-23 (the two blocked rows, answered) — parallel is for a diagram; the cut is symmetric

- **Parallel curves: the list is empty.** "None of the curves selected so far technically need
  parallel curves." The method was solved and is stored with `grid-8` (`~/developer/grid-8`); it is
  called up only for special diagram plates — the fifth joyful mystery (the scroll, the temple and
  the signs, not the figure). Those plates are a later set. `TODO.md` row closed; decision in
  `DESIGN-int.md` §A parallel rail is for a special diagram.
- **The start-point shift is re-stated as a symmetric cut.** The operator: the curve's middle is
  `t = 0.5`; step back a little for the first cut and the same step forward for the second, and the
  interactive pages exist to find the amount. Because the curve is mirrored about its middle, the
  speed is mirrored too, so the two steps are equal in length. **Still open, do not guess:** (i)
  the middle piece is kept or removed, and (ii) whether this replaces the shift row or runs beside
  it.

## 2026-11-23 (the gothic desk) — the middle cut, the arch, the save

- **Built:** `/gothic/` — **every stored curve** (394 at the block), with the mirrored ones first,
  then the one-arm cuts, and the default order by name so the page is not the doubles family;
  `stars` and `uid` are one click away — and `/gothic/<uid>`: the cut **menu**, the two-panel
  figure, the readout and the save. The cut is exact `t = 1/2 ∓ q` (`1/40 … 1/6`); the percent of
  the half is the echo; the drawn cut is the nearest stored station and says so when it differs. The figure puts the new arch on top and the original below at
  one scale: the two cut points in red, the removed middle in red, the middle hollow, the integer
  hits in gold, labelled `(x, y)`.
- **Maths:** `app/src/lib/gothic.js`. Four rational mirrors are measured on the points (over 0.5 %
  of the size is "not mirrored"); the cut is a symmetric pair about the stored middle; the arch
  is one arm mirrored about the vertical through the cut, turned 0° or 180° (exact). A curve with
  no mirror is offered as one arm with the gap printed (`force`), never silently refused.
  `integerHits` is the house's sampled rule (0.01); `asFraction` prints the cut's exact `t` pair.
  The first build joined the two mirrored cut ends and was not symmetric — recorded in
  `state/PROBLEMS-gothic-int.md` with the guard; the rails were `NaN` until the page check found
  them, also recorded there.
- **Save:** `POST /api/gothic-arch` → `createVariant`; the record is `kind: path`, `source: cut`,
  `params.cut.mode: "gothic"` with the share, `q`, the `t` pair, `tRequested`, the mirror flag,
  the gap and the apex. Proved on c-0273 at 20 % → c-0273a (removed) and c-0022 (rows) at 15 % →
  c-0022a (removed); kept: c-0008 (u-bowl) at 10 % → **c-0008a u-bowl-gothic**. The `q` probe
  c-0008b was checked (q 0.05, t [0.45, 0.55]) and removed.
- **Correction (operator, 2026-11-23):** the "rows only" records are high-degree parametric
  polynomials; the equation is the record's `speedX` / `speedY`, not a missing path. The desk
  samples them with the plate's `spine` (`app/src/lib/curve-points.js`: 300 stations to measure,
  700 to cut and save), so they are cuttable too.
- **Measured at the block:** 394 records: 244 at their own mirror, 150 offered as one arm
  (no mirror, gap printed); 213 sampled from the rows; none without points. c-0134 (the helmet,
  gap 9.97 %) gives a 12.4° point at a 10 % cut. The page measures the live set, so the count
  moves with the data sync.
- **Guards:** `tests/js/gothic.test.js` (18), `check-pages.mjs /gothic/`, `npm --prefix app run
  check` (0 errors).
- **Also repaired:** c-0274a (the cut desk's save) was in the registry with no figure and turned
  the register red; `curve_pngs.mjs --only c-0274a` restored it (figure index 395). Register
  26/26 OK.
- **Probe cleanup:** the q probe (c-0008b) was removed, but its figure PNG re-appeared after the
  removal and turned the register red (`CurveFlagsTest`); deleted, and `curve_pngs_git.mjs` is ok
  (778 files, 411 rows). The remover already lists the figure path, so the cause is a late
  render, not a missing list entry.
- **Data gaps while another agent saves:** c-0274a and c-0428 landed in the registry with no
  figure and turned the figure-index test red; each was repaired with
  `curve_pngs.mjs --only <uid>`. The registry moved from 394 to 403 during this block, so a red
  run at a boundary may name their newest save; repair it, then re-run once.
- **Full-gate repairs:** c-0008a lacked the 2×2 transform matrix (the variant writer now builds
  the exact quarter-turn matrix; record repaired) and 31 sampled extra-curves records lacked the
  conversion slot (repaired); `llms_full.py` was regenerated after AGENTS.md changed. Register
  rows 70 and 71.
- **Their emblem artifact:** `workbench/emblem-stations.json` was truncated mid-write because
  `scripts/emblem_stations.py` serialized `Fraction` bounds; the generator now writes floats for
  the bounds, the file is rebuilt, the format is in `FORMATS` and `state/DATA-int.md`. The data
  audit is green.
- **Next:** the operator's look; the rational-`t` control replaces the percent slider later.

## 2026-11-23 (the glue-ready Tschirnhausen pieces) — the sources named

- **Finished `workbench/side-tests.html`'s Tschirnhausen section** (`scripts/side_kinds.mjs`):
  six pieces — the whole curve, the loop (node at t = ±√3), the two outer arms, an arm trimmed at
  t = 2, and the mirrored arm — each with its ends as exact fractions and its slope printed. At
  a rational t the point and the slope are both rational, so a piece can be cut there; the
  node's slope is ±√3, so a join there needs the quintic (`state/SPEC-glue-int.md`).
- **No written spec existed for side-tests.** Searched `state/`, `docs/`, `TODO.md`, the handoff
  and the plan; the page is generated and was a comparison bed. The literal ask was followed.
- **`/gothic/` now names the four source pages**: extra-curves, side-tests, glue and class V, so
  the place the operator looks for curves says where the non-records live.
- **The pieces are Study rows.** `curl`-free report: `node scripts/register_studies.mjs` says
  "6 wanted, 0 missing" — the six Tschirnhausen pieces name `workbench/side-tests.html`, the four
  Tschirnhausen records are `in-progress`, and `/extra-curves/` proposals are studies. They are
  rows in the database, not fake plate records and not loose drawings.
- **Open:** how a studied curve becomes a plate record (the operator's call); the glue join at a
  node is the quintic action in `state/SPEC-glue-int.md`.

## 2026-11-24 (the G3 quintic, in TypeScript) — the glue joint

- **Built:** the glue sandbox's quintic kind (`app/src/lib/glue.ts`): six control points, P2/P3
  from a 4×4 solve of the signed curvature and rate conditions at both ends; the page takes κ and
  dκ/ds at each end and prints all six numbers (slope, κ, rate ×2); the loop-free straight glue is
  a declared fallback.
- **Proved:** `tests/js/glue.test.ts` — the stated case (slopes 3/4 and −7/24, κ 0.5/−0.25, rate
  0.1/−0.2) matches all six at 1e-9; a zero-target straight glue is exact; the cubic tests still
  pass.
- **TypeScript:** the operator's rule (2026-11-24) — `glue.js`→`glue.ts`, `glue-sandbox.js`→`.ts`,
  `glue.test.mjs`→`.test.ts`; `scripts/test.py` now runs `.test.ts` as well; the ai-news excerpt
  path follows.
- **App check:** red on another agent's in-flight trim files (`src/pages/api/trim-curve.ts`,
  `src/lib/reduction/reduce.ts`), not on the glue files; the `/glue/` page check is green and the
  probe prints the six numbers with no console error.
- **Next:** the quintic's own loop mode; then the named Python→TS ports (`state/PLAN-int.md`).

## 2026-11-24 (the crossing counter in TypeScript) — the core, ported

- **Built:** `app/src/lib/crossings.ts`, the twin of `curve_lab/crossings.py` — grid buckets over
  the segments, the same strict-orientation test, the same pair count (a triple point is three).
- **Proved:** `tests/js/crossings.test.ts` — 50 random walks match the brute force; a figure-eight
  is one pair; a hand-made triple point is three; the stored path records (c-0273, c-0288,
  c-0274) agree with the Python counter's pinned numbers.
- **Gate:** `scripts/test.py` ran the `.js`/`.mjs` and `.ts` groups in one invocation, which lost
  the ESM detection for `.ts`; the two groups now run in separate invocations and the TS group
  (glue, crossings, trim) is 14 tests green.
- **The Python twin stays** for `scripts/crossing_audit.py` and its peers until those move; the
  operator's list has the three scripts and the register next.
- **Boundary state:** the app check is 0 errors (their trim/reduce files fixed); the fast gate's
  two reds are theirs — `data/README.md` states 403 rows where the files hold 405, and
  `TrimCurveTest` invokes `node` in a way that cannot load `.ts`. The glue/crossings tests and the
  `/glue/` page check are green.

## 2026-11-24 (the analysis in TypeScript) — the port that retires the Python

- **Built:** `app/src/lib/curve-analysis.ts` (the exact metrics from `measure.ts`, the sampled
  spine at 240, the crossing pairs from `crossings.ts` with the coarse/fine stability) and
  `scripts/analyse_curves.ts` (the CLI: `--limit`, `--check`, `--out`).
- **Proved:** six records (rows, path, Tschirnhausen, classical, mobile, heart) deep-equal the
  committed JSON; the pinned c-0262 = 9 crossing pairs; the full run is 405/405 rows with only
  last-decimal float differences on five huge figures and one semantic change — c-0217's two
  pairs at a near-stationary point were a linspace-vs-midpoint artifact and are gone. The TS
  output is now the record (`workbench/curve-analysis.json`); the Python script is retired.
- **References:** `state/DATA-int.md` names the `.ts` writer; `similar_curves.py` follows.
- **Next:** `scripts/root_search.py`, then `coupler_curves.py`, then the register.
- **The long form for the operator:** `/chat-display/recent-work/` (the two days in one page:
  the gothic desk, the quintic, the Tschirnhausen pieces, the TypeScript ports, the two reds that
  are the other agent's, and the next actions).

## 2026-11-23 (the cut desk landed; the fold, the tune strip, the hub stills)

- **Landed this session, each with its hash:** the rail crossings (`1f4ce27f`), the tune page's
  readout and other-kinds strip (`39308c52`), the hub's stills, notes menu and no live frames
  (`595cb33b`, `cedd703b`, `fa86202a`), the fold record and measure (`9f832662`), the branch rule
  in every drawing and the figure (`d791a41e`, `7091f369`), the cut desk at `/cut/` and
  `/cut/<uid>` (`5d0208f6`, `c1c69719`, `1f7cbf59`), side values before saving and the safe
  rename (`69b490c0`), and the save that survives the reload (`6e458d6d`); the shell's half-inch
  margin is `3dd2fca0`.
- **Measured this session:** register **25 tests OK** (15:5x); a cut saved in a browser, the page
  reloaded and the banner named the new uid; a cut saved with 3 / 4 / 0.5 / s kept those values;
  a rename to `tulip-top` followed the registry, the set, the export and the figure index, and
  `amper` was refused by `c-0001`. c-0274's line cut: top 2 open runs, bottom 1.
- **Measured at the block:** register **25 tests OK** (160 s, most of it the plate renders in
  `PlateRailCrossingTest`); fast suite **15 modules, 162.8 s, no failure**; database
  **394/394/394**, matching the registry (the other agent added one curve today).
  Carried: the green runs reported earlier in this block's own text.
- **At the block:** HEAD `87cf66c7` (the other agent's gothic desk, after this session's
  `6e458d6d`); local 4321 **200**, 8003 **200**. The working tree carries the other agent's
  uncommitted plate renders, `ai-news/`, `AppNav`, `piece.ts`, `plates.astro` and the figure
  sprint; none of it was staged or reverted.
- **Next move:** the 11 classical curves still missing (`state/GAPS-int.md`): name them, add
  three as sampled records with figures and plates.
- **Tried and rejected:** matching the sidechat window by its title — OpenCode replaces it with
  the session title, so the AX name match never finds it (use the process id); authoring a cut as
  a closed shape — every cut is open runs, stored as branches; reporting a cut save from the DOM —
  the dev server reloads on the registry write, so the result travels in the URL.

## 2026-11-23 (the save that answers, the dot cut, the flags, the two rolls)

- **The cut save was dead, not missing.** `createVariant` wrote the record and then awaited the
  plate and figure renders inside the request (up to 180 s each); the browser sat on a pending
  POST, the dev server reloaded, and the operator saw "cutting…". It now returns after the
  database and the exports; `scripts/render_saved_curve.mjs` renders both in a detached child
  and logs to `state/jobs/render-saved.log`. Clicked at `c-0274`: POST 200, banner
  "c-0274a saved — 5.458 units kept, 3.426 dropped", plate 11 s and figure 22 s later. Probe
  removed; 394/394/394. Commits `f6c99a02`, rows 64–65.
- **A dot cut shows the arc.** The preview was hard-wired to the line halves, so "at dot 1"
  drew a line cut. `previewCut` now returns the chosen cut (deep-equal to `cutAt`); the form
  restores its mode, arc and name after a preview. `tests/js/cut-doubles.test.mjs`: 9 pass.
- **The PNG flag.** `Curve.pngIgnored` (default true) and `Curve.status` (kept, in-progress,
  temporary, proposed); a `Study` table for page-only curves. `scripts/curve_pngs_git.mjs`
  follows the flag: **764 tracked PNGs untracked** (371 plates, 393 figures), files kept on
  disk; 766 files, 411 rows, 0 kept in git. 17 studies: 11 `/extra-curves/` proposals and six
  Tschirnhausen pieces on `workbench/side-tests.html`; `c-0398`–`c-0401` are in-progress
  (`/class-v/`). `/glue/` stores no curve — computed from two typed slopes — and the check says
  so. Commit `61979159`.
- **Listening, made durable.** `state/ASKS-int.md` (Tier 0) + `scripts/check_asks.py`; the
  /said/ rolls use `scripts/said_checklist.py --who me|deep2`, and sidechat has its own
  `state/SAID-DEEP2-CHECKLIST-int.md` (30 statements, 4 proved, 11 open). Commits `2afea416`,
  `7deef14a`, `2a050b05`.
- **At the block:** register **28 tests OK**; database 394/394/394 plus 17 studies; local 4321
  **200**, health `node v24.22.3`, `astro 7.4.13`.
- **Next:** the 11 classical curves still missing (`state/GAPS-int.md`): name them, add three as
  sampled records with figures and plates.

## 2026-11-23 (the named curves: 11 missing → 0)

- **Nine records added, sampled from the generators' own equations:** c-0420 semicubical
  (Neile's parabola), c-0421 kappa (Gutschoven), c-0422 strophoid (right, loop at the node),
  c-0423 pear (cusp at the origin), c-0424 piriform 2x (two branches), c-0425 bean (two
  branches), c-0426 heart (the smooth sextic, two sampled halves), c-0427 squircle (one closed
  sampled path), c-0428 rounded square (3208 stations, four edges and four exact quarter arcs).
- **`add_classical.py` reads the sampler branches, not only control rows.** The curves with no
  parametrisation (heart, squircle, cruciform) were refused as "no drawable branch" before; a
  multi-branch record stores `path` (concatenated) and `branches`, as c-0416 does.
- **The count was wrong, and now it is not.** `curve_gaps.mjs` took every `dict(key=…)` block as
  a named curve; the speed examples "quartic" and "sextic" were never named. It now takes NAMED
  blocks with an equation: **29 named curves, 0 missing.** Register row 66, `GapsNamedTest`.
- **At the block:** 403 curves, database 403/403/403, figure index 403, 8 studies. Plates and
  figures rendered per curve; the crossing indexes merged, not replaced.
- **Known reds, not this row:** `test_data_audit` (the other agent's uncommitted
  `data/emblem-stations.json` has no registered stamp) and `test_hub_stills` (lab, book,
  ph-nth-sandbox and finder stills older than their page sources). The figure-index failure seen
  in one run was a race with the other agent writing the registry; it passes in isolation.
- **Next:** the book set (`state/PLAN-int.md`), unless the operator sets another direction.

## 2026-11-23 (the book set finished; the guards that hold the data)

- **The book set is complete and checked.** 22 curves had no 3000 px plate (c-0398..c-0419);
  rendered. `scripts/check_book_plates.mjs` reads each PNG header: **403 plates, every long side
  3000 px, every pHYs 300 dpi**. `BookPlateTest` runs it; register row 68.
- **The PNG flag has a one-line switch.** `scripts/set_png_flag.mjs <uid> keep|ignore` writes the
  row and runs `curve_pngs_git --write` in the same act. Proved on c-0420: keep staged its plate
  and figure (2 tracked), ignore untracked them (0); the check is back to ok — 806 PNG files,
  411 rows (403 curves + 8 studies), 0 kept in git.
- **A rebuild cannot eat the registry.** `scripts/curve_registry.py --write` renumbers uids, so
  it would have dropped 141 records (the seven curated finds among them). It now exits 2 and
  names them unless `--force`; `RegistryRebuildTest` runs the real write and requires the file
  unchanged. Register row 67.
- **The gaps page tells the truth at zero.** Title no longer says "the 371 curves"; at 0 missing
  it says so in one line and the candidate list starts at the empty cells.
- **The first empty-cell run:** `parametric_search.py --cell 0,4 --n 600` found 0 of 600 in
  (0 crossing pairs, 4 inflections). Recorded in `state/EXPLORATION-int.md` §7 as a sample, not
  a proof; the next step is a graph-shaped family (real coefficients, degree 5+). The `--cell`
  option is new and scans every candidate with the exact core.
- **Housekeeping:** `workbench/side-tests.html` got the draft A badge by `scripts/stamp_draft.py`
  (it was the one page without it); `data/README.md` names `status` and `pngIgnored`; the reading
  counts and `llms-full.txt` are regenerated.
- **At the block:** 403 curves, database 403/403/403, 8 studies; register green for the checks
  added today. **Known reds, other agent's work:** `test_data_audit` wants
  `data/emblem-stations.json` in `FORMATS`; `test_hub_stills` wants lab, book, ph-nth-sandbox and
  finder stills rebuilt after their page edits.
- **Open question for the operator:** `frames_build.mjs` now selects **231** curves (the kept set
  grew) where `state/FRAMES-int.md` records **90**. A `--write` would render 924 thumbnails and
  triple the tracked frames set; not run.
- **Next:** the book set or the frames decision, whichever the operator prefers.

## 2026-11-23 (the measures: all 403, the peak, the lock)

- **Every curve is measured.** `scripts/analyse_curves.py` ran over the whole set (it was a
  262-curve snapshot): **403 rows, 214 exact**, loaded into the database (403 written, 0
  removed). `state/SIMILARITY-int.md` and `state/GAPS-int.md` regenerated from 403 curves. The
  empty cells survive the full measurement: **77 of 117**, same examples (0,4), (0,6), (0,7),
  (0,8), (1,7), (1,8), (2,0), (2,2).
- **The (0,4) cell is not empty in nature.** 0 of 600 looping candidates and 0 of 600
  small-coefficient graphs had 4 inflections; a constructed `p''` with roots 1/10, 3/10, 1/2,
  7/10, 2 integrated twice gives **4 inflections, 0 crossings**, grid 2162160000000, bend 1.0.
  Written in `state/EXPLORATION-int.md` §7 with the polynomial. Whether to record a plain graph
  is the operator's design call.
- **`maxCurvature` was 0.0 on all 403 curves** — a documented placeholder that read as data;
  `curvature_max` existed and was never called. Now computed: 400 numeric, 3 null at cusps, 389
  distinct, median 95, max 665k. `MaxCurvatureTest`, register row 69.
- **The save renders one at a time.** The detached render child made overlapping saves possible;
  two `--only` runs would merge the figure index from a stale read and drop a curve. A lock
  directory (`scripts/lib/render-lock.mjs`) serialises the two renders; the request still
  answers at once. `tests/js/render-lock.test.mjs`, register row 72; proved on c-0420.
- **Data docs guarded:** `data/README.md` said curves.json has 272 rows (403 now), metrics 262
  (403), jobs 3 (2), messages 6 (8). `DataReadmeCountsTest` compares each heading with its file.
- **`scripts/recheck.py`: 65/65 pass**; `state/ACHIEVEMENTS-int.md` regenerated.
- **Another agent is in the same files:** register rows 70–71 (the gothic sampled cut, 31 sampled
  extra-curves records) are theirs, and their page edits keep `test_hub_stills` and
  `test_data_audit` red (emblem-stations.json). Nothing of theirs was staged or reverted.
- **Next:** the frames decision (90 vs 231) or the book set, whichever the operator names.

## 2026-11-24 (the root lab can search)

- **`/roots` has the two axes the TODO asked for.** A second mirrored pair `p₂/q₂` (0 = off) and
  the x row `A + B(t² − t)` (default 1, 2 — the known good one). The presets reset both new axes
  so a known curve is still one click away.
- **The maths is pinned.** `tests/js/root-lab.test.mjs` (5 pass): the default curve is unchanged;
  v is anti-symmetric about t = ½ and u symmetric, so the curve mirrors about its vertical centre
  (`x(t) + x(1−t) = x(1)`, `y(t) = y(1−t)`); a second pair adds two roots to v and none to u;
  `B = 0` still mirrors.
- **The page's controls reach the maths, proved in a browser:** `scripts/check-roots.mjs` moves
  p₂ to 5 and B to 4 and requires the facts line to say `pair 2 5/7` and `x row 1 + 4(t² − t)`.
  Added to the `--browser` checks.
- **The Python twin follows:** `scripts/root_search.py --second P/Q --x A,B`. Its exact grid is
  slow at the higher degree (a second pair makes v degree 8), so a `--second` run needs a longer
  window than the default.
- **State:** 403 curves, database 403/403/403, 8 studies; register green for the new test.
- **Next:** the frames decision (90 vs 231) is still the operator's; the book set otherwise waits.

## 2026-11-24 (one crossing counter; the coupler sweep comes back empty)

- **One crossing counter.** Seven scripts had their own double loop over segment pairs;
  `curve_lab/crossings.py` buckets the segments in a grid and applies the same strict test.
  `tests/test_crossing_count.py` compares it with the brute-force loop on 25 random polylines and
  pins the figure-eight, the circle and a vertex touch. The _original_ `tests/test_crossings.py`
  (the audit of stored numbers) is untouched.
- **The coupler sweep is fast and empty.** The 729-linkage sweep went from minutes to **6.7 s**;
  a `--wide` run of **24,000 linkages** also finds **0 curves with 4+ crossing pairs**. So this
  family, sampled this way, has no knots: the classic three-node couplers need their own ratios,
  not a grid. Recorded in `TODO.md`.
- **State:** 403 curves, database 403/403/403, 8 studies. Register green; the new count test is in
  the fast module list.
- **Next:** the frames decision (90 vs 231) still waits for the operator.

## 2026-11-24 (the trim desk: legs off at rational fractions of t)

- **`/trim/`** is the desk the operator asked for: cut any curve's legs off at two fractions
  `t = p/q` (t = 0 first station, t = 1 last). The stations between the cuts are kept, the legs
  are dropped and drawn dashed, and the two cut points sit exactly on the fractions on the stored
  segment. Decimals are refused; `from` must come before `to`; a record with branches is cut per
  branch. Maths `app/src/lib/trim-curve.ts`, page `app/src/pages/trim/[uid].astro`, save
  `/api/trim-curve` → `createVariant`, script `trim-desk.ts`, checks `check-trim.ts`.
- **The list follows the operator's order:** the **196** curves on `/plates` lead, in the plates'
  own star order (`isKept` + `orderPlates`, the calls the plates page makes); the **209** other
  cuttable records follow by uid; cards say `plates`. A rows record is **sampled** with the
  plate's own sampler (700 stations) and the saved record says `fromRows`.
- **Proofs:** c-0274 1/4→3/4 kept 95 stations, dropped 94; 1/3→2/3 kept 63, dropped 126; c-0001
  (rows) 700→351; c-0416 (four branches) 1/5→4/5 kept 241 per branch; and one save **clicked in a
  browser** on c-0274 (1/5→4/5, 113 kept, 76 dropped, banner and no page error). Each probe was
  removed; the parent is never touched.
- **Fault found by the branch probe:** a trim with branches saved the line-cut metadata
  (`runs`, "cut across a line") because that block ran after the trim block. It now returns early
  for a trim; register 74, pinned in `app/tests/desk-tune.test.mjs`.
- **Faults found on the way:** the **preview button saved** on both the cut desk and the trim desk
  (register 73); the tsconfig covered only six `.ts` files, so new TypeScript was transpiled but
  not checked — now `src/**/*.ts` under `astro/tsconfigs/strict`, and `prebuild` runs `astro
  check`. Two faults in already-migrated files fell out: `glue-sandbox.ts` missing the `Point`
  import, `reduce.ts` typing `reduceAt` as the full `ReducedCurve`.
- **Language:** AGENTS and `state/PORT-int.md` now say new code — and any `.js` being changed — is
  TypeScript; DeepSeek2 owns the existing Python/JS migration. The trim desk is the first TS
  example (lib, page script, API route, test, browser check).
- **Every branch's two cut points are marked** (eight marks on c-0416), not one pair for the first
  branch; the test pins `marks.length === 2 × branches`.
- **The data followed the two new records:** `analyse_curves` ran over 405 (it had stopped at
  403), 405 metrics loaded, similarity and gaps regenerated; `data/README` counts are the files'
  own. The register's node tests now use `~/node24` — a bare `node` on PATH could not run the
  `.ts` test and failed it.
- **State:** 405 records, database 405/405/405, 8 studies, 810 PNG files all accounted for;
  `npm run check`: 0 errors; register 37 tests OK.

## 2026-11-25 (the suggestion, the turned curve, the quiet plates, the image policy)

- **The trim desk suggests the cut before saving.** A leg is the constant-curvature run at an
  end; it ends where the curvature leaves that run (or the run crosses the curve); the suggestion
  pulls back 0.5 % of t, caps an end run at 45 % (longer is the body), and snaps to the smallest
  **p-triple** pair that clears it. Measured: c-0022 **7.0 % → 3/37 … 34/37**; c-0001 and c-0429
  **8.3 % → 3/37**; c-0274 (closed) **1.1 % → 1/61**. Thin presets above 1/25: 1/61, 1/41, 1/29,
  2/37, 1/17, 1/13. **use the suggestion** fills the fields; nothing saves until the button.
  (`measureLegs` + `recommendTrim` in `app/src/lib/trim-curve.ts`; tests and `check-trim.ts`.)
- **Back to the plates** after a save is a button to `/plates#<uid>`; the lead has the same for the
  parent. The anchor lands on the card, not the top of the page.
- **c-0022 turned 180°** so its legs go up, matching its trim. The plate turns by the record's
  transform; the desk's saved turn now wins over it (that is why the turn slider looked dead). The
  plate and figure are re-rendered.
- **The plates page no longer reloads under the reader.** Vite treated every background
  plate/figure render written into `app/public` as a full page reload; the watcher now ignores
  `plates-web`, `figures`, `frames`, `ornaments`. Proved: a plate write with `/plates` open
  causes no navigation.
- **Images:** the per-save renders are ignored (`plates-web`, `figures`, `frames`); the stable sets
  are tracked again (`curves`, `hybrid-figures`, `extra-curves`, `hub` stills, `workbench/figures`
  — 1,063 files); `book/bordered` stays (one commit, 18 Nov).
- **Probe repairs:** `book_kept.mjs` regenerated (203 kept, 0 missing); the data README counts set
  to the files' own (curves **412**, metrics **406**); the four stale hub stills regenerated.
- **Known red:** `app/tests/formula.test.mjs`, "every printed rows formula reproduces the stored
  speed rows" — it meets a path record whose formula reads "polyline through 631 stations" (the
  c-0008a / u-bowl-gothic family). A data-or-test decision, not a renderer fault.
- **Metrics are 6 behind** (406 of 412): run `node scripts/analyse_curves.ts`, then
  `node app/scripts/load-analysis.mjs`, then export.
- **At the probe:** HEAD **4515f906** (before this block); registry **412**, database
  **412/412/412**; local **4321** and **8003** both **200**; register **36 tests OK**; app tests
  green except the formula red; the fast suite's only red was the four hub stills, regenerated and
  re-checked green.
- **Next:** settle c-0022's shape — the plate and figure agree with the stored rows (`x' = 1`,
  `y' = −5 + 46t − 108t² + 72t³`, drawn as a PH pair), so if the shape is wrong the record is,
  not the drawing.

Tried and rejected: writing the mirror into the end field while the start fraction was typed —
it fired as you clicked into the end field and appended the value (`2/32/3`); replaced by the
**mirror the end** button and the presets. (2026-11-24)

## 2026-11-26 (c-0022 settled; the gate tidied before the handoff)

- **c-0022's shape is settled, and the record was right.** The stored rows are `u = 1`,
  `v = 72(t − 1/6)(t − 1/2)(t − 5/6)`, the exact `wave3` definition. The **figure** was wrong: a
  rows record has no stored `path`, `branchesOf` returned an empty list, and the catch drew one
  bare half — that is the shape the operator called wrong. `centralPaths` now falls back to the
  record's speed rows, so the diamond's mirror half is back. `tests/js/figure-rows.test.ts` (2
  pass); register row 76; DESIGN entry. The figure index is **412 entries, 0 failed**, c-0022
  `failed: false`. The plate stays a single spine-plus-rails curve, as designed.
- **The formula test is green by its own rule.** It filtered on `speedX`, which caught `c-0008a`
  (a gothic cut keeps its parent's rows but prints "polyline through 631 stations"). It now
  filters on `kind === "rows"` and says why in a comment; **213 rows records** are checked.
- **Metrics caught up: 406 → 412.** `analyse_curves.ts` → `load-analysis.mjs` (412 written, 0
  missing) → `export-data.mjs`; `data/README.md`'s metrics row is 412, so
  `DataReadmeCountsTest` is green.
- **The five trim records are whole.** `c-0028a`, `c-0057a`, `c-0057b`, `c-0057c`, `c-0058a`
  each have a 3000 px print plate and SVG in `book/print/`, a figure, a web plate and a metrics
  row; `cuts.json` and `rail-holes.json` gained only those five (merged, not replaced).
- **The span-width fix has a TypeScript guard now.** `piece.ts` no longer refuses a width on a
  span trace and no longer doubles the layer; `tests/js/piece.test.ts` (3 pass) builds two rails,
  two caps and one spine from `ink/a` and checks the name stays `ink/a`.
- **Book path comments repaired.** A find/replace had left `book/old-old-plates.json` in
  `scripts/old_plates_export.mjs`; the comments now name `book/old-plates.json` and
  `book/old-plates/`, which is where the files actually are.
- **Measured at the gate:** the register in TypeScript (`node --test tests/test_regressions.ts`)
  **36 tests, 36 pass, 4.2 s**; the Python twin 36 pass in 27 s at focus. `npm --prefix app run
  gate`: **103 app tests, 6 TypeScript tests, 0 fail**, `astro check` clean. `scripts/test.py
  --fast`: 14 modules, 4.5 s, one red before the metrics fix and green after.
- **Open question, not changed:** `AGENTS.md` names the Python register command (49 s) while the
  gate runs the 4 s TypeScript twin. Both pass; pick one before the next port row.
- **Next:** `/fhandoff` for the next block; the queue resumes at `scripts/root_search.py` →
  `scripts/coupler_curves.py` (TypeScript), then the register's Python twin.

## 2026-11-26 (the window opened as sidechat; the register command was dead in five places)

- **The mix-up was a resumed chat, not a bad config file.** The window was a new session
  (`ses_de4fcbdf9ffehZJtdvC4FarfhS`, 22:18:48) that **restored the previous conversation**, so it
  inherited that chat's sidechat agent and the sidechat prompt; an `agent-switched` event at
  22:20:35 records the change to `build`. Proved from `session_message`, not from the window title.
  Config so a fresh session starts clean: `default_agent: "build"` in both
  `~/.config/opencode/opencode.jsonc` and `~/.config/opencode/sidechat.json`. The key is real —
  the live schema at `opencode.ai/config.json` defines it as "Default primary agent to use when no
  session agent is selected", so a **resumed** session still keeps its own agent.
- **The register command was dead in five places**, not one: `AGENTS.md` (twice), `fhandoff.md`,
  `sfocus.md`, `shandon.md`, and `state/REGRESSIONS-int.md` step 4. `tests/test_regressions.py`
  was ported on 2026-11-24 and no longer exists, so the documented command raised
  `ModuleNotFoundError`. All five now say `node --test tests/test_regressions.ts` — 36 tests,
  4.8 s, measured this session. `llms-full.txt` was regenerated by its own script, not hand-edited.
- **The next pointer was stale twice.** It named c-0022 (landed 2026-11-26), and it named a first
  port of `root_search` / `coupler_curves` when both `.ts` twins already exist (2026-11-24). What
  is left is retirement and registration, and that is the new next action. `PLAN-int.md` row 6
  says the same.
- **The tree is clean and the push landed.** Four uncommitted artefacts were landed rather than
  reverted — `c-0429`'s missing `conversion` block and the two sandbox build stamps at 22:12;
  `scripts/sync-data.sh` does not stage those, so they were not the sync job. `origin/main` is at
  `841c40b9`, 0 ahead, 0 behind.
- **At the gate:** `scripts/test.py --fast` — 14 modules, 3.8 s, green; register 36 pass 0 fail;
  database 412/412/412, matches the registry (carried, checked 22:30); remote CI not polled.
- **Next:** close the two ports — run the `.ts` twins on the same fixtures, delete
  `scripts/root_search.py` (no Python consumer), and give each port a `state/PORT-int.md` row
  naming `tests/test_crossing_calibration.py` as `coupler_curves.py`'s last consumer.

Tried and rejected: committing the four stray artefacts as one "housekeeping" commit — the
sandbox stamps and the seed slot are generated output, the doc fixes are not, so they went in
separate commits with separate messages. Also rejected: deleting `scripts/coupler_curves.py`
because its `.ts` twin exists — a Python test still imports it, so it is registered, not removed.

## 2026-11-27 (the quintic programme: one contract, two workstreams)

- **The split is written and working.** DeepSeek2 owns the Inkscape extension (`inkscape/quintic_*`),
  this side owns the generator, chains and shapes; the middle is a versioned contract,
  `format/quintic.schema.json`, format **`curve-lab.quintic/1`**, with
  `tests/js/quintic-data.test.ts` as its runnable form (8 tests). Ownership and the four facts both
  sides may rely on are in `state/RESPONSIBILITIES-int.md` §7.
- **200 six-point curves, ten mathematical families and ten of the canon** (parabola, bowl, S, C,
  hyperbola, cusp, wave, loop, flattened arch, tangent rise; cyma recta and reversa, echinus, volute
  quarter, ogee arch, rocaille, acanthus, arabesque, trefoil, Vitruvian scroll). Sheets: `Fig. QG1`
  and `QG3`; clean six-node paths for the extension: `QG2` and `QG4`.
- **The limit is measured, not guessed:** one polynomial quintic holds one lobe (fit 0.07–0.50 grid
  units on cyma, echinus, volute, rocaille) and **fails on multi-lobe forms** (2.0–2.4 on trefoil,
  arabesque, acanthus). The canon therefore splits into arcs (mouldings, volute, tracery) and single
  quintics (scrolls, lobes). `state/EXPLORATION-int.md` "The classical canon" has a first step per
  line; `state/QUINTIC-CONTROLS-int.md` records which standard setups are exact (degree elevation)
  and which need weights (conics).
- **Chains, measured before solved:** `Fig. QC1` places four spans by rigid motion, so G1 is exact;
  the join residual is the difference of the two frames. **Cyma reversa → cyma recta is G3** to the
  six decimals stored — the classical compound moulding — and the other two joins are G1 with Δκ
  39.8 % and 47.2 %. **The arithmetic:** an open chain keeps 2 degrees of freedom (the end handles);
  a closed chain keeps none.
- **A closed shape exists:** `Fig. QX1`, a four-span ring fitted to a circle (radial error 0.325 grid
  units on radius 60), G3 at every join, `closed: true`, winding ccw — the first record in the tree
  that uses that branch of the contract.
- **The fullness fixture:** `Fig. QF1` and `workbench/quintic-fullness.json`, five guides × α = 0, ¼,
  ½, ¾, 1, so the extension can be checked point for point. Its guard pins α 0 = the chord, α 1 = the
  guide, α ½ = the midpoint, endpoints fixed.
- **One copy of the maths:** `scripts/lib/quintic-geometry.ts`. Proved by byte-identical outputs
  (shasum) before and after the refactor.
- **At the gate:** `tests/js/quintic-*.test.ts` 25 pass; register 36 pass; `scripts/test.py --fast`
  14 modules, 3.5 s, green; tree clean; `origin/main` = `c6ad581b` before this block.
- **Next:** source one real moulding profile (a cyma or echinus from a published plate) and print the
  fit error against _it_ — until then the ornament fit errors measure my own target, not the canon.

Tried and rejected: drawing the chain as a 21-point polyline — replaced by a six-span cubic chain,
because a zigzag through correct points is a wrong picture. A hand-made quarter "arc" for the ring —
16 % off a circle; replaced by a least-squares fit to the true circle, 0.54 %. Calling the ring G1
because rotation is rigid — the maths says G3, and the note now says G3. Letting each script keep its
own copy of the Bézier maths — moved to one module, proved by identical output hashes.

Later in the same session: the data contract caught the five new workbench JSON files
(`test_data_audit`, 68 files vs 63 stamped). Four are datasets and are registered in
`curve_lab/datafile.py` + `state/DATA-int.md`; the JSON Schema is not a dataset, so it moved to
`format/quintic.schema.json`. `scripts/check_quintic_contract.py` now reads the contract from
**Python**, which is the side the extension lives on, and `tests/test_quintic_contract.py` runs it
in the suite. Final gate: quintic tests 25 JS + 4 Python, register 36, `--fast` 14 modules green,
`data_format --check` 67/67 stamped, tree clean at `e11ba983`.

## 2026-11-27 (the Side Chat window opened Build)

- **The fault, as the operator saw it:** "when i clickk the sidechat icon, it comes up as 'side chat'
  in the top name but 'build - deepseek' in this box" — the window title was right and the agent line
  was wrong.
- **Why:** `default_agent` in `~/.config/opencode/sidechat.json` is not the lever. The shared service
  applies **its own** config (`opencode.jsonc` → `default_agent: "build"`) to every new session, so
  `opencode --session <new id>` came back `"agent":"build"`. Proved with a throwaway TUI session on
  the shared service, created with `--session` alone.
- **The fix, in the launcher** (`~/Applications/Side Chat.app/Contents/MacOS/run`): it creates the
  session before the TUI opens it — `POST /api/session` with `agent: sidechat` — and switches the
  agent on a resumed id (`POST /api/session/<id>/agent`). Proved the other way: a session created
  that way ran as `"agent":"sidechat"` and its reply began with the sidechat prompt's `---` rule.
  Guard: `SidechatWindowTest` in `tests/test_regressions.ts` (row 77); a fake launcher without the
  two calls fails it.
- **Removed:** the dead `SIDE_CHAT_MODEL` variable — the launcher never read it, and the comment
  claimed it did.
- **Next:** unchanged (`state/PLAN-int.md`).

## 2026-11-27 (the internet monitor is running)

- **The ask:** "i need a program that is always on to monitor the internet"; "it should be not
  handrolled, able to measure when speeds go down from 40 mb to 6"; "can you run networkquality
  all the time and log it and keep an eye for when opencode drops?"
- **What runs:** the `local.netmon` LaunchAgent runs `scripts/netmon/daemon.ts`. Every 10 s it
  resolves `opencode.ai` and opens TCP 443 — the layer the operator's
  `getaddrinfo ENOTFOUND` failure sits in — and records SSID, channel, RSSI, noise and rate
  beside every probe. Apple's `/usr/bin/networkQuality -s -c` runs at start-up, every 6 h, and
  15 s into a drop (at most once per 10 min). `report.ts` prints the story; `sample.ts` takes a
  reading by hand.
- **The cost was measured before the timer was chosen:** one run moved **580 MB** (151 down,
  430 up) at 36/155 Mbit/s. Apple's test is built for occasional use, so a 10-minute timer was
  rejected: it would be ~28 GB a day. `NETMON_SPEED_MS` is the knob, and a start-up sample is
  skipped when one is already newer than the interval (a crash loop cannot re-test).
- **A unit trap, measured and fixed:** the first read of `netstat -ib` summed three `en0` rows
  (link, IPv6, IPv4) that carry identical counters, tripling the bytes, and `dl_throughput`
  briefly looked like bytes/s. The corrected run — 42.15 MB in 17.5 s = 2.41 MB/s — matches a
  24.85 Mbit/s peak, so the field is bits/s; `tests/js/netmon.test.ts` pins it ("1,000,000 bits
  per second is 1 Mbit/s").
- **Live data:** the Mac was on `FoxwoodsPublicWiFi` when the monitor started (the home NETGEAR
  network was seen earlier in the session), and it moved from channel 36 to channel 1 within
  that network at 17:13 — the access-point-change event the report now counts. One healthy
  sample: 114.4 Mbit/s down, 138.3 up, −58 dBm. Two runs during the outage ended
  `NSURLErrorDomain/-1001` at 1.1 Mbit/s or less.
- **Proved at the gate:** 9 netmon tests pass; the register 37 pass; launchd brings the daemon
  back after `kill` (pid 21670 → 21783 in ~6 s, inside its 10 s respawn throttle).
- **Next:** read `report.ts` after a few hours. The per-network table separates the home NETGEAR
  link from the public one, and every drop row carries the speed at that minute — that is the
  evidence for or against the repeater.

## 2026-11-27 (photos: two collections, one record, and the photos kept out of git)

- **The photo reduction is a working pipeline, not a plan.** `scripts/photo-reduce.ts` reduces a file
  through one set of rules (`scripts/lib/photo-process.ts`), from three doors: `--from-plan` (the Mac
  library), `--from-dir` (a folder or a zip), and `--run` (albums through AppleScript).
- **The Mac library is read from `database/Photos.sqlite`, not AppleScript.** Measured: AppleScript
  reports 272 albums and 99,162 items and **times out** counting albums; the database holds **8,557
  albums, 118,612 assets, 125 GB**, and **56,341 assets are in no album**. An album-driven export
  would have missed half the library. `scripts/photo-db.ts` writes `plan.jsonl` (112,095 readable,
  6,215 missing at the time).
- **The Android set arrives as Google Photos album downloads** — 131 zips, processed one at a time;
  `Copy of` is stripped, a junk album name falls back to `_by-year/YYYY`, and the zip's staging copy
  is deleted after the batch.
- **Duplicates are content, not names.** `hashes.jsonl` (sha256 → kept file) is loaded at every start;
  **4,410 duplicate rows** so far, and `aliases.jsonl` keeps **every name** a kept file answers to
  (39,378 files, 1,990 with more than one name). One file, all names.
- **`naming-plan.csv` exists and renames nothing** — 39,378 proposals of
  `<album-slug>-<original stem>`, with the rules written in `state/SPEC-photo-reduction-int.md` §11.
- **At the gate:** register **38 pass**; `check_asks` ok; tree clean apart from DeepSeek2's in-flight
  quintic-lab files. Photos are **git-ignored** (`photo-reduced/`, `photo-inbox/`, `_unzipped/`,
  `*.zip`, `IMG_*`, `*.heic`) — nothing personal is tracked until the operator chooses it.
- **Running:** the zip batch, which then resumes the Mac plan run; both stop at 5 GiB free and both
  are resumable. **Next:** review `duplicates.csv` and `naming-plan.csv`, then say whether the names
  are applied.

Tried and rejected: building a perceptual hash for near-duplicates — the operator's case is the same
bytes in two folders, which the content hash already catches. Driving the library through AppleScript
— measured to time out at 118k assets. Staging a full copy of the phone — 113 GB free cannot hold it.

## 2026-11-29 (the photo archive becomes a product: tags in Finder, a site, a showcase)

- **The photo pipeline is end to end.** `photo-db.ts` reads `Photos.sqlite` (118,612 assets,
  8,557 albums, **56,341 in no album** — AppleScript saw 272 albums and times out); `photo-reduce.ts`
  reduces straight from `originals/`; `photo-derivatives.ts` writes the public tier; `photo-site.ts`
  builds the site; `photo-publish.ts` publishes with rclone (dry run by default, rclone v1.76.0 in
  `~/bin`).
- **Measured, not assumed:** 137,530 kept rows, 137,526 distinct paths, **0 missing files**,
  **0 wrong byte counts** (`verify-photos.ts`); manifest validated by zod at **160,328 valid, 0
  invalid**; public tier at ~93 KB a file; palette PNG 16 colours beats grey JPEG on PNG sources by
  41 % and loses 6 % on JPEG sources.
- **Tags travel with the picture.** A sidecar `IMG_1234.jpg.tags.json` beside the file, the same words
  written to **`com.apple.metadata:_kMDItemUserTags`** (Finder tags, binary plist via `plutil`), and a
  tag desk at `/tag` → `/tag/<album>` with a full-size viewer, display names and custom tags.
- **The site** at `photo-public/_site` is static and relative: album index grouped by year, 1,173
  paginated album pages (largest 205 KB, was 5.5 MB), 240 px thumbnails at ~12 KB, tag chips.
- **`/showcase/`** — fifteen platform demos with no video or audio: `:has()`, container queries,
  subgrid, `oklch`, scroll-driven animation, dialog/popover/details, an Astro HTML fragment, a web
  component, anchor positioning, cross-document view transitions.
- **Tooling adopted with proof:** Biome (0 errors on the files written since), sharp (**−46 % bytes,
  2.7× faster** than sips), zod, fast-check (property tests incl. the rational parity fixture against
  Python's `Fraction`), `Dockerfile` for a build image.
- **At the gate:** register **38 pass**; `--fast` **14 modules, 5.7 s**, green; app 200, showcase 200,
  tag 200, photo site 200; HEAD = origin = `d4791571`.
- **The previous action did NOT land:** the 2026-11-27 handoff asked for a written verdict on
  `duplicates.csv` and `naming-plan.csv`. Neither file has a verdict; the names are still machine
  names. That is the next action, not a new project.
- **Next:** apply the naming plan — rename the kept files to the proposed human names, rewrite the
  manifest, alias and sidecar paths, rebuild the site.

Tried and rejected: a second tagging server (`scripts/photo-tagger.ts`) — retired when tagging moved
into Astro, so the sidecar writer exists once. `ClientRouter` in the page body — it swallowed the whole
showcase page; `@view-transition` does the job in CSS. Full-file fallbacks for missing thumbnails — one
page pointed at 3.3 GB of images. A repo-wide Biome format — 692 errors in code that predates the
tool; it needs its own commit when DeepSeek2's tree is quiet.

## 2026-11-29 (the naming plan is applied: 39,378 files, one path map)

- **The action:** rename the kept files to the proposals in `naming-plan.csv`, repoint the manifest,
  alias index and sidecars, rebuild the site. `scripts/photo-rename.ts` (rules in
  `scripts/lib/photo-rename.ts`) does it in one pass from one old→new map.
- **Measured:** 39,378 archive files moved (15.18 GB in place), 0 skipped; 42,017 manifest rows,
  41,828 alias rows, 25,150 hash rows, 210 tag rows and 218 `duplicates.csv` rows repointed; 39,351
  public copies renamed and 6,025 thumbnails re-keyed rather than rebuilt. 209 sidecars travelled
  with their files. Manifest row count unchanged at 160,328; 137,530 kept rows, **0 missing**.
- **The site shows the proposed names:** `hotels-mexico.html` prints `hotels-mexico-IMG_7008.png` and
  its neighbours; the build is 137,375 files in 669 albums.
- **The plan is partial, by date.** It was written 2026-11-27 with 39,378 rows; the archive has since
  grown to 137,526 kept files, so the rest keep their names. Applying the rule to the whole archive is
  a new proposal that needs the operator's word — it is not a repair of this one.
- **Guards:** `tests/js/photo-rename.test.ts` (10 pass: collision → `-2`, an unchanged file holds its
  name, a swap loses nothing, a missing file is skipped and not thrown, a stranger's file is never
  overwritten); register 38 pass; manifest 160,328 valid, 0 invalid.
- **Kept:** `manifest.jsonl.pre-rename`, `aliases.jsonl.pre-rename`, `hashes.jsonl.pre-rename`,
  `tags.jsonl.pre-rename`, `duplicates.csv.pre-rename`, `photo-public/manifest.jsonl.pre-rename`.
- **Next:** unchanged — publish the public tier needs a bucket choice, and the archive deposit needs
  the Internet Archive route; both are `TODO.md` "Going public" rows that wait on the operator.

## 2026-11-29 (the proof, the tiles, and two numbers that were wrong)

- **The proof for the naming plan is met:** `node scripts/verify-photos.ts` reads **137,530 kept
  rows: 0 missing**, 137,420 ok, 0 wrong bytes, 43 unreadable (pre-existing, sharp cannot open them),
  67 wrong size. Manifest row count unchanged at 160,328; `check-photo-manifest` 160,328 valid.
- **The 67 were all swaps, and are repaired.** Every one was a portrait HEIC recorded `3000×2250`
  while the file holds `2250×3000`. `--fix-records` now repairs exactly that class (lib
  `scripts/lib/photo-verify.ts`, test `tests/js/photo-verify.test.ts`, 3 pass), keeps
  `manifest.jsonl.pre-fix`, and still refuses to rewrite a byte count. Register row 81.
- **A second naming proposal exists and renames nothing:** `photo-reduced/naming-plan-2.csv` —
  137,526 kept files, **81,627 keep their name, 55,899 would be renamed**. Generating it found and
  fixed a real fault: the rule took the current stem as the original name, so a re-run proposed
  `bw-bw-copy-of-mass-0002` (134,852 renames, most doubled). The rule is now one function,
  `scripts/lib/photo-name.ts`, tested (5 pass, register row 80). Applying plan 2 is the operator's
  word, not a repair.
- **The site's thumbnail cache had never been filled** (10,120 of 137,375). `--thumbs-only` now writes
  tiles and `--shard i/n` runs it in parallel; `sharp` replaced `sips` (about 0.4 s a file per core on
  this Mac). The fill is running in four shards and is resumable; rebuild `photo-site.ts` once it
  lands. Register row 79, `tests/js/photo-site.test.ts` (4 pass).
- **At the gate:** register 38 pass; `check_asks` ok; app 200 (node v24.22.3, astro 7.4.13);
  commits `401719b4`, `870f32b8`, `ad53f555`, `8621ea21`, `768ebfd8`.
- **Next:** let the thumbnail fill finish, rebuild the site and check one album page; then the two
  photo rows that need the operator — apply `naming-plan-2.csv`, and pick a bucket for
  `photo-publish.ts`. The archive deposit is blocked by disk (41 GB archive, 18 GiB free).

## 2026-11-29 (the site is whole: every tile exists, and the weight is real)

- **The thumbnail fill finished:** 130,952 tiles written this run, **141,460 on disk (1.2 GB)** for
  137,375 pictures — about 13.7 KB a tile at 240 px q60, so some 4,000 are orphans of names the
  rename replaced (harmless; a prune is a later one-liner).
- **The site was rebuilt and checked:** 137,375 files in 669 albums, 1,546 HTML files, 44 MB of pages;
  `hotels-mexico.html` prints `hotels-mexico-IMG_7008.png` … and links **31 tiles for 31 figures**, with
  no link to a full copy. Heaviest album page is **3.30 MB of thumbnails** (240 pictures), HTML 72 KB.
- **The weight line was wrong twice, and is fixed:** it summed the full copies of every picture, so an
  album of tiles read 73.60 MB; `page.weight` now stays what the grid fetches (register row 79,
  `2ad8e09d`).
- **Photo tests together: 22 pass** (`photo-rename` 10, `photo-site` 4, `photo-name` 5, `photo-verify`
  3); register 38 pass.
- **Next — both need the operator:** apply `naming-plan-2.csv` (55,899 renames, nothing renamed yet)
  and pick a bucket for `photo-publish.ts`. The archive deposit waits on disk (41 GB archive, 17 GiB
  free).

## 2026-11-30 (the picks are marked, counted, and the path to Inkscape is specified)

- **The chosen mark is real.** A `**` mark on `/plates` sets `Note.chosen` through
  `/api/curve-notes` — zod-checked, one transaction, mirrored to
  `workbench/curve-notes.json`. 65 plates carry it, which is **58 distinct curves**
  once the 7 trimmed plates are reduced to their parents. The uid rule now accepts
  the variant letter (`c-0022a`); the old rule refused all 10 catalogue variants.
  The twin audit `app/src/lib/duplicates.ts` still carries the old rule (TODO).
- **The census is exact.** `scripts/picks_analysis.py` writes
  `workbench/picks-analysis.json`, and `/picks/` shows it: 40 station curves and 18
  path curves; degrees 5×20, 7×13, 3×3, 2×3, 6×1; 30 vertical mirrors, 3
  half-turns, 7 with no symmetry; 6 exact at position degree 5 or less.
  `PicksAnalysisTest` pins the numbers.
- **The path to Inkscape is specified, not built.**
  `state/SPEC-CATALOGUE-QUINTIC-int.md` holds the cut list, the Hermite-to-Bezier
  control points for 4, 6 and 8 points, the shared nodes, the record's shape with
  its copy trap, and the handoff. The 13 octics enter as nonics by exact elevation,
  so the top of the steps is populated. The plain and technical statement is
  `state/QUINTIC-FROM-CATALOGUE-int.md`.
- **Two word rules are in both AGENTS files**: the banned names (say steps, going
  down, cut in half) and plain English needing more words, not fewer. The handoff's
  step 4 no longer reads as a blocker: one action is one `Proves:` line, and it may
  need the several files that make that line true.
- **At the block:** local app **200**; remote **not checked** (curl returned 000, no
  network round-trip); register **45 pass**; app tests **103 pass**; `check-db`
  matches at 412 curves / 412 notes / 412 sets; `--fast` ran 14 modules in 9.1 s and
  its single failure was the memory freshness test, which failed because this
  section did not exist yet — it is the fix.
- **The previous action did land.** The photo naming plan (2026-11-29) is in the
  archive: 39,378 files moved, `verify-photos` 137,530 kept rows and 0 missing. The
  block that pointed at it was stale; this one moves on.
- **Next:** build the left half — `scripts/catalogue_quintic.py` per the spec: exact
  conversion from the station form, the four chains by the Hermite rule, and
  `workbench/quintic-from-catalogue.json` in the contract shape.

- **Untracked paths, decided and recorded:** seven files in `docs/` and `inkscape/`
  (`knots.md`, `nurbs`, `sprint`, `sixes and sevens.md`, `photos-and-astro.md`,
  `margins.png`, `quintic-guide-py`) belong to the other session's writing. They are
  left in place, not committed and not deleted, because committing would claim that
  work and deleting would destroy it. The next session sees them in `git status` and
  knows what they are.

Tried and rejected: the side file `workbench/chosen.json` — it bypassed the save
path, so a failed click was invisible; one global quintic for a sextic or octic —
it sits 14–26% of the curve's extent away; the words station, miss and the three
banned names — replaced; print resolution inside the theory — it belongs to
production, not the method.

## 2026-11-30 (the catalogue becomes chains: 40 curves, 305 quintic spans, exact)

- **The left half is built.** `scripts/catalogue_quintic.py` reads a chosen curve's integer
  speeds, integrates them to the position in `Fraction`, cuts at the curve's own stationary
  points and inflections, and places a Bézier chain on each piece by the Hermite rule in
  `state/SPEC-CATALOGUE-QUINTIC-int.md` §3. Four chains are built on one cut list (4, 6, 8,
  10 points) and every rung shares its nodes.
- **The record** `workbench/quintic-from-catalogue.json` holds **40 curves, 305 quintic
  spans**, `curve-lab.quintic/1`, and passes
  `check_quintic_contract.py --strict` (exit 0). It carries the quintic chain because the
  contract is six-point spans and pins `degree: 5`; the cubic, septic and nonic chains are
  in `workbench/quintic-from-catalogue-report.json` with their nodes, exactness and measured
  miss.
- **The numbers.** 6 curves are exact already at the quintic rung (`m-arch`, `w-arch`,
  `m-coarse`, `wave3`, `amper`, `knot-6`); 37 of the 40 are exact from the rung at or above
  their position degree. 33 of the 40 have a symmetry and their chain mirrors to 1e-15;
  7 have none and are converted without one (the Hermite construction never needed it).
  Worst quintic miss in the record: 0.0068 grid units (`curlicue`).
- **The three fitted curves behave as expected.** `involute-fit`, `euler-fit` and
  `logspiral-fit` carry decimal speeds; their cuts come from `numpy.roots` and every rung
  reports `exact: false` with a measured miss (nonic 3e-12 … 1.6e-11).
- **`/picks/`** gains "The chains to Inkscape": per curve, the cuts, the spans at each rung,
  the exact rung, the quintic miss and the mirror.
- **The figure** `workbench/quintic-from-catalogue.svg` (21 KB) draws one cubic chain per
  curve, y turned over once at output.
- **Test** `tests/test_catalogue_quintic.py` (9 pass, 27 s): the committed record equals the
  build; the strict contract passes; `c-0022` matches its own degree to 1e-12; `c-0028` and
  `c-0072` emit every rung with nodes shared to 0; every exact rung is exact and every
  lower rung says not; every symmetric chain mirrors to ≤1e-9; every piece runs one way;
  all 58 picks are accounted for (40 converted, 18 exponent).
- **Repaired a red type gate:** `app/src/scripts/chosen.ts` declared `const status`, which
  collides with the DOM global of the same name, so `npm --prefix app run check` was red
  with 3 errors. Renamed to `statusLine`; the check is 0 errors, 4 warnings.
- **Next:** the 18 exponent curves need a decision, not code: a rational span needs
  `weights` and the contract pins `weights: null`, so either the contract opens weights on
  both sides or the record carries a measured polynomial chain with a `fitError`.

Tried and rejected: writing the four chains into the record file — the contract's span is
exactly six points and `degree` is `const: 5`, so a septic or nonic span cannot be in it;
a single quintic over a whole octic — measured at 0.0025 grid units before the cuts, which
is the fault the cut list exists to avoid; reading the fitted curves' speed as `Fraction`
— that turns `1888.7415990730012` into a 2^52-denominator fraction and the Sturm sequence
took minutes per curve, so fitted curves take the numeric path and say so.

## 2026-12-01 — the nonic lab, the 72 grid, and the formula recorded

The operator's day: "WE DEAL IN ALGORITHMS AND FORMULA NOT POINTS AND SPEEDS AND DATA",
then "only logic, no number crunching", then the nonic lab "just like the quintic lab".

**What stands, all committed, all checked.**

- **The even–odd split** (`curve_lab/split.py`, `tests/test_split.py`): `p(t) = E(u) + w·O(u)`
  with `w = 2t − 1`, `u = w²`; the split halves the degree, and 9 → 7 → 5 → 3 are the
  linear conditions "the top split coefficient is zero". `redo.md` is the plan, with its log.
- **Both formulae recorded** (`scripts/record_formulae.py`, `tests/test_formulae_record.py`):
  every picks curve carries the printed formula, the centred one and the offset; `Note`
  gained `originX/Y`, `midX/Y`, and `Note.formula` holds `plain`, `centred`, `offset`.
- **/picks/** leads with one pick broken down by formula, then all 40 by formula, the four
  degrees (P0d), the divide-and-conquer tree (P0e) and 16 numbered cubic spans (P0f). The
  report exposed a real fault: the stored `speedX/speedY` rows do not integrate to the
  printed formula for **all 40** (redo.md R7, TODO).
- **The nonic lab** (`/nonic-lab/`): draw a ten-point nonic (best-fit default), a point HUD
  (13×13 isometric, hue cycle, overlaps, drag/double-click, keys), a 72×72 design grid with
  one cell of margin and the same colours, the 41 chosen \*\* curves loadable, and a save file
  that carries the exact formula (degree 9, fractions) and eight six-point spans for Inkscape.
  The quintic bases were removed from it.
- **Commands**: `/said` and `/dsaid` restored, `state/COMMANDS-int.md` is the register, and
  `scripts/restore_commands.py` rewrites every global doorway.

**What is open, in order.** The hub is still an independent input, not the centre of the 72
grid (the next action). The export chain does not record its own error; the LaTeX is plain
slashes; `kappa` is null at both end frames. The old banned names still sit in
`state/DESIGN-int.md` and `LTMemory-int.md` (TODO, its own sweep). R7 — rows against the
printed formula — decides what every downstream drawing is a picture of.

**Reds found by the handoff and fixed in it.** `scripts/test.py --fast` was red with 3
failures, all one cause: `workbench/picks-formulae.json` was on disk but not registered, so
`datafile.FORMATS` and `state/DATA-int.md` gained it. The register was red on
`CommandLogTest`: the `/said` command change (`6352eccf`) had no line in
`mem-refl-think/LOG.md`; the line is there now.

**Checks at close:** `scripts/test.py --fast` 14 modules green (register 45 pass);
`npm --prefix app test` green (20.7 s); `check-db.mjs` 412/412/412; `data_format.py
--check` 73/73; `data_audit.py` 73 of 74 read, exit 0; `astro check` 0 errors; 21 JS tests
(nonic geometry, nonic lab, picks formula); `tests/test_split.py` and
`tests/test_formulae_record.py` OK. Local `http://127.0.0.1:4321/nonic-lab/` 200. Remote is
carried, not checked (2026-12-01, the tunnel was up with a 502 while the app restarted).

## 2026-12-03 — the nonic lab works end to end, and the 1200 series starts

**What landed.** The nonic lab now opens any curve by uid (`/api/nonic-points` builds the
ten points from a lab record or from the curve's PH rows), shows the gold curve through the
control points, draws a stem from every point to the place it moves most (`B_k(t)`, peaks at
`t = k/n`), lets points drag along the normal, tidies them onto one orthogonal lattice, and
undoes any move. The grid's 0 0 is the centre of the display and stays centred when a
handle widens it. The save is a real record: name, uid, collisions refused, formula in both
forms, the whole-number points, a stored path for every reader, and a detached render.

**The 1200 series.** A curve's tile is now the 12 × 12 lattice of its control box, scaled to
1200 wide: `wave-1200` (c-0022j) has a design box 1200 × 360, cell 100 × 30, legs 500 apart
(5 cells), rows at 0/6/12. Its curve is 500 × 251, centred on (0, 0), and a quarter turn is
the integer step `(x, y) → (−y, x)`. Curves already above degree 9 do **not** regularise by a
ten-point fit — a least-squares nonic distorts a looped curve badly (measured: 400+ px of
1200), so the 56 fitted records made that way were removed; only curves that are genuinely
nonic-able (degree ≤ 9, or already ten-point records) may be added to the series.

**Suppress.** `/review/` gained a status: suppressed curves keep their row, plate and formula
and leave every list; a `?scope=suppressed` tab lists them. A shell CSS fault (white text on
a cream button, because pico's `[type="button"]` outranked a bare `button`) is fixed.

**Open.** `scripts/check-nonic-lab.mjs` is red on four checks — the coordinates it reads are
model attributes while a fitted view draws them transformed; the page works by hand but the
check needs its measuring brought up to date. `tests/test_catalogue_quintic.py` reads
`rungs`, and the catalogue file now carries `spans` (DeepSeek2's migration, mid-flight).
The newest mailbox entry is 249 lines and `test_mailbox` wants under 120.

**Verified.** `/nonic-lab/?uid=c-0022j` opens with ten points; `?uid=c-0022` too; save
refuses a taken name (409, owner named) and accepts a handle outside the pad; tidy keeps the
curve within 3 px; undo restores to the pixel. `npm --prefix app run check` 0 errors, 12 unit
tests pass.

## 2026-12-04 — the mixed lab is end to end; the sheared version is the experiment

**What landed.** `/rotator-mixed/` now places the copies by the chain, **end to end**:

- **60°** stable: six equal copies; the joins are 120°.
- **30°** expand + contract: twelve copies at 30°; the joins are 150°; the pair's sizes
  alternate ×√3 and ×1.
- **15°**: the square 45° layer (8) and the triangular 30° layer (12); the joins are 135° and
  150°; the 15° is the difference of the two layer turns.

The **individual-curves table** lists the copies (6 / 12 / 20) with the letter, layer and base,
editable name, measured face, copy angle, size and S/E; reversing a copy redraws it. The
**30°/15° sheared** versions (`90° − 30E − 30C` twelve equal; `90° − 45° − 30°` twenty equal;
the collapsed spirograph) are frozen at `/rotator-mixed-exp/` (`app/src/lib/mixed-exp.ts`).

**Checks.** `tests/js/mixed.test.ts` (60/30/15, the end-to-end joins, the sizes),
`tests/js/mixed-exp.test.ts` (the sheared), `node app/scripts/check-rotator-mixed.mjs` (6/12/20
paths, the table, the S/E, the experiment), `node app/scripts/check-pages.mjs /rotator-mixed/
/rotator-mixed-exp/` (2 pages), `npm --prefix app run check` 0 errors.

**Next.** The border print: a stated text width, an SVG/PNG export, and the 120°/150°/135°
joins printed beside the figure.

**Tried and rejected.** The sheared 30°/15° in the live page — a collapsed spirograph, not a
border; kept at `/rotator-mixed-exp/`. The 2:1 isometric reading — a chosen squash, not the
triangular isometry.

**Other session's work.** `state/PONDER-ARCHIVE-int.md` is modified and left; it is not this
session's.

## 2026-12-07 — the curve work becomes four pages; the zoom framing did not land

**What landed.**

- **`/exp/`** — the family page: a primer on Chebyshev polynomials (`T3`–`T8` written out, the
  cos identity, the three maps), an index with anchors, and seven sections: the composed family,
  the leg curves, the parity blends, the half orders, the keepers, the expansions of the composed
  base, and the improved pasted base. Every literal curve has a detail zoom beside it and a
  compact formula line; the map-defined curves also plot `g(t)`.
- **`/exp-notes/`** — the trials, each with its curve and its numbers: the map catalogue, the
  rejected higher powers (degrees 18/30/42/54, not the earlier 21/35/49/63 — that table was
  inflated by a padded array), the even-power fold, the linear stretch and compression, and the
  parity-lean result.
- **`/exp-survey/`** — 36 measured root-built candidates, starred into the gallery.
- **`/exp-drive/`** — the desk: flat spots, amplitude, swing target slider with ±1° steps, `p`,
  a balance button, loop radii, and saving to `exp/driven.json` with a named range.
- **`app/src/lib/exp-family.ts`** — one home for the maths: exact fractions, crossings (memoised),
  `measure`, arc-weighted `loopRuns`, `bendRows`/`addTermRows`/`scaleRows`, `blendCurve`,
  `composedCurve`, `zoomFigure`. The page render went from over a minute to 10 s cold, 5 s warm,
  by fast display sampling plus memoisation.
- **`app/public/vendor/app-shell.css`** — one global rule: a control inside `main` is no taller
  than its text (`height: auto`, compact padding, no bottom margin).
- **`app/src/types/d3.d.ts`** — the original d3 shim is preserved and `d3-selection`/`d3-zoom`
  declarations were added beside it, with real types.

**Findings.** All in `LTMemory-int.md` §What drives a curve's character: the turning
concentration is the hand-made quality (88–94% against 42–52%); parity is the switch; the cubic
bend is the only power that concentrates without the degree running away; the fold `t²` is the
cheapest route to the same result; the amplitude is a ratio, not a number; copies of a root make
loops even, not more numerous; higher odd powers were measured and rejected.

**Checks.** `check-pages` passes on `/exp/`, `/exp-notes/`, `/exp-survey/`, `/exp-drive/`;
`astro check` 0 errors. `scripts/test.py --fast` 14 modules green; `npm --prefix app test` passes.
**The register is red on one test:** `MemoryStalenessTest` reports 1 where the script exits 0 when
run by hand — cause not established, carried as a defect (operator, 2026-12-07: "ignore tests and
continue"). The `DataReadmeCountsTest` failure was real and fixed: `data/README.md` said 433 rows
for `data/curves.json`, which holds 441.

**Next move.** The detail zooms on `/exp/` still frame the bounding box of all crossings, so
several magnifications are ×1 and the "interesting part" is not framed. Frame the densest cluster.

**Tried and rejected.** Higher odd powers as bends — they add crossings and lose concentration.
Even powers as bends — they fold both ends to one place (the fold is kept, deliberately, as its own
map). Adding a term to break parity — the lean is proportional to the term and cannot be tuned
away. Bending both coordinates — a reparameterisation, no change. Adding a high power to a whole
coordinate to make legs — destroys the crossings (17 → 5).

**Other session's work.** `state/PONDER-ARCHIVE-int.md` is modified and left; it is not this
session's.

## 2026-12-08 — the Chebyshev work becomes a page, an analysis and seven attempts

**What landed.**

- **`/chebyshev/`** — the exact family (`C_ab = (T_a, T_b)`), the legs and their integer vectors, the
  joins (cross, eye, turned 45° at ×√2, eight arms, two curves at one leg, chains), the smoothness of a
  join (G2 against itself, never G3 at a leg), counterbalance (the pull `(C·C′)/|C|`, the two pulls
  added, the pair `T_a,T_b`/`T_b,T_a`, the diagonal factorisation as strips), and the integration rules
  (ten named rules, only the square keeps a polynomial speed). 57 figures.
- **`/chebyshev-search/`** — the seven avenues each tried, drawn and given a verdict, plus detail zooms
  1b–7b, the keeper Fig. 14 and its siblings 14b–14d, the Bézier control polygon (Fig. 15), the interior
  G3 join, the cross-ratio test and the ring at R = 4 and R = 2.
- **Part II of `/chebyshev/`, `state/CHEBYSHEV-ANALYSIS-int.md` and its twin** — the catalogue test:
  0 of 419 coordinates (degree ≥ 4) are affine or bent Chebyshev, against controls that pass; 0 of 316
  degree-7..13 coordinates satisfy the exact one-coefficient form `4c/p_n = −n`; in the Chebyshev basis
  our positions are dense sums; all 220 speed pairs are PH (90 station-form, 112 partial, 12 found,
  6 decimal).
- **`scripts/export_chebyshev_fig14.ts`** → `out/chebyshev/fig14.svg` and `.json`: 48 four-point cubic
  spans, exact Bézier controls (x 14, y 10 elevated to 13), deviation 0.010% of the size.

**Findings.** No Chebyshev curve is PH (`a⁴+b⁴` is never a square, so its leg speed is irrational);
the Chebyshev's own speeds through the square rule give an exact PH curve whose speed is the square of
the Chebyshev's; G3 joins exist at interior stations and are rare (T4,T7 with T6,T7 at t = −0.7639 /
−0.7598); the cross-ratio of the critical points disagrees (1.3678 against 1.2897); the ring closes at
R = 2 with gap √2·(R−2). Full notes: `state/CHEBYSHEV-int.md` §3, §3a–3d, §6.

**Checks.** 42 unit tests (joins, catalogue, balance, Bézier form), `astro check` 0 errors, the three
pages pass `check-pages`, the report twin is current. The register (`node --test
tests/test_regressions.ts`) is run before this block.

**Next move.** The previous action did **not** land: the export was built and run on three curves
(T4,T7; T3,T5; Fig. 14's pair), but not on the figures the operator chose (14b–14d and the G3-joined
pair) and without a per-figure tolerance argument. The next step is that remainder: run
`scripts/export_cubic_chain.ts` over those figures with the tolerance as an argument, so each writes
an SVG and a JSON with its exact controls, its chain and its measured error.

**Later the same day (2026-12-08).** After the block above was written the session went on:

- **`scripts/export_cubic_chain.ts`** — the Inkscape pipeline with a **proven bound**, not a sampled
  search: exact rows → exact Bernstein → de Casteljau, then halve a span while the _control-net bound_
  (the cubic raised exactly to the span's degree, largest control-to-control distance) is over 0.1% of
  the curve's size. T4,T7 28 spans at 0.039%, T3,T5 20 at 0.032%, Fig. 14's pair 14 at 0.082% of the
  long side. Every span's parameter interval is in `chain.splits`, and `out/chebyshev/mixed14-splits.svg`
  draws the 14 cuts on the curve.
- **The 45°/90° turn-only rule was measured and rejected**: splitting by tangent turn alone gives
  45° → 1.63 / 0.81 / 4.23%, 90° → 3.84 / 2.79 / 4.33% of the curve's size. The error depends on the
  span's length as well as its turn, so the bound, not the angle, is the rule. No 45° cubic-span rule
  was found in the record; the 45° entries are the integer rotation and the plate preset.
- **Fig. 14 is 43:1 elongated** (95.78 × 2.23). Against the long side its chains err 0.0018% (48 spans)
  and 0.0102% (14 spans); against the **short** side those are 0.077% and 0.44%. The tolerance must be
  judged against the short side or the local feature.
- **`/zeta-spiral/`** — the Riemann–Siegel clock from 0 to 21.022040 built from **rational turns**: each
  step's true turn replaced by the closest p/q, position multiplied by the p-triple unit vector; 24
  steps, worst turn error 0.69°, end drift 0.006. The S has one cause: θ′(t) = ½·ln(t/2π) changes sign
  at t = 2π; the clock reaches −99.1° at the first zero (14.134725) and +102.6° at the second
  (21.022040). Sine and cosine are not used in the construction; θ only says how far to turn.
- **The curve vocabulary** is in `LTMemory-int.md` §Curve vocabulary: algebraic/transcendental, rational
  genus 0, regular/singular (a cusp is singular where the velocity vanishes), proper/improper, PH,
  real-rooted (station form), simple/closed/self-intersecting, rotation index and accumulated turn,
  single span/piecewise with G1/G2/G3, representation (power/Bernstein/Chebyshev), and the tier
  (exact/fitted/sampled).

**Checks, corrected.** The fast suite's 14 modules are green after regenerating the hub stills
(`node scripts/hub_shots.mjs`) and the marginalia manifest (`node scripts/marginalia.mjs`) — both were
stale from other work, not from this session. `npm --prefix app test` green. The register is 44/45:
the CommandLog red was a missing line for the 2026-12-03 command change at `21aab7e2`, logged in this
commit; the remaining red is MemoryStaleness (the said roll's newest message is 2026-12-03 against a
2026-12-08 commit), the carried defect the operator said to ignore on 2026-12-07.

**Tried and rejected.** The Chebyshev-on-x mixed pair reads as a curve and a line; the bend gives it a
loop but the leg still dominates, so it stays out of the collection. The cube rule is a new family, not
a denser one. The station pattern under a rational reparametrisation is closed for c-0001's x.

**Other session's work.** `state/PONDER-ARCHIVE-int.md` is modified and left; it is not this session's.

## 2026-12-08 — the per-figure export lands, and a page lists the chains

**What landed.**

- **`scripts/export_cubic_chain.ts` takes a figure id and a per-figure tolerance**
  (`--tol 14b=0.0005`, or a whole-run value), declares the error reference per figure — the
  **short side** for the chosen four, the **long side** for the three earlier experiments, so
  their recorded numbers stay reproducible — and refuses to write when a chain is over
  `--max-spans` (40) or over its tolerance. The four chosen figures each write one SVG (100 mm
  on the long side, one flip group) and one JSON: **14b 33 spans at 0.048%** of its short side;
  **14c 33 at 0.061%**; **14d 21 at 0.071%**; **the G3 join 28 + 28 at 0.039% / 0.045%** of each
  curve's own box (2.000 × 2.000).
- **`/cubic-chains/`** lists every file in `out/chebyshev/`: the chosen four first, then the
  earlier experiments, then the split-points drawing. Each card carries the formula, the spans,
  the error and the reference it is a share of, and the SVG drawn; the raw file is at
  `/api/cubic-chain/<id>.svg`.

**Found on the way.** The old `mixed14` export drew only `t ∈ [0,1]` (a 16:1 sliver,
99.6 × 6.06) while the page's Fig. 14 is the whole curve (106 × 84). It is re-exported whole:
**31 spans at 0.075% of its long side, 0.094% of the short side**. The measured line on
`/chebyshev-search/` §4a said 26/16/14 spans while the committed files said 28/20/14; the line
now prints the files' numbers, 28/20/31.

**Checks.** `node --test tests/js/bezier-form.test.ts tests/js/cubic-exports.test.ts` 9/9;
`npm --prefix app run check` 0 errors (4 pre-existing eslint warnings in other files);
`check-pages /cubic-chains/ /chebyshev-search/` ok; `scripts/check_asks.py` ok.

**Commits.** `3a2d8584` the per-figure export; `56a9f3e7` the page.

**Other session's work.** `state/PONDER-ARCHIVE-int.md` is modified and left; it is not this
session's.

## 2026-12-08 (later) — a rating and a pick on the figures that are not curve rows

**What landed.**

- **`FigureNote`** (Prisma): id, page, title, stars (0 none, 1–10), chosen, the
  figure's own record (`source`) and a note. `/api/figure-notes` validates with zod and
  saves in one transaction; `workbench/figure-notes.json` is the mirror and is now in
  `scripts/sync-data.sh`. The operator's own words are rows 26–27 of `state/ASKS-int.md`.
- **The row** — ten stars, `none`, `** chosen`, a status that says saved or not — is on
  every curve card of `/cubic-chains/`. It opens on the stored value (the page reads the
  table on the request), posts one field, and puts the old value back on a failure.
  `app/scripts/check-figure-choice.mjs` clicks it and reads the database, and is in
  `check-all.mjs`.
- **The page opens with the list of pages where there are curves to choose**:
  `/chebyshev/`, `/chebyshev-search/`, `/cubic-chains/`, `/picks/`, `/exp/`, `/plates/`,
  `/zeta-spiral/`, each with what is there and why a choice belongs there.

**The operator is using it.** While this was being written they rated **14c 9 chosen,
14d 9 chosen, fig14 8 chosen, mixed14 9 chosen**. The rows are in the database and the
mirror.

**Titles.** The G3 card's invented title is gone at the operator's word (twice): it now
shows the record's own name, `g3pair`. The other titles are unchanged.

**Still open.** The same row is not yet on `/chebyshev-search/` or `/chebyshev/`; the ask
row says so with the next step. "Add them to one place" is built as the **index of pages**;
if the operator meant the curves themselves drawn on one page, that needs each page's
figure definitions moved into a shared module, page by page.

**Checks.** `astro check` 0 errors; `npm --prefix app run check` 0 errors (the same four
pre-existing eslint warnings elsewhere); `check-pages /cubic-chains/` ok;
`check-figure-choice.mjs` ok; `tests/figure-notes.test.mjs` 7/7 with `curve-notes`.

## 2026-12-08 (later still) — 68 of the 117 chosen curves are chains; the rest are parents plus cuts

**What landed.**

- **The cut rule** in `scripts/export_cubic_chain.ts`: spans begin and end at the record's own
  events — roots of `x′`, `y′`, `u`, `v`, `x − y`, `x + y`, merged within 0.003. The control-net
  bound's degree elevation is now **floats** (the 1e-9 rational reconstruction was a floor that
  made every span halve for ever — the 2,001-span blow-up), and subdivision is **scale-invariant**
  by a power of two. A guard refuses a non-finite or zero-extent box.
- **Two exact inputs:** speed rows (`speedX`/`speedY`, integrated on the record's own `t ∈ [0,1]`)
  and stored **control points** (`params.nonic/quintic/points`, Bernstein → power). `c-0022`: 18
  spans at 0.077%; `c-0010b` (a nonic): 14 spans at 0.038%; the cubics: 8 spans at 0.0000%.
- **68 of the 117 chosen curves exported.** Their ledger cards are chains, not pictures.
- `figure-notes.json` and its backup are registered in `curve_lab/datafile.py` and
  `state/DATA-int.md`; the hub stills are regenerated.

**Red, carried by the operator's instruction.** `MemoryStalenessTest`: `data/said.json`'s newest
message is 2026-12-03 against a 2026-12-08 commit — 5 days behind. The operator said to ignore this
defect on 2026-12-07. Everything else is green: `app test` passes, data audit 77/77, `/cubic-chains/`
passes `check-pages`.

**Why the other 49 are not exported.** They are variants: `params` carries a parent wonk by name,
`p`, `q`, `half`, `block`, `use` and the cuts. Their formula is the parent's formula (in
`workbench/wonkies.json`, as `formula.plain/internal/middle`) restricted to the stored interval,
mirrored across `y = x` for a double. 8 carry no `params` at all; their formulas are in the
generator that wrote them. No sampling is needed or wanted.

**Tried and rejected:** fitting the sampled path to recover a curve — the operator's rule is that
every curve is a formula, and the records carry it; splitting only on the Chebyshev clock — the
cuts were arbitrary and one high-degree curve needed 2,001 spans; the 1e-9 rational bound — its
rounding floor prevented the bound from ever passing.

## 2026-12-08 (later still) — all 117 chosen curves are cubic chains

**What landed.**

- **The 49 chosen curves with no export now have one**, rebuilt from their formulae, never from
  a sampled path: 36 hybrids (`x = C^p·P`, `y = S^q·P`) and 2 walkers and 1 mobile on the
  projective chart `u = t/(1+t)`, so `t = ∞` is a control point and one exact rational Bézier
  covers the whole circle; 1 mobile on `t ∈ [−1,1]`; 3 polynomial families (septic,
  solved-crossing) from their own rows; 5 trims as the parent split in Bernstein space at the
  record's `from`/`to`; 1 two-vane mobile sampled (its lap ends at an irrational `−√3/2`).
- **New modules:** `app/src/lib/exact-rational.ts` (the one fraction and polynomial layer, now
  shared with the exporter) and `app/src/lib/catalogue-family.ts` (the family formulae and the
  projective chart). `scripts/export_cubic_chain.ts` gained the rational, sampled and polyline
  pieces, the trim restriction and the `--chosen` route through the catalogue.
- **The five doubles are the exception.** Their stored paths and their named params disagree by
  4.5–25% of the figure, whichever arc is used, so their chains follow the stored drawing
  (centripetal Catmull-Rom through its stations, `tier: sampled`) and `TODO.md` carries the
  repair. `c-0008a`, the gothic arch, is the stored drawing too (630 spans), because the desk's
  cut parameter was never saved — also in `TODO.md`.
- **`/cubic-chains/`** now has a group for the chosen catalogue curves after the figures asked
  for by name; each card shows its name and uid. 142 cards.

**Checks.** `node --test tests/js/cubic-exports.test.ts tests/js/catalogue-curves.test.ts` 7/7;
`check-pages /cubic-chains/` ok; `npm --prefix app run check` 0 errors (the same four
pre-existing warnings elsewhere); `scripts/export_cubic_chain.ts --chosen` writes 117 pairs with
no skip, worst error 0.0765% of the short side against a 0.1% tolerance.

**Commits.** `27c04784` the 49 exports, the two new modules, the test and the docs; `22c47800`
the page group.

**Still open.** The doubles' records (TODO: repair `params` or re-cut from the matching formula);
the gothic cut parameter (TODO: save `t` and `q`); the seven chosen variants exported before this
session (`c-0008a` excepted) were the untrimmed parent until the trim rule landed here, so a
re-read of any older chain is worth doing before print.

## 2026-12-08 (evening) — the ledger is deduplicated, the copies say [CZ], the four pictures fixed

**What landed.**

- **No curve is drawn twice.** The "Chosen on the plates" grid rendered every chosen curve a second
  time on top of its group: 259 cards for 144 curves, the same HTML `id` four times. It now lists
  only plates with no chain, so each curve has one card (145 today, `g3pair` the only file off the
  page and not chosen).
- **[CZ] means a zoom, not an equal chain.** Six cards carry it — `c-0022a`, `c-0028a`, `c-0057a`,
  `c-0057c`, `c-0058a`, `fig50c` — each sitting immediately after its parent. The operator corrected
  three earlier marks: `c-0001a` is its own curve with offsets, `c-0057b` is the full curve
  re-saved, Fig. 57 is the same geometry under its own speed pair.
- **The four wrong pictures were one fault.** `c-0012a/b/c` and `c-0010b` put store-grid
  coordinates (10⁷) into the SVG viewBox and rendered shifted out of frame; every artboard is
  written in millimetres now (`viewBox="0 0 w h"`), with the exact store-grid controls kept in the
  JSON.
- **The zeta walk is exported** (24 rational turns, 25 stations, one cubic per step) and listed with
  its 10/10; Figs 48, 51–54 and 57 were added, and Fig. 13 and the family pairs stay.
- **`/exp-survey/` rates through the database.** The card's row is one `FigureNote`, the candidate's
  roots spec travels in `source` (cap raised to 1000 bytes), `/exp/` rebuilds the chosen survey
  curves from those rows, and `exp/starred.json` is no longer read.

**Checks.** `node --test tests/js/cubic-exports.test.ts tests/js/catalogue-curves.test.ts` 8/8;
`check-pages /cubic-chains/ /exp/ /exp-survey/` ok; `npm --prefix app run check` 0 errors (the same
four pre-existing warnings); a survey click measured posting to `/api/figure-notes` only.

**Commits.** `82e5d860` the zeta walk and Figs 47–57; `e280e4c6` dedup, [CZ], mm artboard;
`230cd056` [CZ] on zooms only; `f4e1cc88` the survey row and fig14.

**The mistake is fixed, not just banned.** `workbench/picks-formulae.json` held the 40 printed
curves all along; `workbench/pick-formula-uids.json` now links 47 records to theirs (exact name, or
the shape at 0.000% against a 19% nearest non-match), and those chains are built from the printed
`x(t), y(t)`. Counts now: **127 formula, 11 control, 7 drawing, 0 rows**. The record's own printed
formula lives in `data/curves.json` for all 441 (`formula.plain`, the exact integral built by
`app/src/lib/formula.js`), which is where the builder reads it. R7's "40 of 40 differ" was wrong —
exact fractions give **37 of 40 equal**, only the three decimal fits differ — and `redo.md` R7 is
corrected in place. Every record with rows (220)
carries `speedNote: "DO NOT USE FOR BEZIERS…"`, checked by `scripts/warn_speed_rows.ts --check`;
`state/CHAIN-SOURCES-int.md` is the checked list of what every chain was built from.

**The formula rule, written down.** The operator: "keep to the original formulae, not integrals or
speed curves unless there is no other way". Recorded as a settled decision in `DESIGN-int.md`
(2026-12-08) with the technical lessons of the chain work: the projective chart, the weight-ratio
handle length, the measured-not-proved error for rational spans, the millimetre artboard, and both
rating registers. Measured the same evening: 62 of 145 chains come from a speed pair, 56 of them
catalogue curves — the R7 problem, now in `TODO.md` with its first step.

**Still open.** The five doubles' records contradict their params (chains follow the drawing,
`TODO.md`); the gothic arch's cut parameter is not stored (`TODO.md`); the rational chains' 0.1% is
measured at 65 points per span, not proved; `/api/exp-star` and `exp/starred.json` are unused and
named for retirement; figure numbers are to be redone at the end.

## 2026-12-08 (late) — the memory review, the data contract, and the last of the derivative in git

**Landed.**

- **`/api/exp-star` and `exp/starred.json` retired** (`19297bce`): the survey's choice is one
  `FigureNote` with the roots spec in `source`, `/exp/` rebuilds from it.
- **`app/public/curves` and `app/public/hybrid-figures` untracked** (`f5bc82fa`, `c24bf2b8`) at the
  operator's word: 855 files, 8.6 MB; the files stay on disk, the generators are the record. Tracked
  images are now 60.7 MB, none over 1 MB.
- **The seed carries every formula and a rebuild keeps it** (`138a0c9e`): `scripts/seed_formulae.ts`
  wrote 441 of 441; `app/scripts/migrate.mjs` copies the slot. That write first replaced each
  record's formula object and dropped the family words (`internal`, `middle`, `use`); restored from
  the pre-write registry and the script now merges (`0886a395`).
- **The doubles and the gothic arch are built from the formula** (`83864eb4`): the five doubles'
  paths were re-drawn from the formula (222 points) and their plates re-rendered; the gothic arch is
  one arm of its parent on `t ∈ [0, 0.45]`, reflected at the apex. `app/src/lib/double-curve.ts` is
  the one definition of a double — the exporter, the re-draw script and the test all use it, after
  two copies disagreed on `c-0312` (`46611533`).
- **The test splice** that merged four chain tests into one was caught and restored (`f7a1ed8b`);
  14 chain tests pass.
- **The memory review**: the formula rule is pinned in `AGENTS.md` and at both ends of
  `LTMemory-int.md` by `tests/test_formula_first.py`, the code carries the derivative comment
  (99 files), and the chain builder throws rather than integrate when a printed polynomial formula
  failed to parse. The **fix list** is in `TODO.md` under "Fix list from the memory review and the
  chain work" (HANDOFF rotation, one next-action check, one canonical rule, Tier 0 size, the two
  said registers, generated-file marks, the loader table).

**Checks.** `scripts/test.py --fast` green after the data-contract fix — `pick-formula-uids.json`
registered, the two one-off pre-write notes copies deleted; 14 chain tests pass; the register is 43
pass with **two carried reds** — the said checklist's 30 new rows are `/reflect`'s backlog, and
`said-deep2.json` is 4 days behind (carried by the operator's instruction of 2026-12-07);
`check-db.mjs` green, 441 of 441 notes carry their formula.

**Next move.** The operator asked at 21:42: "at the bottom add some more from exp. first of all all
the newly chosen ones, and also Fig. 5 centre — c-0057-thirteenth and Fig. 36 detail — T4(t + t³), T7
rotated · lower crossing, zoomed out slightly. obviously grab the formulas from the original..."
Twelve of the 26 chosen exp figures are panel models, not `CURVES` entries; the route must read the
panel definitions (`app/src/lib/exp-family.ts`, `exp/rows.json`) and build from them.

Tried and rejected: filling the 30 new said rows with one blanket commit — it would be a false
proof, and the rows are `/reflect`'s work, not the handoff's minute. Tried and rejected: reading the
exp figures through the registry row route — only 13 of the 26 chosen uids are `CURVES` entries.

## 2026-12-09 (early) — the chosen /exp/ panels are chains; the table says exact or fit

Landed `c669709a`. The 26 chosen `/exp/` figure notes plus the two details the operator named
(Fig. 5 centre on `c-0057-thirteenth`, Fig. 36 lower crossing on `T4(t + t³), T7` rotated) each
write one SVG and one JSON in `out/chebyshev/`, and a **From /exp/** group closes
`/cubic-chains/`. Every chain is built from `x(t), y(t)`: the literal position rows, the even-odd
form expanded exactly, and the 12 desk saves integrated **once**, exactly, from `p` and the flat
spots — the file says so. No stored speed row is drawn, and the card prints no derivative.

Found and fixed on the way: five `[CZ]` trim badges had vanished from a re-export (the
printed-formula branch set `zoom` but forgot `copyOf`); the numbers table called the formula's
tier the chain's status (now two columns — the formula, and the chain, `exact` only at degree ≤ 3
or when the measured error is 0.0000%); the zeta walk now says `drawing`, not `sampled`;
`exp-survey.ts` gained the two fields its card reads, which had `astro check` at 2 errors.

Checks: `node --test tests/js/cubic-exports.test.ts` 7/7; `check-pages.mjs /cubic-chains/` ok;
`npm --prefix app run check` 0 errors, 4 pre-existing warnings.

**Next.** The action is done and committed. `/fhandoff` should write the next block; the open
queue is unchanged (`state/PLAN-int.md`).

## 2026-12-09 (later) — /cubic-chains-simple/ and the formula buttons

Landed (`c50dfe75`): `/cubic-chains-simple/` is the same ledger as `/cubic-chains/` from one shared
definition, `app/src/lib/cubic-ledger.ts`, with two buttons on every card: `[simplify c]` shows the
coefficients as decimals with every nonzero term kept, `[simplify f]` also drops terms under 1% of
the largest and states kept/total across both axes. The exact fraction formula stays in the JSON;
a non-monomial keeps its exact text and the buttons say why. Parser
`app/src/lib/simplify-formula.ts`, wiring `app/src/scripts/cubic-simple.ts`, test
`tests/js/simplify-formula.test.ts`. Both routes are in `check-pages.mjs`.

Two faults on the way, both recorded in `state/PROBLEMS-cubic-chains-int.md`: the shared-ledger move
dropped the `ledgerLabel` import (both pages 500'd; `astro check` cannot see a bare template name,
the page gate caught it), and the parser first refused the `x(t) =` label so every button was
disabled.

Checks: simplify-formula 6/6; astro check 0 errors, 4 pre-existing warnings; check-pages both
routes ok; Playwright click on c-0002: `−14.52t + 87.12t² − 209.733t³ …`, `f` 8 of 9 terms,
restored on the second press, no page errors.

**2026-12-09 — what the formula buttons cost (measured).** `[simplify c]` (decimals, every term)
is under 0.05% of the curve on 136 of 152 axes; the worst on `/cubic-chains-simple/` is 0.229%
(c-0030 x). `[simplify f]` (drop terms under 1%) has **no** case under 0.05%: cheapest 2.19%
(`comp-t6g-y5`, `composed-t6-g-t7-c-1-2`), c-0002 moves 40.94%, and the giant-coefficient family
(c-0071…) moves thousands of percent because the coefficients cancel. It is a sketch tool, and the
readout now says so. Chains: no easy reduction — halving the exported chain costs 2.3–10.3% on the
longest chains; the only half under 0.1% is `c-0269` (32→16, 0.09%), which is not a chosen curve.
Committed `c5b99cba`.

## 2026-12-09 — the degree rule, the 50% blue comparison, and [simple]

Committed `c85d2c47`. The operator: "no more than the highest power+1 for the number of beziers...
if the error is big, you can show the old curve as 50% gray behind the new curve black... add a
button to accept the simplification [simple]".

- `scripts/export_cubic_chain.ts` now caps every polynomial chain at `degree + 1` spans and
  records `spanRule`; the whole set is re-exported (`--every`). 114 chains carry the rule: 7 under
  0.1%, 29 under 0.5%, 53 under 1%, 98 under 2%, 16 over 2%; worst `half-p-rot` 4.375% at 10 spans
  for degree 9. The 0.1% gate applies only where the rule does not bind.
- Where the rule's error is 0.1% or more, the previous 0.1% chain is the first path in the SVG, in
  50% blue (`#0000ff`, opacity 0.5, class `chain-underlay`), under the black chain. Cards are two
  across and both lines are 2 pt (0.705556 mm on the artboard).
- `[simple]` hides the blue chain for that card and remembers the choice in the browser; both
  chains stay in the files. It is a view choice, not a database record — a `FigureNote` column
  would be a schema decision.
- The formula box no longer repeats x(t), y(t) under them.

Report and reproduce: `state/DEGREE-RULE-int.md`, `workbench/degree-rule.json`,
`scripts/degree_rule.ts`. Checks: `cubic-exports` 8/8, `check-pages` both routes, `astro check`
0 errors, Playwright on `c-0058a` (two paths, blue 0.5, 2 pt, 2 columns, accept and restore).

**2026-12-09 — correction: the two ledgers are separate, and PH is stated right.** Commits
`9984366e`, plus a guard test. `/cubic-chains/` reads `out/chebyshev/` and is the 0.1% ledger (four
across, 0.25 mm, no blue, no `[simple]`); `/cubic-chains-simple/` reads `out/chebyshev-simple/`
(degree rule, two across, 2 pt black over 50% blue, `[simple]`, formula buttons, PH figures printed
as positions). The exporter, `cubicExports`/`exportFiles`, the ledger and the card all take the
folder and the API prefix, and `tests/js/cubic-exports.test.ts` fails if either set leaks into the
other. PH is a property of the derivative (speed a perfect square), not a definition without a
position: the PH figures still have x(t), y(t), and the simple set prints them.

## 2026-12-10 — handoff: the chain ledger is two sets, and the formula text is measured

**State.** Local app 4321 → 200; Python 8003 → 200. **Remote: not probed** (private URL; the repo
rule forbids a remote probe) — carried. Last commit `51037a45`. Working tree: `data/curves.json`,
`data/manifest.json` and `workbench/curve-notes*.json` changed by the sync/export agent, not this
session and not staged; `state/PONDER-ARCHIVE-int.md` is another session's. `docs/*.odt` and
`private/` are now gitignored, files kept.

**Landed 2026-12-09/10, all committed.** The 26 chosen `/exp/` chains and the two details
(`c669709a`); the numbers table split between the formula and the chain, the five `[CZ]` trims, the
zeta walk as a drawing; the degree rule (at most power + 1) and the 50% blue previous chain
(`c85d2c47`); the original ledger restored and the two sets separated by folder, API and a guard
test (`9984366e`, `c1b2992b`); the PH correction — the derivative comes from the curve, the simple
set prints positions (`b158f785`); `/cubic-chains-simple/` with one shared ledger and the two formula
buttons (`c50dfe75`, `c5b99cba`); `[simplify c]` exact as one scalar × integers (`e87bd7fa`);
`[simplify f]` refactored by measured error, in exact fractions, red behind black (`c0d969f0`);
Fig. 5 re-cut to 15 spans like Fig. 4 (`028bf31b`); Fig. 17b, a `[CZ]` zoom of the fourth power
(`4666076e`); the clean SVGs and the curve-only link (`66915051`, `cb4e76e0`); a non-scaling stroke
on every served path (`51037a45`). The porting notes are at `/cubic-chains-simple/#notes`.

**Checks.** Python `scripts/test.py --fast`: the modules are green; the runner exits red only from
the two register rows below. `npm --prefix app test` 107/107. `check-db.mjs` 441/441/441.
`astro check` 0 errors, 4 pre-existing warnings (carried from the 2026-12-09 run on the same code).
`check-pages` both routes ok. Browser: original c-0058a 32 spans/0.25 mm/no blue; simple 12 spans/
2 pt/blue; 14b's `f` red at 2.08%; the clean route one path, no blue.

**Register reds — carried by the operator's 2026-12-07 instruction.** `SaidRollTest`: the main said
roll's 30 open rows have no next step; that is `/reflect`'s backlog, and a blanket tick was rejected
as a false proof. `MemoryStalenessTest`: `data/said-deep2.json` newest 2026-12-04 against the last
commit of 2026-12-09; that is the sidechat's roll, and DeepSeek1 does not tick it. Both were named
as carried in the 2026-12-08 handoff.

**Data contract fixed.** `workbench/degree-rule.json` and the earlier `pick-formula-uids.json` were
missing from `FORMATS` and `state/DATA-int.md`; both are registered now and `DataContractTest` passes.

**Tried and rejected.** Fig. 19b cut at `y ≤ 0` — two arms, 20 spans each, 40 total at 0.0755%, not
the expected ~7; the top spike is not what costs the spans; parked in `TODO.md` with the question.
Calling PH a speed-pair definition — corrected: the derivative comes from the curve. Dropping terms
by coefficient share — cancellation makes it wildly wrong (222,851% on the fourth power); replaced
by the measured 5% refactor. Changing the original ledger's data and look — reverted at the
operator's word; separate sets with a guard test.

**Next move.** The 2026-12-07 PLAN row: frame each rows-curve zoom on `/exp/` on its densest
crossing cluster — magnification above ×2, every crossing inside the window — and use it to judge
the composed family at the lowest degree that keeps its crossings.

**Open decisions for the operator.** Where to cut Fig. 19b (the graph is
`app/public/fig50c-graph.svg`), and whether to port the rule, the blue chain, 2 pt, positions and
the buttons to `/cubic-chains/` (the six steps are on the simple page's notes).

## 2026-12-16 — vine desk branch: fixed foliage, Born weights and harmony/variety diagrams

**State.** Local app 4321 → 200; `/vine/` answers 200; Python 8003 → 200 (re-probed 2026-12-16).
Remote not probed (private URL; carried rule). Vine branch code committed in `bd666f31`;
reading-counts padded-cell regex fix in `9f45a043`; memory/todo/handoff edits are committed with
this handoff (not yet pushed; one committer per repo rule). Other sessions' uncommitted files
remain untouched: `data/curves.json`, `data/manifest.json`, `workbench/curve-notes*.json`,
`state/PONDER-ARCHIVE-int.md`, and the untracked docs lock/Optional Lectionary files. The previous
`/exp/` rows-curve zoom handoff was moved into `TODO.md` (Parked from `/fhandoff`, 2026-12-16)
and the 2026-12-07 PLAN row is marked parked; `next-fhandoff-int.md` now points at the next
vine branch.

**Landed in the working tree.** `/vine/` circle-only desk with exact rational circle seed
and twelve directions, rational turns, 4/5 quarter-turn volutes, 65 arcs, black-and-white
2 pt lines, tall/wide/square formats and bottom/left/right entries, desk I/O. Gaussian
rational layer (`gaussian.ts`), Möbius growth warp (`vine-warp.ts`) with foot anchored at
`(0,0)` and poles `0 + 5000i`, `0 + 3000i`, `0 + 2000i` ahead of the top so stretch grows
upward (no side-heavy or reversed presets). Fixed-size foliage: every leaf 54×18 (radius
90), every berry radius 8, one berry per volute, six of each; warp keeps leaf/berry size
fixed and rotates leaves by the conformal local tangent; independent leaves/berries
toggles. `/vine/` text now explains harmony/variety and the ordered choice algorithm;
`VineHarmony.astro` adds the branch recipe table, exact Born-style amplitudes `ψ = 1 + q`
with shares 18/175, 9/35, 32/175, 8/35, 8/35, and figures H1/Q1; `VineTeaching.astro`
adds four high-school diagrams T1–T4.

**Checks (2026-12-16).** `node --test tests/js/vine.test.ts`: 12/12 pass. `node app/scripts/check-vine.mjs`
ok (desk, warp presets, berries/leaves toggles, reload, load, reset). `node
app/scripts/check-pages.mjs /vine/` ok (one header/main, half-inch margin, draft mark,
no self-link). `python -m unittest tests.test_reading_counts` OK (2 tests). `npm --prefix app test`
107/107 pass. `node app/scripts/check-db.mjs` 441/441 pass. `scripts/test.py --fast`: 14 modules in
8.9 s; the only red is `MemoryStalenessTest` (said-deep2 newest 2026-12-04 vs last commit 2026-12-10),
carried from the 2026-12-10 handoff. `node --test tests/test_regressions.ts`: 45 tests, 43 pass,
2 fail — `SaidRollTest` (open said rows have no next step) and `MemoryStalenessTest`, both carried
by the operator's 2026-12-07 instruction (not a defect in the vine code). Repo-wide `astro check`
last run: 3 pre-existing errors in `chain-accept.ts`/`chosen.ts`, 0 errors/warnings in vine files.
Exported examples: `workbench/vine.svg`, `vine-wide-left.svg`, `vine-square-clean.svg`,
`vine-warp-gentle.svg`, `vine-warp-steady.svg`, `vine-warp-bold.svg`.

**Next move.** The next handoff action did not land yet: this session finished the vine desk base and
record; no bifurcation, chaos or catastrophe code exists yet. The next session continues the vine
branch with the bifurcation, chaos and catastrophe code and theory (`next-fhandoff-int.md`; also in
`TODO.md` Next branch and `state/PLAN-int.md` 2026-12-16 row), and adds seeded variety cycling (see
below).

Tried and rejected: side-pole Möbius warps (left/fan/right) — lopsided and could reverse growth;
raw `w = 1/(z − p)` without scaling — shrank gaps under the floor; variable leaf sizes and warped
foliage — replaced by fixed-size leaves/berries; treating the Born weights as physical quantum
mechanics — they are exact probabilities/priority weights only.

**Existing code for seeded variety (read before building the choice algorithm).**

- `app/src/lib/coupler-curves.ts`: `seededRandom(seed)` (deterministic PRNG) and
  `searchRandom(count, minCrossings, seed)` (generate → filter → rank pattern). Reuse the
  seeded pattern, choosing from discrete rational tables rather than continuous floats.
- `app/src/lib/vine.ts`: `branchChoices()` (exact Born weights for branch turns),
  `rationalDirections()`, `TURN`, `turnDir`, `directionByDegrees`, `arcTurn`, `curl`,
  `leaf`. For seed selection convert exact Born fractions to cumulative integer thresholds
  so choice stays deterministic and exact; keep the seed in desk state/JSON.
- Exact geometry vocabulary: `app/src/lib/gaussian.ts` (exact Gaussian rationals),
  `app/src/lib/vine-warp.ts` (Möbius growth warp), `app/src/lib/chain.ts`
  (`stepFor`, `buildChain`, `repeatChain`, `closureOf`), `app/src/lib/rotator.ts`
  (`turnPoint`, `placeEndOnTurn`) and `app/src/lib/regularize.ts` (rational similarity).
- More exact rational choices: `scripts/direction_curves.py` (directions `(k²−1, 2k)`,
  hypotenuse `k²+1`; denominators above 5 raise grid cost), `scripts/mobile_exact.py`
  (`TILTS`, sums of rational vanes), `scripts/lattice_circle_mobile.py` (integer circle
  mobile `P_k = A[k mod n_A] + B[(k·ratio) mod n_B]`), `curve_lab/pyth_triples.py`,
  `state/PRIME-MOVER-int.md`.
- Collision filter and ranking: `app/src/lib/vine-clearance.ts` (`clearanceReport`),
  `scripts/character_search.py`, `app/src/lib/exp-family.ts` (loops/flats/crossings/
  symmetry/proportion measures) for scoring candidate vines with fixed counts.
- Design vocabulary from the Python plant grammars: `curve_lab/grammar.py`,
  `curve_lab/primal.py`, `curve_lab/plant.py` (branch nodes, scale falling with height,
  terminals/growth marks; clothoid based, not drop-in TS code).
- **Watch the basis:** `app/src/lib/chain.ts` / `rotator-mixed` 30° triangular maps are
  exact in the triangular basis; do not apply them to square-basis circular arcs without
  accounting for skew. There is no shared seeded-variety module yet; extract
  `seededRandom` rather than importing it from `coupler-curves.ts` long-term.

**Tried and rejected.** Side-pole Möbius presets (left/fan/right) — lopsided and could
reverse growth; replaced by growth poles on the upward axis ahead of the tip. Raw
`w = 1/(z − p)` without scaling — shrank model gaps under the floor. Variable leaf sizes
and warp-scaled foliage — replaced by fixed-size leaves/berries. Calling the Born weights
physical quantum mechanics — they are exact probabilities/priority weights only.

## 2026-12-16 — vine desk branch: variation, spec and v-focus

**Current truth.** Local app on `:4321` → 200; `/vine/` → 200. Remote not probed (private
URL; carried). HEAD is `a762405b` (`v-focus.md`); the action commits before it are
`af80efa3` (bifurcation/chaos/catastrophe theory + deterministic Halton/MAP-Elites cycle)
and `3d8aace2` (spine curvature/arc count, branch side/curl, leaf/berry locations,
subbranches off interior branch stations, full vine spec and `/spec/vine.html` twin).
Other sessions' uncommitted files remain untouched: `data/curves.json`,
`data/manifest.json`, `workbench/curve-notes*.json`, `state/PONDER-ARCHIVE-int.md`,
`app/src/theme/marginalia/ornaments.json`, and the untracked docs lock/Optional Lectionary
files. The previous action **landed** (theory layer and seeded-cycle proof passed in
`af80efa3`; variation and spec followed in `3d8aace2`).

**Checks (2026-12-16).** `node --test tests/js/vine.test.ts`: 17/17 pass.
`node app/scripts/check-vine.mjs`: ok. `node app/scripts/check-pages.mjs /vine/`: ok.
`npm --prefix app test`: 107/107 pass. `node app/scripts/check-db.mjs`: 441/441 pass.
`scripts/test.py --fast`: red only on `MemoryStalenessTest` carried (said rolls ages:
main said refreshed 2026-12-16, deep2 newest 2026-12-04); `node --test
tests/test_regressions.ts`: 45 tests, 43 pass, 2 fail carried (`SaidRollTest`: open said
rows lack next steps; `MemoryStalenessTest` for deep2). `scripts/reading_counts.py` run.

**Next move.** The operator's next-session spec is written (`state/SPEC-vine-int.md` §4)
and awaits operator review: standalone `chaos.ts`, `catastrophe.ts`, `mobius.ts`,
`collision.ts`; growth seasons; light-seeking `fieldCoverage`; checks before the Möbius
warp; variable/intensity ordering; branch capacity near the foot. After the operator
approves the spec, extract the standalone modules first (see `next-fhandoff-int.md`).
`v-focus.md` is the vine-only opening checklist; twin `http://127.0.0.1:4321/spec/vine.html`.

Tried and rejected: random-number generator (`seededRandom`) for variety — operator
rejected generators in favour of equations/algorithms; broad branch-turn and leaf-axis
tables — every candidate collided; coarse clearance-only repair — missed leaf gaps
below the floor, fixed by the dense spacing-4 final pass (#14 in `PROBLEMS-vine-int.md`);
stale Astro daemon on `:4321` — kill its pid and restart a fresh Node 24 server.

## 2026-12-16 — vine desk branch: bifurcation, chaos, catastrophe and deterministic variety

**Landed in commit `af80efa3`.** `/vine/` now carries the next theory layer:
exact rational saddle-node bifurcation (`x ↦ x² + λ`, branches meet at `λ = 1/4`);
pre-solved rational cusp manifold (`x = a`, `y = z³ − a z`, Möbius step `k`);
labelled logistic chaos experiment with exact rational separation and separately
labelled sampled attractor window (`r = 2, 7/2, 4`); cusp catastrophe regime switch
(`D = 4a³ − 27b²`, branch vs curl, exact rational roots and potential); and a
deterministic Halton low-discrepancy / MAP-Elites Previous/Next gallery with fixed
7 strokes, 65 arcs, 6 leaves and 6 berries. Files: `app/src/lib/vine-dynamics.ts`,
`vine-variety.ts`, `vine-gallery.ts`, `app/src/scripts/vine-theory.ts`,
`app/src/components/VineTheory.astro`, plus edits to `vine.ts`, `vine-desk.ts`,
`vine.astro`, `tests/js/vine.test.ts`, `app/scripts/check-vine.mjs`, and the vine
spec/problems files. Checks: `node --test tests/js/vine.test.ts` 17/17 pass;
`node app/scripts/check-vine.mjs` ok; `node app/scripts/check-pages.mjs /vine/` ok.
The operator rejected random-number generators for variety: the gallery uses the
deterministic Halton sequence and exact radius-offset tables only. Broad branch/leaf
choice tables were tried and rejected because every candidate collided; the gallery
now varies whole-number arc and volute radius offsets around the base choices and
rejects any candidate below the clearance floor. A stale dev daemon held `:4321`;
kill the pid and restart a fresh Node 24 server when a new component reports
`FailedToLoadModuleSSR`.

## 2026-12-16 — vine desk: varied spine/branches and standalone theory modules

**Landed in `09e50b53`.** `/vine/` now varies the central spine with nine
contrasting-ratio 4-arc presets and five 5-arc presets, and gives every main branch
(including both bottom branches and the top branch) measured node/orientation
tables (`BRANCH_TABLES`). Halton decisions cycle the small bases so early frames
differ; the MAP-Elites gallery is 4×3 with 18 candidates and 12 clear entries
(10 distinct spines). The standalone modules `app/src/lib/chaos.ts`,
`catastrophe.ts`, `mobius.ts` and `collision.ts` have no vine imports;
`vine-dynamics.ts` re-exports chaos+catastrophe, `vine-warp.ts` adapts mobius, and
`vine-clearance.ts` adapts collision. `state/SPEC-vine-int.md` and its twin were
revised (exact extra map formulas, module ownership, coverage defaults, pre/post
warp clearance caveat, tag formulas, branchBudget floor rule, decisions).

**Checks.** `node --test tests/js/vine.test.ts tests/js/chaos.test.ts
tests/js/catastrophe.test.ts tests/js/mobius.test.ts tests/js/collision.test.ts`:
35/35 pass. `node app/scripts/check-vine.mjs`: ok. `node app/scripts/check-pages.mjs
/vine/`: ok. `node app/scripts/check-db.mjs`: 441/441 pass.

**Next.** Seasons/ordering/branch-budget/desk-readout integration from spec §4.2,
§4.4–4.5 is not built yet.

## 2026-12-16 — variety-curves desk: rational profile, arc weave, smooth chain and method gallery

**Current truth.** Local app `http://127.0.0.1:4321/variety-curves/` → 200; `/variety-curves/`
spec twin `http://127.0.0.1:4321/spec/variety-curves.html` live. Remote not probed (private URL;
carried). HEAD is `0284ea90`; everything in this session landed through `0284ea90` (the previous
handoff's standalone-module action landed earlier in `09e50b53`). Other sessions' uncommitted files
were left untouched: `app/src/theme/marginalia/ornaments.json`, `data/curves.json`,
`data/manifest.json`, `state/PONDER-ARCHIVE-int.md`, `workbench/curve-notes*.json`.

**Landed.** New desk `/variety-curves/` (files: `app/src/pages/variety-curves.astro`,
`app/src/scripts/variety-curves-desk.ts`, `app/src/lib/variety-curves.ts`, `variety-arcs.ts`,
`variety-bezier-chain.ts`, `variety-studies.ts`, `variety-curves-svg.ts`, `exact-sampling.ts`
rational circle/Halton additions, `tests/js/variety-curves.test.ts`,
`app/scripts/check-variety-curves.mjs`, `state/SPEC-variety-curves-int.md`,
`state/PROBLEMS-variety-curves-int.md` + twins). Four-phase rational profile (doorway default
`u1=1/8,u2=5/8,u3=7/8`, heights 50→320→70→130) with rational slope/weight selects; exact rational
circular-arc main weave (36 arcs, target angles 60/90/120/150°, measured 60–165°, min 60°); exact
rational serpentine branches (forward 30–60° divergence, alternating ±36.87° turns, anchored on
main-arc stations, leaf at each tip, confined to a live-slider frame default x [-30,630] z [0,390],
boundary turns); smooth dark-blue cubic Bézier chain fitted to arc stations/tangents (53 spans,
0.28% arc-fit error); pastel centres/angles study; bottom horizontal rule then full annotated SVG
reproduction and ten clean actual-method studies: elevation profile, logistic bifurcation tree,
logistic single-orbit sweep, cusp pitchfork, fold A2, cusp surface A3 wireframe, bimodal crisis map,
rational circle map, Shilnikov rational spiral-loop, U/V/W/M/N shape family. Operator's latest
feedback asked for genuine methods rather than parameter tweaks and said shapes may be U/V/W/M/N,
anything shaped — all ten are distinct and clean (no pastel/angles/frame).

**Checks (2026-12-16).** `node --test tests/js/variety-curves.test.ts`: 6/6 pass.
`node app/scripts/check-variety-curves.mjs`: ok (pastel arcs, centres/angles, leaves, frame sliders,
smooth chain, reproduction, 10 clean study cards, controls redraw). `node app/scripts/check-pages.mjs
/variety-curves/`: ok. `npm --prefix app test`: 107/107 pass. `node app/scripts/check-db.mjs`:
441/441 pass. `scripts/test.py --fast`: red only on carried `MemoryStalenessTest` (said-deep2 newest
2026-12-04 vs last commit 2026-12-16); `node --test tests/test_regressions.ts`: 45 tests, 43 pass,
2 fail carried (`SaidRollTest` open said rows lack next steps; `MemoryStalenessTest`). `scripts/recheck.py`:
65/65 pass. `scripts/reading_counts.py` run; counts refreshed. Remote status not probed (private URL).

**Next move.** The next handoff action is the method-family selector on `/variety-curves/`: let the
operator choose one of the ten clean method studies as the main clean drawing with its formula and
readout, keeping the existing desk and checks intact (see `next-fhandoff-int.md` and the new top row
of `state/PLAN-int.md`). The old vine standalone-module row landed in `09e50b53`; seasons/coverage
integration from `SPEC-vine-int.md` §4.2/4.4–4.5 remains unbuilt.

Tried and rejected: six re-parameterised copies of the doorway elevation profile as the variety
gallery — operator said "all the curves look basically same... use the actual math and algorithms",
replaced by ten actual-method studies (`0284ea90`); arcs built only from floating circumcircles with
no smooth joins — replaced by exact-rational circumcircles plus the dark-blue G1 cubic chain;
branches attached to off-vine guide points — fixed by anchoring to actual main-arc stations; fixed
`u` stations for the weave — arcs piled on the plateau, fixed by equal arc-length stations;
`SplitMix64` bit-mixing PRNG — operator would not use what has no geometric explanation, removed.

## 2026-12-16 — variety-curves desk: method-family selector

**Built.** `/variety-curves/` now has a `method family — main drawing` selector
(`#variety-method`): default `desk` shows the live annotated rational elevation-profile
arc weave, and each of the ten clean method studies replaces `#variety-figure` with its
clean monoline drawing, sets the status line to its family/name/caption, and reveals
`#variety-method-info` with `#variety-formula` and `#variety-readout`. Each
`VarietyStudyPreset` carries `formula` and `readout` strings; reset returns to `desk`.
Checks: `node --test tests/js/variety-curves.test.ts` 7/7 pass;
`node app/scripts/check-variety-curves.mjs` ok (all ten selected with clean geometry and
visible formula/readout); `node app/scripts/check-pages.mjs /variety-curves/` ok.
Spec updated (`state/SPEC-variety-curves-int.md` §9.1). Committed `3819c592`.

## 2026-12-17 — variety-curves desk: study vines above the line, standard images below

**Built.** The `Variety — clean studies by method` section now sits above the horizontal
rule and draws each of the ten studies as a clean monoline vine following that method's
hidden base curve (`studyVineSvg`, new `app/src/lib/variety-study-vines.ts`): equal-arc
stations, exact-rational bowed circular arcs, G1 smooth cubic chain, small leaves, and the
base guide kept only as `stroke="none"` `data-role="guide"`. The standard clean method
drawings are copied unchanged as `standard-card`s below the rule (with the annotated
educational figure). The logistic tree and sweep guides are rotated -90° on screen so the
vines grow upward; the tree uses sorted rank branches `[0,2,4,5,7,9,11]` with a short
moving average and 9 arcs per branch (all 12 raw ranks looked like a scribble and were
rejected). The main selector now shows `study.vineSvg`. Operator clarified the U/V/W/M/N
shape family was illustrative base curves with rising/drop-off points. Checks:
`node --test tests/js/variety-curves.test.ts` 8/8 pass; `node
app/scripts/check-variety-curves.mjs` ok (order, hidden guides, ten vine + ten standard
cards, selector); `node app/scripts/check-pages.mjs /variety-curves/` ok. Spec §9.2 and
READING row updated. Committed `f36c6dd4`.

## 2026-12-17 — variety-vine saved; variety-curves shows main curves with outlier sides

**Built.** Current vine page copied to `/variety-vine/` (`app/src/pages/variety-vine.astro`,
`app/scripts/check-variety-vine.mjs`, spec `state/SPEC-variety-vine-int.md`).
`/variety-curves/` rebuilt as the main-curve page: no vines, no arc-weave desk controls;
above the rule ten study cards show each clean method with a 2 pt main curve and two 1 pt
outlier sides from the same formula with small parameter/coefficient variations; below
the rule ten plain standard base curves (profile plain rational profile curve). Selector
`#variety-method` shows the selected study's outlier drawing + formula/readout. New
`app/src/lib/variety-outlier-svg.ts` checks intersections (main vs plus/minus, plus vs
minus per path; polyline segments; shared endpoints count), tries variations 5% → 0.3%
and shrinks to avoid crossings, else flags red dots and records counts. All ten studies
clear at ±5% with 0 intersections. Guards: `node --test tests/js/variety-curves.test.ts`
10/10; `node app/scripts/check-variety-curves.mjs` ok; `node app/scripts/check-variety-vine.mjs`
ok; `node app/scripts/check-pages.mjs /variety-curves/ /variety-vine/` ok. `astro check`
still has the 3 carried unrelated errors in `chain-accept.ts`/`chosen.ts`. Specs
`state/SPEC-variety-curves-int.md` §9.3 and `state/SPEC-variety-vine-int.md`; twins generated.
Committed `360aeb92`.

## 2026-12-17 — shapes retired, variety studies in SQLite, repo status registry

**Shapes retired.** Operator: take out `Shape family · U · V · W · M · N` unless matched by a variety curve; no parabola or lines. Removed `method-shapes`/`shapeFamilyStudy` from `app/src/lib/variety-studies.ts`, the pages, both browser checks and the JS tests; active studies are now nine. A future Y or rising/drop shape must come from an actual method formula, e.g. a rotated/mirrored part of the logistic bifurcation tree. Recorded as rejected in `state/repo-status.json`.

**Database integration.** `scripts/register_variety_studies.mjs --write` writes nine `Study` rows (`study-variety-*`, page `/variety-curves/`, status `in-progress`, note JSON with formula/readout). Each study carries a stable `studyUid`; pages/cards expose it as `data-study-uid` and the main figure sets it on selection. `scripts/check_page_curves.mjs` now verifies active variety Study rows and rejects stale `/variety-curves/` rows. Ran `--write` (9 inserted), `check_page_curves.mjs` ok (441 curves, 17 studies), `check-db.mjs` ok (441/441).

**Loose coupling.** Added link lines on `/variety-curves/`, `/variety-vine/` and `/vine/` to each other and to `/exp/` and `/plates/`; no shared page state or imports between pages. Shared formulas stay in active libs (`chaos.ts`, `catastrophe.ts`, `exact-rational.ts`, `svg.ts`).

**Repo status spec.** New `state/SPEC-REPO-STATUS-int.md` + machine registry `state/repo-status.json` classify 11 active, 2 dormant and 2 rejected areas with coupling rules; `scripts/check_repo_status.mjs` and `tests/js/repo-status.test.ts` enforce statuses, path existence, forbidden patterns (no `method-shapes`/shape-family strings; no RNGs), and active variety Study uids. Spec twins regenerated; `state/README.md` row added; READING row updated. Dev server had cached a stale page after edits; restarted on :4321 (`node v24.22.3`, astro 7.4.13).

**Checks.** `node --test tests/js/variety-curves.test.ts tests/js/repo-status.test.ts` 12/12 pass; `node app/scripts/check-variety-curves.mjs` ok; `node app/scripts/check-variety-vine.mjs` ok; `node app/scripts/check-pages.mjs /variety-curves/ /variety-vine/ /vine/` ok; `node scripts/check_repo_status.mjs` ok. Committed `57256a89`.

## 2026-12-17 — turtle graphics variety-curve spec (proposed, not built)

**Written.** `state/SPEC-variety-turtle-int.md` defines the turtle language:
`begin` at (0,0) heading 0° E on the x-axis; interchangeable `N/S/E/W` with E=0°,
N=90°, W=180°, S=270°; `forward`/`straight`/`drop`; `arc`/`curve` with
`left`/`right`, `to` heading / `by` angle / `shallow`; a closing arc before `end`
that may omit its length and solve `y_end = 0`; and `end` requiring heading 0° E
and y=0 (baseline gap reported, never snapped). Worked example normalises the
operator's S-curve/drop/recovery script with a proposed `shallow = 15°`
(CONFIRM in §10). Exactness: cardinal straight/cardinal headings exact rational;
arcs of given length and non-cardinal degrees sampled (π in radius). Includes
proposed modules, page/check/test plan, loose coupling links, inherited
half-inch margin/positive-y rules and 10 CONFIRM decisions. Twin generated at
`/spec/variety-turtle.html`; READING tier-2 row added. Committed `735e2386`.

**Revised `bbedd1d4`.** `state/SPEC-variety-turtle-int.md` now centres the
module on one **high-level curve over the whole path** plus computed **companion
curves on either side**; corners are internal events, not curve ends. It covers
sentence → deterministic numbered turtle code, preset radii `5,10,15…`, exact
rational-circle turns (3-4-5, 7-24-25) versus sampled degrees, `turn` corners,
`arc ... radius`, closing `arc ... on x-axis`, deterministic gestures/macros
(`gentle s curve`, etc.), proposed `TurtleCurve` Prisma model + JSON
`curve-lab.turtle-curve/1`, database/editor/save/load page, companion
intersection check and 12 CONFIRM decisions. Twin regenerated; commit
`bbedd1d4`.

## 2026-12-17 — /variety-turtle/ built: rational fractions, companion sides, database and show/hide controls

**Landed `dce09bc3`.** New active `/variety-turtle/` page implements the
turtle-authored whole-path high-level curve and companion sides. Operator's
override applied: geometry uses exact rational fractions via the existing
`rationalCircleDirections` table (`exact-sampling.ts`); no `Math.sin`/`cos`/`tan`
in `turtle-commands.ts`, `turtle-path.ts` or `turtle-svg.ts`; degree labels are
approximate readouts. New modules: `turtle-commands.ts` (sentence translator,
line-numbered parser, gestures, ×5 lattice scaler), `turtle-path.ts` (pose,
turns/internal corners, straight/arc ops, `on x-axis` exact rational closing
solver, companion offset-band law with round outer/bevel inner joins, collision
problems via rational sampling), `turtle-svg.ts` (2 pt main, 1 pt side curves,
x-axis datum, start/end, serif/handwriting lead-in/end flourishes, problem
markers). Page: sentence box, numbered editor, draw/lattice×5/reset, show/hide
side curves button, show/hide problems button with panel, readout, JSON preview,
save/load via `/api/turtle-curves/`. Database: Prisma model `TurtleCurve` pushed
to SQLite; seeded `study-variety-turtle-0001` ("S-curve with drop and recovery")
with the operator's exact worked example. Verifier report: 4 problems on the
default ±1 band (1 collapsed companion radius at line 3 and 3 main/companion
crossings) listed behind the problems button.

**Checks.** `node --test tests/js/turtle.test.ts` 8/8; `node
app/scripts/check-variety-turtle.mjs` ok (translation, edit/redraw, side/problem
toggles, line errors, save/load/API JSON); `node app/scripts/check-pages.mjs
/variety-turtle/ /variety-curves/ /variety-vine/ /vine/` ok; `check_repo_status`
12 active/2 dormant/2 rejected; `check_page_curves` and `check-db` ok. `astro
check` still shows only the 3 carried unrelated errors in `chain-accept.ts` /
`chosen.ts`. Spec updated to built at `state/SPEC-variety-turtle-int.md`
(§11 decisions confirmed); README/READING/repo-status row updated. Follow-up:
wire `data/turtle-curves.json` into the visible-record exporter; add a real
`catastrophic` formula family behind the existing family slot.

## 2026-12-17 — reusable path analysis and selectable/editable turtle points (`0a20555a`)

**New reusable module** `app/src/lib/path-analysis.ts` (spec
`state/SPEC-path-analysis-int.md`): analyses points / tiny-line strokes
(Hershey), cubic and quadratic chains, mixed ordered pieces and compound
multi-stroke paths with one API. Returns method (`polyline`/`sampled`), bounds,
length, chord/bend, signed and absolute area + centroid, crossing pairs and
meeting places (reusing `crossings.ts`), total/net turning, corners, curvature
max/median, discontinuities and warnings. `analyseTurtleCurve` adapter in
`turtle-path.ts` flattens turtle arcs by rational directions and every valid
`buildTurtle` result now carries `analysis`; page readout and JSON record show
it. Tests cover square, figure-eight, Hershey-like H glyph (3 tiny-line
strokes), four-cubic circle, mixed line+cubic and the turtle example.

**Selectable editable points** on `/variety-turtle/`: four hollow points per
primitive (quarters, half, three-quarter, end) in `turtle-edit.ts`; click
selects a point and highlights it. Arrow keys: line points move endpoint in x/y
(1 unit, Shift 5; midpoints scale by 1/fraction); arc points ←/→ turn target
heading ±2°, ↑/↓ make more/less curve (radius ×0.85 / ÷0.85). Selected-point
panel has radius / more curve / less curve / direction of travel / turn side /
straight length inputs and deselect; every change rewrites that numbered
command line and rebuilds. Closing `on x-axis` arc points stay selectable but
report that the solver fixes them. Added section 8.1/8.2 to turtle spec, new
path-analysis spec twin, repo-status area `path-analysis` (13 active, 2
dormant, 2 rejected), READING rows. Checks: `tests/js/turtle.test.ts` 10/10,
`check-variety-turtle.mjs` ok (including click/arrow/radius/more edits),
`check-pages.mjs` 4 pages ok, `check_repo_status.mjs` ok; `astro check` only
carried 3 unrelated errors in `chain-accept.ts`/`chosen.ts`. Committed
`0a20555a`.

## 2026-12-17 — variety curve solver, formula sides, grey fit and settled term (`612468ed`)

**Term settled in `AGENTS.md`:** variety curves = curves made by actual
catastrophe/chaos formulas (catastrophe potentials/manifolds, logistic/bimodal/
torus maps, Shilnikov/torus loops), never a generic high-degree polynomial or
Bézier fit substituted for the shape; generic measurement belongs in the
separate analysis module.

**New solver `app/src/lib/variety-solver.ts`** (spec
`state/SPEC-variety-solver-int.md`): fits one actual variety family over the
whole target path by deterministic parameter-grid + arc-length-normalized bbox
RMS (families: cusp catastrophe potential A3, cusp manifold, fold potential A2,
bimodal crisis map, torus map, logistic map graph). Returns fitted family,
formula with params, residual, reversed orientation, grey fitted points, and
left/right companion points from the same formula with each side's parameter
perturbation solved so average nearest distance from grey equals its width in
model units. Exact-fit tests recover cusp `a=-1,b=0` and logistic `r=3.5`.

**Turtle page (`/variety-turtle/`) integration:** every build attaches
`varietyFit` and `companions.law = "variety-formula"`; SVG draws grey fitted
formula (`data-role="turtle-variety-fit"`) behind companions/main; page has
separate `left side width` / `right side width` inputs default 0.5 each, fit
family/formula/residual readout, and JSON/API records include widths/params/fit.
Example fits cusp catastrophe potential A3 (residual 0.1416) with 8 reported
problems (crossings) behind the problems button. Edit-point clicks now pick the
nearest point to the cursor (28 px) so closely spaced markers on short arcs stay
selectable; seeded record `study-variety-turtle-0001` refreshed. Specs, twin
HTML, repo-status (14 active/2 dormant/2 rejected), PROBLEMS row 2, READING row
updated. Checks: `tests/js/turtle.test.ts` 11/11, `check-variety-turtle.mjs`
ok, 4 page checks ok, `check_repo_status.mjs` ok, `check_page_curves` and
`check-db` ok; `astro check` only carried 3 unrelated errors. Committed
`612468ed`.

## 2026-12-17 — operator correction landed: sharp catastrophe-cliff fit and formula text below figure (`2f0d5cd7`)

**Operator correction landed.** "ok but put the formula below the illustration
in text. with an explanation. those dont look catastrophic to me. there must be
a sharp drop off. what did you actually do?" — built in `2f0d5cd7`:

- Added the `catastrophe-cliff` variety family to `app/src/lib/variety-solver.ts`:
  smoothstep rise `H(3s² − 2s³)` to crest `H` at `u₁`, crest to `u₂`, then a
  rational quadratic fall `x = u₂ + (1−u₂)t²`, `z = T + (H−T)(1−t)²` with a
  vertical tangent at the crest. On the worked example
  it wins naturally on RMS with `u₁ = u₂ = 0.65`, residual `0.0996` (smooth cusp
  was `0.1416`) and `maxDropSlope = 105.8` (cusp `3.1`), so the grey curve now
  shows the near-vertical drop at x ≈ 4.
- `VarietyFit` carries `maxDropSlope`, `leftFormulaWithParams`,
  `rightFormulaWithParams`; companions and saved JSON/API carry them too.
- `#turtle-fit-explanation` sits directly below `#turtle-figure` and prints the
  fitted formula with parameters, family name, parameters, residual, steepest
  drop slope, a plain-English explanation and both side formulas with parameters;
  it updates on every redraw/width change.
- Specs `state/SPEC-variety-solver-int.md`, `state/SPEC-variety-turtle-int.md`,
  PROBLEMS row 3 and twin HTML updated; seed record `study-variety-turtle-0001`
  refreshed to `catastrophe-cliff`/residual `0.0996`/`maxDropSlope 105.79`.

**Check gate fixed in `cc24327f`:** `chain-accept.ts` and `chosen.ts` made
modules so `astro check` reports 0 errors; `eslint.config.js` browser globals
gained `getComputedStyle` and `Node`, and `check-pages.mjs` dropped the duplicate
global comment so `npm --prefix app run check` exits 0 (warnings 4, errors 0);
regenerated stale `state/CHEBYSHEV-ANALYSIS-int.md` + HTML so `test.py --slim`
passes.

**Current checks:** `tests/js/turtle.test.ts` 11/11, `check-variety-turtle.mjs`
ok (including formula section below figure, steepest drop slope, saved JSON),
`check-pages.mjs` 4 pages ok, `check_repo_status.mjs` ok, `check_page_curves`
ok, `check-db` ok, `npm --prefix app run check` exit 0, `npm --prefix app test`
107/107, `test.py --slim` passes. **Known pre-existing red:** `node --test
tests/test_regressions.ts` has 43 pass and 2 fail from the local /said/ roll
administration — `state/SAID-CHECKLIST-int.md` has 30 old `open` rows with no
next step plus 5 new messages not yet folded, and `data/said-deep2.json` is
13 days behind (`MemoryStalenessTest`). Those need `/memory` + `/reflect` or the
operator's checklist edit; they are not code faults.

**Next move.** Run `/memory` then `/reflect` to fold the 5 new `/said/` messages
and merge the open checklist rows honestly, and refresh the sidechat roll, so
`tests/test_regressions.ts` returns to 46/46. **Tried and rejected:** none; the
old smooth cusp-potential as the example fit was rejected because it hid the
drop.

## 2026-12-17 — two workflow tracks, pruning question list and GitHub catch-up (`b546f946`, `24c76368`)

**Operator direction.** "go through spec repo status md and consider if we should split
the repo in 2 parts to avoid going over context... we wont split the repo actually but
just divide the workflow so that context is not a problem... we reached 100% recently.
Then begin to organize and prune. make a list of questions for files and folders for
pruning... push what we have, etc. make sure github is happy."

**Landed:**
- `state/TRACKS-int.md` records why the repository stays one and how the workflow splits
  into two tracks: `core` (8 active + dormant legacy areas) and `variety` (6 active +
  rejected history areas). `state/repo-status.json` now has `tracks` and a `track` field
  on every one of its 18 areas; `variety-turtle`'s stale `offset-band` coupling text was
  corrected to the `variety-formula`/`catastrophe-cliff` law.
- Short track reading lists `state/READING-core-int.md` and `state/READING-variety-int.md`
  (54 lines each, cap 140 checked by `scripts/check_repo_status.mjs` and
  `tests/js/repo-status.test.ts`). `state/READING-int.md` gained the **short opening**
  section and keeps the full Tier 0 table only for memory/plan/cross-track work.
  `v-focus.md` notes it is the vine-only shortcut inside the variety track.
- `/focus`, `/fhandon`, `/fstart` now read the short opening + the chosen track list,
  not all Tier 0 files; `state/COMMANDS-int.md` regenerated, global doorways restored,
  and `mem-refl-think/LOG.md` records the change. `AGENTS.md` carries the two-track rule;
  `state/DESIGN-int.md` records the decision.
- `state/SPEC-REPO-STATUS-int.md` defines a fourth status `archive` (history only, never
  loaded or imported; moving/deleting waits for the operator) alongside active, dormant
  and rejected. `state/PRUNE-QUESTIONS-int.md` is the list of 29 questions with inventory
  (tracked count, disk size, last commit) and proposed labels for root folders/files and
  the 202MB `workbench/` mixed area; no path was deleted or moved.
- Gate fixes in `24c76368`: refreshed `llms-full.txt`, `mem-refl-think/LOG.html`,
  `state/CHEBYSHEV-ANALYSIS-int.md` + HTML (template now carries the speed-rows warning),
  `scripts/ph_math.js`/`workbench/ph_math.js` header aligned, and the banned word in
  `app/src/pages/exp-notes.astro` replaced with "complex numbers".

**Checks green now:** `node scripts/check_repo_status.mjs` (14 active, 2 dormant, 0 archive,
2 rejected; 18 areas; 2 tracks), `tests/js/repo-status.test.ts` 2/2, command register 4/4,
`scripts/check_command_log.py`, `scripts/check_formula_first.py` (0 offenders),
`test_formula_first`, `test_doc_twins`, `test_llms`, `test_page_assets`, `scripts/recheck.py`
65/65, `npm --prefix app run check` exit 0. **Full `test.py --full` remains red outside
this work:** `test_catalogue_quintic`, `test_formulae_record`, `test_hybrids` fail because
the database/notes working tree has concurrent data updates (96 chosen vs old expected 58;
new c-0010ba/0022b/0001c records missing conversion slots); `tests/test_regressions.ts`
still has the two pre-existing `/said/` roll failures and `test.py` does not reach JS
tests when a Python module fails. The carried uncommitted working tree files from another
session (`data/*`, `workbench/curve-notes*`, `state/PONDER-ARCHIVE-int.md`,
`workbench/ph-nth-sandbox.html`, `opencode/`) were left untouched.

**GitHub:** pushed `main` from `0c99cc79` through `c6ac1e40` (`origin/main` matches HEAD;
GitHub reports 7 pre-existing Dependabot vulnerabilities in `app/package-lock.json`, one
critical `cross-spawn`). No automatic CI runs on push; the only workflow is the manual
`native` workflow.

**Next move:** operator answers the `state/PRUNE-QUESTIONS-int.md` rows (Q1–Q29); then
apply the chosen active/dormant/archive labels in `repo-status.json` and track lists.

## 2026-12-17 — turtle branching/chaos moves and twenty-archetype gallery (`70339524`)

**Operator ask.** "for the variety curves, add the turtle commands fork, branch,
diverge, whatever will be needed for true chaotic and catastrophic curves. consult
the 6-7 different methods... then try it yourself to build up a gallery of
archtypal examples like the first one... try for 1-20 to start."

**Landed in `70339524`:**
- New turtle commands in `turtle-commands.ts` / `turtle-path.ts`:
  `branch left|right by <angle> forward <length> [radius <r>]`,
  `diverge both|left|right by <angle> forward <length> [radius <r>]`,
  `fork levels <n> angle <angle> length <length> ratio <r>` (alias `bifurcate`,
  binary bifurcation tree, `levels` 1..6), and `spiral left|right turns <n>
  radius <r> ratio <s>` (main-trace quarter-turn spiral, shrinking or expanding).
  All exact rational geometry through the rational circle direction table, with
  no sin/cos or RNG. Side primitives carry a `branch` id; SVG draws them as a
  separate `data-role="turtle-branch-path"` inside the one 2 pt main group, the
  main trace/companions/solver stay on main primitives, branch points are
  visible but non-movable in the point editor, and the lattice scaler scales
  branch forward, branch/spiral radius and fork length.
- `app/src/lib/turtle-gallery.ts` defines twenty archetypes
  `study-variety-turtle-0001..0020` consulting the variety methods (rational
  elevation profile, logistic bifurcation tree and single-orbit sweep, cusp
  pitchfork/surface, A2/A4 catastrophe cascades, cusp manifold, bimodal crisis
  map, rational circle/torus map, Shilnikov spiral loop). First is the worked
  S-curve record unchanged; the other nineteen are closed on x-axis, carry a
  fitted variety formula, and exercise branch/diverge/fork/spiral at least once.
  `scripts/register_turtle_gallery.mjs --write` registered all twenty as
  `TurtleCurve` rows in SQLite (API returned 20 rows; report-only check 0 missing).
- `/variety-turtle/` renders `#turtle-gallery` below the desk with twenty cards:
  built SVG preview (problems/edit circles hidden in thumbs), name, method,
  caption, fitted family/residual, branch/primitive counts and a **load script**
  button that loads script + name + source sentence into the main desk and
  redraws branch paths. Help text documents the four new moves.
- Spec `state/SPEC-variety-turtle-int.md` §4.8/§8.4, twin HTML, PROBLEMS row 4,
  `state/repo-status.json` variety-turtle paths/coupling and `state/READING-int.md`
  Tier 2 row updated.

**Checks green:** `tests/js/turtle.test.ts` 13/13 (new parser/build/geometry/edit
tests and the 20-archetype gallery test), `app/scripts/check-variety-turtle.mjs`
ok (20 gallery cards, load fork archetype 0007, branch path, reset), page check
`/variety-turtle/ /variety-curves/` ok, `node scripts/check_repo_status.mjs` ok,
`tests/js/repo-status.test.ts` 2/2, `scripts/register_turtle_gallery.mjs` report
0 missing/0 changed, `node app/scripts/check-db.mjs` ok, `npm --prefix app run
check` exit 0 (0 errors). Pre-existing dirty files from another session and the
two `/said/` register failures remain untouched/not ours.

**Next move:** operator reviews `/variety-turtle/` gallery cards and scripts; add
more archetypes or tweak command syntax from that feedback.

## 2026-12-17 — operator review fixes and 0021 S-wave (2026-12-17)

**Operator asks.** Remove the two serif tails at start/end of the first
illustration; the things labeled problems in it are not really problems; the
worked script must use preset lattice values ("arc left to 80° radius 1" should
be radius 5 and "forward 5 E"); saved curves should sit in a dropdown so another
can be made by modifying one; and make another typical curve by arcing slowly up
to 90°, going E, arcing slowly right down to about SE, then arcing left to close
on the x-axis.

**Landed:**
- Removed the `flourishes` SVG tails completely (`turtle-lead-in-flourish`,
  `turtle-end-flourish` gone; footer no longer mentions serifs).
- `buildCompanions` no longer turns formula-side crossings into problems; it
  still counts them in `companions.intersections` (readout + SVG subtitle).
  `result.problems` is empty for the clean example, the `show problems` button
  is hidden when count is 0, and the SVG subtitle says "crossings are readouts,
  not problems"; `varietyFitExplanation` says the same.
- `TURTLE_EXAMPLE_SCRIPT` and `TURTLE_EXAMPLE_SENTENCE` now use `forward 5 E`,
  `arc left to 80° radius 5`, `curve ... radius 10`, `forward 5`, `curve left to
  280° radius 20`; every gallery script is emitted on the 5 / 10 / 20 lattice
  via `scaleTurtleScript(..., 5)`.
- Added archetype 0021 "Slow rise, E crest and S wave": `forward 5 E`; `arc left
  to 90° radius 10`; `arc right to 0° radius 10`; `arc right to 315° radius 10`;
  `arc left to 0° on x-axis`; `end`. Gallery is now 21 cards and 21 registered
  `TurtleCurve` rows (`study-variety-turtle-0001..0021`).
- Save card now leads with a "start from a saved curve" dropdown that auto-loads
  on selection into the editable desk, notes that every save makes a new record,
  and the button reads "save as new record"; the desk refresh selects the newly
  saved uid in the dropdown so a loaded curve can be modified into another one.
- Tests/browser check/spec/PROBLEMS row 5/twin HTML updated; SVG subtitle
  font shrunk to fit and end label anchors left near the right edge.

**Checks:** `tests/js/turtle.test.ts` 13/13, `app/scripts/check-variety-turtle.mjs`
ok (no tails, no problem markers, 21 cards, 5/10 lattice example, dropdown save
copy/new uid/load), page check ok, `register_turtle_gallery.mjs` report 0
missing/0 changed, `check-db.mjs` ok, `npm --prefix app run check` exit 0.


## 2026-12-17 — solver recognizes differently aligned crest

Operator script: `begin; forward 5 N; arc right to 0° radius 10; turn right to
270°; arc left to 0° on x-axis; end` — "this time the crest is aligned
differently but the prinicple is the same. see if that recognition can be added
to the curve solver." The curve built closed on x-axis (vertical 5 climb, right
quarter radius 10 to crest heading E, corner S, left quarter radius 15 close) but
solver fell back to `bimodal-map` residual 0.139 because `catastrophe-cliff`
candidates restricted `u₁,u₂ ≥ 0.5`. Expanded the cliff alignment grid to
`0.1..0.8` (19 values incl. 0.38), so this curve selects `catastrophe-cliff` at
`u₁ = 0.2, u₂ = 0.38`, residual `0.0844`, `maxDropSlope` 78.9; first example
remains `u₁ = u₂ = 0.65`, residual `0.0996`. Added as gallery card 0022
(`study-variety-turtle-0022`) and registered (22 rows). Updated solver/turtle
specs, PROBLEMS row 6, tests (14/14) and browser check (22 cards + card 0022
`catastrophe-cliff fit`). Next: operator reviews the aligned-crest fit.

## 2026-12-17 — 0023 convexity-rule solve on the same 0022 turtle curve

The operator asked for "another more exact match... make 023 with the same
starting turtle curve but change the solved curve and see if it is closer. use
a convexity rule on the segments. the second part after the peak is good, but
the first part is not as close..." Two causes were fixed in `variety-solver.ts`:
resampling now happens **after** normalising target/model boxes (raw-unit arc
length depended on target aspect ratio and warped correspondence; first curve
residual improved 0.0996→0.0736); and a new `convex-cliff` family adds a
vertical wall plus convex rational-conic rise/fall with fixed weight `w = 17/24`
(quarter-turn conic, positive weight, monotone slope on each segment, vertical
tangents at wall/crest and horizontal at crest/end). On the same script as 0022,
`convex-cliff` fits `wall = 1/3, u₁ = u₂ = 0.4`, residual `0.000342` and
`maxDropSlope = 520.5` (card 0022 holds `convex-cliff` out and keeps aligned
smoothstep `catastrophe-cliff`, residual `0.0434`, also better than 0.0844).
Added gallery card 0023 (`study-variety-turtle-0023`) with identical script;
gallery now 23 cards and 23 registered `TurtleCurve` rows; card 0022/0023 both
show their family in meta. Tests 14/14 (comparison test), browser check ok,
pages ok, DB/repo-status ok, app check exit 0. Specs, twin HTML, PROBLEMS row 7
updated. Next: operator reviews 0023 fit.


## 2026-12-17 — gallery families, branch colors, 0023 variations, simplified formula

Operator review: color-code illustrations (bifurcation = 2 complementary
pastels; trifurcation = pastel palette); copy 0002–0022 to ids 0024–0044 for
later editing; make 0002–0022 one family showing just the variety curve with
one shared description; make 0023 a family with a few variations showing only
the variety curve and complementary turtle curve; confirm continuous formula and
simplify it using integer scaling. Landed: branch colors in `turtleSvg`
(blue/peach pair for 2 groups, 5-color pastel palette for 3+, fork left/right
subtree ids); `TURTLE_GALLERY` 47 cards with families reference / family-1 21 /
family-2 4 / edits 21, copies 0024–0044 linked by `copyOf`; 0023b/c/d
variations (wall 10, rise radius 15) all fit `convex-cliff` residuals
0.0092/0.0123/0.0145; convex-cliff rewritten with Q(r)=12−7r+7r² integer
formula and displayed as a continuous three-piece curve with a single crest
corner. Gallery cards show shared family descriptions once and formulas below
every curve; helpers `showFit`/`showCompanions` control Family 1 (curve only)
and Family 2 (variety + turtle curve). Tests 14/14, browser check ok, pages ok,
register 47 rows, app check. Next: operator reviews the reorganized gallery.
