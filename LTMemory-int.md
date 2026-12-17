> **THE FIRST RULE — half-inch margins on every HTML page, on every side, at every type size.**
> Operator, 2026-11-28, and twice on 2026-11-29: "use 1/2 inch margins ... i just dont see why you
> insist on wasting the margin space", and "the margins are changing every time i hit cmd + or -;
> keep them the same 1/2 inch all the time, but raise or lower the type size". Set once in
> `app/public/vendor/app-shell.css` as a **viewport fraction** — `padding: max(12px, 3.125vw)` — because
> a physical unit (`in`, `px`) scales with the browser's zoom and a viewport fraction does not: 3.125vw
> is 48 px (half an inch at 96 dpi) on a 1536 px window and stays the same screen size at every zoom.
> A page never declares its own margin, and `node app/scripts/check-pages.mjs` fails when `main`'s
> padding-left is not 3.125vw of the viewport.

# LTMemory-int — long term memory

> **We work from the formulae, not from the speed curves.** A curve is `x(t)`, `y(t)` and an
> origin. The stored `speedX`/`speedY` rows are the curve's derivative — the rate the point moves,
> not the point. Exact fractions show **37 of 40** row curves integrate to their printed formula
> coefficient for coefficient (`redo.md` R7, corrected 2026-12-08); only the three decimal fits
> differ. Every record that holds them is stamped `speedNote: "DO NOT USE FOR BEZIERS…"`,
> and the chain, figure and measurement all come from the formula. A speed pair is integrated only
> when the record holds no formula at all, and then the file says so. Operator, 2026-12-08: "keep
> to the original formulae, not integrals or speed curves unless there is no other way!"

Read this first, every session. It exists so a new session can be useful in two
minutes, and so the same ground is not dug twice.

## Read in this order

1. **this file** — the map and the invariants.
2. `state/ACHIEVEMENTS-int.md` — every result we have, with the command that
   re-derives it. Start a session with `.venv/bin/python scripts/recheck.py`.
3. `state/HANDOFF-int.md` — current truth, what is in flight, what is next.
4. `goals.md` — the long arc: plant-forms → ornament-forms.
5. `workbench/workbench.html` — the pages, chosen by intent.

Nothing else unless the action names it. `app/src/content/docs/docs/handover.md` is deliberately long.

## The point

Find the classic and archetypal curves — the shapes that recur in ornament,
lettering, architecture and nature — by searching higher-order rational
parametric polynomials, which are curves written as a ratio of two polynomials in
a parameter `t`. Exactness is the means, not the end: with exact arithmetic a
found curve can be measured, named and recognised again instead of being redrawn
by eye. Operator, 2026-11-30: "the deeper point of the project; to find classic
or archetypal curves by using higher order rational parametric polynomials".

**The formula is the object; data is evidence.** Operator, 2026-12-01: "when i say
dont fall back on statistics and data collection, find a way to focus your thinking
on higher things; the formulae that makes data. anyone can crunch data." A curve is
`x(t)`, `y(t)` and an origin. The coefficient rows, the sampled path, the dots, the
database row are all products of that formula and are named as products. Answer with
the formula first, then the numbers; measure only to test what the formula says. The
rule is kept by thinking, not by a new checker — "harness yourself without blocking
yourself". Full text: `AGENTS.md` §Reason from the formula.

**The even–odd split, and why the steps go two at a time.** Write `w = 2t − 1` and `u = w²`.
Every polynomial splits exactly as `p(t) = E(u) + w·O(u)`, and the split halves the
degree (`deg E ≤ ⌊n/2⌋`, `deg O ≤ ⌊(n−1)/2⌋`), so one degree of `E` is two degrees
of `p`. A curve is its own mirror image about `x = c` exactly when `E_x` is constant
and `O_y = 0`. Going 9 → 7 → 5 → 3 is therefore not fitting a smaller curve: it is
the linear condition "the `u⁴` coefficients of `E` and `O` vanish", then `u³`, then
`u²`. Worked example, `c-0022` wave3:

    x(t) = −24t + 230t² − 3196/3t³ + 2664t⁴ − 18288/5t⁵ + 2592t⁶ − 5184/7t⁷
    y(t) = −10t + 46t² − 72t³ + 36t⁴,  origin (0, 0)
    E_x = −79/105,  O_x = 1/2 − 8/3u + 36/5u² − 81/14u³
    E_y = −1/4 − 2u + 9/4u²,  O_y = 0,  mirror axis x = −79/105
    degree 7, content 3

The stored `speedX`/`speedY` rows do **not** integrate to that formula, and the same is
true for all 40 polynomial curves: two objects wear one uid, and the formula is taken as
the curve (redo.md R7). Checked in exact fractions by `tests/test_split.py` (6 tests). The
plan and its log: `redo.md`.

## The rules that cost time

- **The formula as written is the source of a chain.** The operator, 2026-12-08: "keep to the
  original formulae, not integrals or speed curves unless there is no other way". A position
  polynomial, stored control points or the family formula comes first; a stored speed pair is
  integrated only when nothing else exists, and the file says so. For 40 of 40 polynomial curves
  the rows disagree with the printed formula (`redo.md` R7), so a chain from the rows is a chain
  of the rows. Full rule and the measured counts: `state/DESIGN-int.md` §2026-12-08.
- **Language:** new code is TypeScript (AGENTS, 2026-11-24); legacy `.js` is DeepSeek2's
  migration. `astro check` is the only real type check — Vite and Node strip types without
  checking — and `prebuild` now runs it.
- **The trim desk** (`/trim/`): cut a curve's legs off at rational `t = p/q`; the list leads with
  the curves on `/plates`, the rest below; a rows record is sampled with the plate's sampler.
- **No foreground command over 5 seconds.** Background it and continue. The fast
  loop is `scripts/test.py --fast` (15 modules, 75 s on 2026-11-23 — the register's
  plate renders dominate), so it is a background job too; so is the commit gate.
  The operator never waits for a test.
- **Think async.** Start independent jobs together instead of queueing them;
  a long job runs in the background and is reported when it lands, never waited on.
- **A loop runs once per change.** Never re-run a check to confirm it. A second
  run needs a code change and a reason.

## Data and runtime (2026-11-19)

- **Node 24** at `~/node24` is on PATH; the app requires `>=22.23.4`. Astro 7.
- **SQLite through Prisma is the record** (`app/prisma/schema.prisma`,
  `app/prisma/dev.db`, gitignored). Names, importance, rotation, pieces, stars,
  plate stars, users and sandbox saves are rows.
- `workbench/curve-registry.json` is the seed; `curve-notes.json`,
  `finder-stars.json`, `starred.json` and `operator-list.json` are exports.
  Rebuild: `npx prisma db push && node scripts/migrate.mjs && node scripts/check-db.mjs`.
  `migrate.mjs` fills an **empty** database; for new records use
  `app/scripts/add-registry-curves.mjs`. Every curve has `status` and `pngIgnored`
  (page-only curves are `Study` rows), and git follows the PNG flag:
  `scripts/curve_pngs_git.mjs` (apply with `--write`), `scripts/set_png_flag.mjs <uid> keep|ignore`.
- Snapshots and the GitHub sync are automatic; the book pages "Where the data
  lives" and "If something goes wrong" say how.

## The map

| path                                                 | what it is                                                                                                                                                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `curve_lab/`                                         | the engine: `Design`, `Segment`, `Piece`, clearance, fillet, junction                                                                                           |
| `curve_lab/measure.py`                               | **the one exact core**: grid, bend, arc, inflections, closest, in `Fraction`                                                                                    |
| `web/server.py`                                      | the app: auth, rate limit, `/api/render`                                                                                                                        |
| `workbench/`                                         | the input pages, one per idea; each has one generator                                                                                                           |
| `workbench/ph_math.js`, `workbench/ph_nth_panels.js` | the shared page JavaScript, written once by `scripts/build-pages.py`; the pages load these, they do not inline them                                             |
| `workbench/plate_math.js`                            | the plate maths in JS: character rails, the closing caps, cross/leaf/arch/frame                                                                                 |
| `workbench/real-curves.json`                         | the 28 saved curves; the lab inlines it and a test compares the copy with the file                                                                              |
| `scripts/old_plates_export.mjs`                      | the book plates in JS: SVG, 300 dpi PNG, gallery                                                                                                                |
| `workbench/operator-list.json`                       | every stored curve as a button, written by `scripts/operator_list.py`; a browser with no list is seeded from it                                                 |
| `scripts/`                                           | the generators, the doc builders, and the checkers                                                                                                              |
| `scripts/build-pages.py`                             | rebuilds all eight pages that load the shared JavaScript, then the hub                                                                                          |
| `scripts/exact_numbers.py`                           | audits every stored record's grid and bend against `curve_lab/measure.py`                                                                                       |
| `scripts/crossing_audit.py`                          | audits every stored curve's crossing-pair count                                                                                                                 |
| `scripts/check-saved.mjs`, `scripts/check-rails.mjs` | the headless page checks; run with `scripts/test.py --browser`                                                                                                  |
| `.opencode/commands/memory.md`                       | `/memory`: answers from these files with `path:line`, or prints the map; read-only, no subagent                                                                 |
| `.opencode/commands/reflect.md`                      | `/reflect`: writes what a session learned into the right base file, closes gaps, commits                                                                        |
| `.opencode/commands/ltreflect.md`                    | `/ltreflect`: surveys the whole repo's memory — orphans, stale paths, probe failures — and closes at most three gaps                                            |
| `.opencode/commands/think.md`                        | `/think`: reads the memory, takes the open problems on the point, and proposes at most three solutions with a first step; writes nothing                        |
| `mem-refl-think/`                                    | the runs of `/think` that the operator kept: one markdown per run plus an HTML twin, generated by `scripts/mem_refl_think.py` (`--check` fails on a stale twin) |
| `~/.config/opencode/commands/`                       | the global doorways for `/memory`, `/reflect` and `/ltreflect`; project commands load only inside this repo                                                     |
| `state/MEMORY-GAPS-int.md`                           | what `/memory` could not answer, one line per gap, appended by the command itself                                                                               |
| `app/src/content/docs/docs/`                         | the prose book, rendered by Starlight at `/docs`; ph-integer.md and hub.md are generated                                                                        |
| `goals.md`                                           | the long arc: plant-forms → ornament-forms; endings, lattice marks, branches                                                                                    |
| `state/`                                             | `HANDOFF-int.md`, `ACHIEVEMENTS-int.md`, `BACKLOG-int.md`, `monitor.log`                                                                                        |
| `founder/`                                           | screenshots and notes, tracked on purpose so they are backed up                                                                                                 |
| `tests/`                                             | the suite; `scripts/test.py` runs a fast subset by default                                                                                                      |
| `pythagorean-spiral/`                                | the exact spine layer: rational turns, no floating point                                                                                                        |
| `exp/`, `app/src/lib/exp-family.ts`                  | the curve survey: 3,675 root-built curves measured; `/exp-survey/` stars, `/exp-drive/` builds from the drivers, `/exp/` renders                                |

## Page ↔ generator

Every workbench page is built by one script. If you change a page, change its
script; never the HTML.

| page                                                | generator                                                                                                                  |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `workbench/generators.html`                         | `scripts/generators.py`                                                                                                    |
| `workbench/euler-match.html`                        | `scripts/euler_match.py`                                                                                                   |
| `workbench/integer-cubic.html`                      | `scripts/integer_cubic.py`                                                                                                 |
| `workbench/integer-g2.html`                         | `scripts/integer_g2.py`                                                                                                    |
| `workbench/integer-g2-editor.html`                  | `scripts/integer_g2_editor.py`                                                                                             |
| `workbench/integer-g2-piece.html`                   | `scripts/integer_g2_piece.py`                                                                                              |
| `workbench/quadratic-s.html`                        | `scripts/quadratic_s.py`                                                                                                   |
| `workbench/pythagorean-families.html`               | `scripts/pythagorean_families.py`                                                                                          |
| `workbench/euler-square.html`                       | `scripts/euler_square.py`                                                                                                  |
| `workbench/hearts.html`                             | `scripts/hearts.py`                                                                                                        |
| `workbench/catenary.html`                           | `scripts/catenary.py`                                                                                                      |
| `workbench/primal.html`                             | `scripts/primal.py`                                                                                                        |
| `workbench/principles.html`                         | `scripts/principles.py`                                                                                                    |
| `workbench/spine-sheet.html`                        | `scripts/spine_sheet.py`                                                                                                   |
| `workbench/branch-points.html`                      | `scripts/branch_points.py`                                                                                                 |
| `workbench/piece-model.html`                        | `scripts/piece_sandbox.py`                                                                                                 |
| `workbench/fleur-study-01.html`                     | `scripts/study_01.py`                                                                                                      |
| `workbench/ornament-board.html`                     | `scripts/board/build-board.mjs`                                                                                            |
| `workbench/side-tests.html`                         | `scripts/side_kinds.mjs`                                                                                                   |
| `workbench/workbench.html` (the hub)                | `scripts/hub.py` + `workbench/manifest.json`                                                                               |
| `app/src/content/docs/docs/ph-integer.md` + `.html` | hand-written prose; its figures come from `scripts/generators.py`. The old `scripts/ph_doc.py` named here no longer exists |

Two pairings have mismatched names (`piece-model`, `fleur-study-01`); they are
listed here rather than renamed, because the scripts are referenced elsewhere.

## The checkers

| command                                           | what it proves                                                                                                  |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `scripts/recheck.py`                              | the claims re-derived from scratch; writes `state/ACHIEVEMENTS-int.md`                                          |
| `scripts/test.py`                                 | the fast suite; `--full` for everything, `--browser` to add the page checks                                     |
| `scripts/build-pages.py`                          | rebuilds every page that loads the shared JavaScript — **run after editing `ph_math.js` or `ph_nth_panels.js`** |
| `scripts/exact_numbers.py`                        | every stored grid and bend equals the exact core (`--write` repairs)                                            |
| `scripts/crossing_audit.py`                       | every stored crossing count equals the router (`--write` repairs)                                               |
| `scripts/operator_list.py`                        | rebuilds the button list from the stored records                                                                |
| `scripts/check-saved.mjs`                         | the saved-curve buttons seed, repair, undo and load                                                             |
| `scripts/check-rails.mjs`                         | rails draws, and the complementary controls exist, on five pages                                                |
| `scripts/hub.py`                                  | rebuilds the hub and every page's bar — **run after any page generator**                                        |
| `scripts/monitor.py`                              | tells a local failure from a network one                                                                        |
| `scripts/curve_pngs_git.mjs`                      | every plate and figure PNG is tracked exactly when its row keeps it                                             |
| `scripts/check_page_curves.mjs`                   | every curve on the study pages is a Curve or Study row with a known status                                      |
| `scripts/check_book_plates.mjs`                   | every plate is 3000 px at 300 dpi, read from the PNG header                                                     |
| `scripts/check-trim.ts`                           | the trim desk's fractions reach the cut, and a decimal is refused                                               |
| `scripts/check_asks.py`                           | the operator's asks are in `state/ASKS-int.md` and closed with proof                                            |
| `scripts/said_checklist.py --who me` (or `deep2`) | each chat's `/said/` file has a row per statement, done rows proved                                             |

## Working rules learned the hard way

- **Links, not tabs.** Never open a page for the operator — no `open`, no new tab.
  Put the URL in the reply; they ctrl-shift-click it. Opening steals focus and has
  left duplicate tabs on their screen.
- **Curves, not jagged lines.** Join stations with a cubic Bézier chain
  (Catmull-Rom); say the drawing between them is approximate. Exact points, wrong
  shape, is still a wrong figure.
- **Read the last spec before a new page.** Start from the previous page's clean
  spec and problem file; inherit the invariants that apply and say which ones. The
  first pair is `SPEC-prime-mover-int.md` / `PROBLEMS-prime-mover-int.md`, then
  `SPEC-stage-two-int.md`.
- **Two specs per page.** `state/SPEC-<page>-int.md` is the clean description —
  purpose, words, layout, rules with a check each — and it is what you work from.
  `state/PROBLEMS-<page>-int.md` holds every fault the page has had, the operator's
  words, the cause, the fix and the guard. Never put the history in the clean spec.
  First pair: `SPEC-prime-mover-int.md` and `PROBLEMS-prime-mover-int.md`.
- **Patch a line; rewrite a structure.** One-line fix: patch with a unique
  anchor. Anything structural (rename, move, several sites): rewrite the file
  cleanly in one pass. A page left with dead helpers and dead controls is a
  patching scar, not a coding style — `app/src/scripts/prime-mover-engine.js` was rewritten
  on 2026-11-19 for exactly this, and `app/scripts/check-prime-mover-page.mjs` now
  asserts the result.

- **The page is the evidence, not the source.** A control that is correct in
  `scripts/` and stale in the browser looks broken; `scripts/build-pages.py`
  plus `tests/test_page_assets.py` exist for that fault.
- **A failed read must never become a write.** The saved-curve store keeps a
  backup and a mirror, and refuses to treat a damaged value as an empty list.
- **Tag a page that works.** `page-works-2026-11-16` is the first; a `git tag`
  after a verified page is cheaper than re-fixing it.
- **One number, one definition.** Grid is grid; the crossing count is _crossing
  pairs_, not places; a triple point is three pairs.

## One server

```sh
.venv/bin/python scripts/serve.py        # http://127.0.0.1:8003
```

Start it at the top of **every** session; it is idempotent, so running it
when it is already up prints "already serving" and exits 0. It serves the repo
and redirects bare page names (`/catenary.html`) to
`/workbench/catenary.html`. Do not start a second `http.server` — 8003 is the
one, and ports 8000/8001/8002 belong to other projects.

## Browsers and links

Two Chromes, one app. The default profile is the expensive one; the throwaway
profile at `$TMPDIR/chrome-curve` is for workbench pages and has no extensions,
no sync. It does **not** restore a session; it opens one local page,
`workbench/tabs.html`, listing only the tabs saved for the current focus.

| want                                         | do                                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| workbench pages in the light browser         | Dock app `Curve Lab Browser`, or `scripts/chrome-curve.command`                                     |
| save the tabs you have open as the focus set | Dock app `Save Curve Tabs`, or `scripts/chrome-curve.command --save` (writes `workbench/tabs.html`) |
| reopen that set                              | launch normally, or `--saved`; it opens the one local page                                          |
| the default focus pair                       | `--default` (the lab and the book gallery)                                                          |
| one link in the light browser                | `curve-open <url>` (`~/bin`, on PATH) — also takes `catenary.html`                                  |
| your real Chrome while the light one runs    | `chrome-main [url]` (`~/bin`)                                                                       |
| a link in this chat                          | click it; it goes to the default browser (main Chrome)                                              |

- **Why quit:** to release swap and RAM, not to preserve state. The design is
  in `localStorage`, the tab set is one local page; nothing has to stay open to
  keep the work. Open only the one tab the focus needs.
- **One icon per app.** `Curve Lab Browser` keeps `CurveLab.icns`;
  `Save Curve Tabs` has its own `SaveCurveTabs.icns`, generated from
  `scripts/browser-apps/save-curve-tabs.svg` (a cream curve and a gold down
  arrow). Two apps, because a Dock click cannot pass `--save`.
- Both labs keep the on-screen design in `localStorage` (`square-lab-state`) and
  restore it on load; the saved-tabs links open in a new tab, so the launcher
  page stays put. The saved set is still just URLs.
- Both Dock apps are in `~/Applications` and only hand off to the repo launcher:
  `Curve Lab Browser` opens the saved-tabs page, `Save Curve Tabs` runs `--save`
  and notifies (a .app has no terminal). The save app's snapshot excludes the
  saved-tabs page itself.
- The saved-tabs page is generated and ignored by git; the URL snapshot is in
  `~/.config/curve-lab/tabs.json`. Saving reads the light profile's debugging
  port (9224), so an instance started before the port was added must be
  relaunched once.
- The Dock's Chrome tile activates **whichever instance is running**, because
  macOS identifies the app by bundle, not by `--user-data-dir`. With the light
  profile up, that tile brings the light window forward. `chrome-main` is the
  way round it.
- **Do not run both.** Memory is additive: 2026-11-04 measured main Chrome at
  3362 MB/31 procs plus the light one at 667 MB/12 procs, 2.3 GB of swap on an
  8 GB machine. Quit the light one when the work is done.
- **`!command` works in the OpenCode prompt** — it runs as a shell command. Two
  early attempts failed because text had been prefixed before the `!`
  (`curve-open $ !curve-open …`), not because the prefix is unsupported; the
  bare `!curve-open https://example.com` is the form that works.
- Chrome settings that keep a stray launch cheap: `chrome://settings/onStartup`
  → _Open the New Tab page_, `chrome://settings/performance` → Memory Saver on,
  `chrome://settings/system` → background apps off.

## Invariants

- **Exact means an integer or a rational fraction** — a ratio of two whole
  numbers, e.g. `3/5`, `−117/125`, or the integer `1`. It does not mean a decimal
  (`0.6` hides the ratio) and it does not mean the Python type: `Fraction` is only
  how the value is held and checked. Anything claiming exactness is computed in
  whole numbers or `fractions.Fraction` and asserted, never sampled.
- **Geometry before the figure.** Read `state/GEOMETRY-int.md` — the Euclid
  propositions this project leans on (I.4, I.47, III.20), the reflection and
  rotation facts, and the orbit. A figure is the drawing of a named geometric
  object; if the object cannot be named, the figure is not ready. Two circles off
  the page came from drawing first and naming second.
- **No rounded number places a point.** A position comes from an exact index
  and exact rational coordinates. A rounded angle (`53.1301°`) may be printed as
  a readout, never used to compute where a dot sits — that is a nudge, and it
  hides the one thing worth seeing: a step of `(3+4i)/5` turns `atan(4/3)`, so
  stations drift from a pure sine instead of following it.
- **Show fractions, not decimals.** A decimal is a sample of a fraction and must
  never stand where an exact value exists. The operator reads `3/5 + 4/5i` at a
  glance and cannot check `0.600 + 0.800i`. Degrees are the one exception: they
  are a readout of a rational turn, and they say so.
- **Every percentage is an error**, as a share of a stated reference. Where a
  number is not an error, say so in words.
- **A curve is cheap exactly when it has a singularity** — a node, cusp or
  triple point. Smooth curves (squircle, heart) are not rational and cannot be
  made exact.
- **One grid per curve** for now; the grid is a factorisation problem, not a
  size problem.
- **A 30° turn is an integer map only on the triangular lattice.** The 30° expand
  `(a, b) → (2a − b, a + b)` is integer everywhere and ×√3; the 30° contract
  `((2a − b)/3, (a + b)/3)` is integer only on the sublattice where the coordinates divide by 3.
  The **pair** expand then contract is `(a, b) → (a − b, a)`: 60° at scale 1, integer everywhere.
  The √3 is in the drawing projection, never in the arithmetic. A square curve has no **Euclidean**
  30° integer similarity (`cos 30°` is irrational); the triangular maps do send its integer points
  to integers, but the **square drawing shears** — the shape is a property of the basis. The square
  keeps 45/90/Pythagorean; the 30° family is the triangular curves. Every step is a 2×2 integer
  matrix over a divisor: 90 `[[0,−1],[1,0]]/1`, 45 `[[1,−1],[1,1]]/1` or `/2`, 30
  `[[2,−1],[1,1]]/1` or `/3`, 60 `[[1,−1],[1,0]]/1`. The **+90 square then −60 triangular** is
  `[[1,0],[1,1]]`, a shear (right angle → 45°); the 30° is the map's angle, not a similarity. The
  p-triple 7/24 pair leaves rational points (`527/625, 336/625`); the 45/30 pairs are special. The
  lab refuses rational points. Full text: `state/ROTATION-INTEGER-int.md`.
- **A complex step imports √5.** `2 + i` has length √5, so a walk by it carries a
  square root in every position for ever. The exact alternative is a p-triple,
  whose hypotenuse is whole: `(3, 4, 5)` changes a position by ratios only. This
  is the reason the complex construction was dropped — not the letter `i`, the
  irrational length it brings.
- **`cos`/`sin` of an arbitrary angle is a red flag**: irrational, and off the
  grid for good. Use rational circle points (p-triples, `t = tan(θ/2)`), and call
  a real-trig figure _sampled_, never exact.
- **Enumerate the source, do not recall it.** When a page claims a catalogue,
  diff the page against the tables that own it (`generators.NAMED`,
  `heart_forms.FORMS`, `curve_lab.presets`) and render from them. We once
  shipped a limaçon labelled "bean" while the exact bean sat in the table.
  A curve drawn from memory is a bug, even when it looks right.
- **Reduce before you judge a grid.** A station written `375/625` needs only
  grid 5, because the reduced denominator is what counts. On radius 3125 the 44
  stations reduce to: 4 with denominator 1, and 8 each with 5, 25, 125, 625,
  3125 — only 8 of the 44 need the full grid. **But a p-triple turn chain never
  reduces**: `3+4i = (2+i)²` and `5 = (2+i)(2−i)`, so `((3+4i)/5)^k =
  ((2+i)/(2−i))^k` is in lowest terms for every k (checked to k = 6). A
  six-figure denominator there is real, and the cure is the circle, not
  cancellation.
- **Choose the circle before you turn.** A rotation by a p-triple angle divides
  by the hypotenuse, so a chained turn leaves the whole-number grid after one or
  two steps (`(48,55,73)` is whole at step 1, fractional at step 2; `(7,24,25)`
  is whole twice on radius 625, then fraction). To stay on whole numbers, pick a
  radius and **enumerate the integer points of that circle** — 625 has 36,
  1105 has 108, 5525 has 180. The count follows the prime factors that are 1
  mod 4, not the radius (325 has 60, more than 625's 36). Between two stations
  the chord dips inside by the sagitta (6.28 at r=625, 2.95 at r=1105) and comes
  back out at the next station.
- **Say where a thing fails.** Three figures on `hearts.html` are recorded as
  broken rather than tuned to look acceptable.

- **A reply that stops mid-sentence is not a setting.** Read `finish` in
  `/api/session/<id>/message`: `stop` with a small output count is a premature stop, not a cap and not a
  config change; then grep `~/.local/share/opencode/log/opencode.log` for that minute. Measured
  2026-11-30: `finish=stop`, 548 output tokens, `input 978`, no log line at all.

## Already settled — do not redo

- `from_pairs` agrees with `from_hermite`; the half-angle bug is fixed.
- Degree is `n = deg h + 2 max(deg u, deg v) + 1`; quartics and sextics need `h`.
- The square-discriminant route gives 0 of 17,168 hits on the rung ladder. Dead.
- PH does not buy integer milestones; `mⁿ` is the floor and PH costs 3 or 15.
- One clothoid cannot do G2 (Bertolazzi–Frego); two or three can.
- Clothoid chains cannot cross a cusp; the roulettes keep 9–63% error.
- The bean, pear, piriform, trifolium and cruciform are rational and exact; the
  heart and the squircle are not.
- The 3-4-5 ladder is fine to 3125: 350 rungs, median gap 0.14°.
- A log spiral's constant-width offset is **not** a log spiral; the angle drift
  grows with d/r. Its exact partner is scaled _and_ rotated, so the width grows
  with the radius — the only exact variable-width stem we have.
- A parabola's parallel is **not** a parabola; the involute of its evolute is
  exactly the parallel family, which proves rather than denies it.
- In the p-triple plane, fixed a and fixed b are hyperbolae whose integer points
  are factorisations; fixed m is a parabola, not a hyperbola.
- Several grids can share one design: they compose by lcm (1, 1/5, 1/25 → 25).
  Per-span grids cost 5^k: fine to six spans, unusable by twelve.
- A walk plus its own conjugate (the "negative set") sums to a **real line**:
  `z^k + conj(z^k) = 2·Re(z^k)`, so the pair is not a closed curve but a segment,
  and at lag 180° with two movers the sum is zero. The pair as two arms is a
  leaf, not a closed figure; 720° of travel is real, the closure is not.
- The Euclid family chain is integer at scale 1 and C1 everywhere; its curvature
  exponent drifts to -4/3, so it is a generalised Euler spiral in the limit.
- **A 30° turn is an integer map with an expansion/contraction, not a float rotation.** The pair
  30° expand then 30° contract is the 60° stable map at scale 1 (`(1,1)→(1,2)→(0,1)`); the pair
  is one copy's two-step transform, and the one-step net is the 60° stable. The contract alone is
  exact only on the ÷3 sublattice. No 30° Euclidean integer similarity exists on the square
  lattice; the triangular map keeps the integer points but shears the square drawing. The +90
  square then −60 triangular is the shear `[[1,0],[1,1]]`; the p-triple pair is rational; the
  45/30 pairs are the integer special cases. Every step is an integer matrix over a divisor.
- **The mixed display is 60/30/15, end to end.** `app/src/lib/mixed.ts` and `/rotator-mixed/`:
  60° is the triangular stable (6 equal, joins 120°); 30° is the expand/contract pair (12,
  joins 150°, sizes alternating ×√3/×1); 15° is the square 45° layer (8) and the triangular
  30° layer (12), joins 135°/150°, the 15° the difference. The copies are placed by the chain,
  each end on the next start; the individual-curves table lists 6/12/20 with letter, layer,
  name, face, angle, size and S/E. The sheared versions (90−30E−30C, 90−45−30; equal-size
  spirograph) are frozen at `/rotator-mixed-exp/` (`mixed-exp.ts`). No rotation table is saved:
  calculate at draw time, the formula is the record.
- A PH curve's offset is exact and rational: `O = C + d·(−y', x')/σ`, in
  `curve_lab/ph_offset.py`. On `integer-105` the first interior lattice hit is
  **grid 3360 at t = 1/2** (32× the pitch 105); the rails share that grid only
  at **d = 41/1120**. The curve is not symmetric, so its midpoint is a branch
  station, not a mirror line. Cubics are the export step, not the working form.

- **The lab's maths is not locked to degree 5.** `scripts/lib/degree-n.ts` holds the three
  degree-dependent pieces — the Pascal row, evaluation, both derivatives — for any degree, plus
  power↔Bernstein conversion and the centred expansion s = 2t − 1; at degree 5 it is proved equal to
  `quinticAt`/`quinticDerivative` (`tests/js/degree-n.test.ts`). The page and the record still assume 5.
- **A mirror halves the knobs, not the degree.** About the mirror point a mirrored degree-n curve is
  x = s·X(s²), y = Y(s²): n + 1 free numbers, and reaching degree 5 costs n − 5 conditions, so exactly
  **6 stay free at every odd n** (4 to cubics). Exactly two quintics iff the s⁷ coefficient of x and the
  s⁶ coefficient of y are zero. Script: `node scripts/mirror-two-quintics.ts`.

## What drives a curve's character — 2026-12-05

The operator: "what is it that gives it character?" and, of the sandbox's own
suggestions, "most it produced something that look like a line". The answers below
were measured, not reasoned from a textbook. The one home for the maths is
`app/src/lib/exp-family.ts`; the pages are `/exp/` (the clean one), `/exp-survey/`
(the measured survey) and `/exp-drive/` (the desk: flat spots, amplitude, `p`, with the
crossings and both turn counts live; a saved curve is its three drivers in
`exp/driven.json`, and `/exp/` rebuilds it from them).

- **The tangent carries the character; the speed does not.** For a PH curve the
  tangent is `θ = 2·arg(p + iq)`, so `q(t) = 0` is a horizontal tangent at that `t`
  (pointing +x) and `p(t) = 0` is a backwards one. The speed `p² + q²` sets only the
  pace: scale it and the drawn shape does not change.
- **Character is accumulated turning, not net turn.** A plane curve is fixed, up to
  position and rotation, by how its tangent turns. The measure is the total
  variation of `θ`, counting every reversal: `c-0022` nets 0.87 turns and
  accumulates 1.89, while the pasted base nets 3.38 and accumulates 3.38 — a sweep,
  not a snake. `angleFigure` computes both and every panel prints them.
- **Roots are the phase; the row's scale is the amplitude.** With `p = 1` and the
  monic `q` whose roots are 1/12, 1/3, 1/2, 2/3, 11/12, the curve is a **straight
  line** — speed ratio 1.0, no crossings. Scaling that same `q` to ×600 gives 5
  crossings, ×2,600 gives 3. `c-0057`'s `q` is that product scaled by **2,592**. A
  line made from well-placed flat spots is an amplitude that never left the level,
  not a mistake in the roots.
- **The mechanical look is a distribution, not a shape.** Measure the share of the total
  tangent turn that falls inside the tightest tenth of the curve's length. Chebyshev pairs:
  **42–52%** — they turn everywhere at the same rate, which is what reads as machine made.
  The good desk curves: **88–94%** — long straight stems, then a hard turn. Clustering the
  roots of `q` does not help: it makes the loops turn the same way (`+ +`) and drops to one
  crossing. A shear or taper leaves the distribution unchanged (52–58%). Composing one
  coordinate with `t + t³` raises it to 97% but collapses that pair's loops to one. A scan
  of the composed family (`exp/composed.ts`, 64 members) found the pair where both survive:
  **`x = T5(g), y = T7` with `g = (t + 2t³)/3`** keeps four loops at **0.26, 0.35, 0.35,
  0.26** — the most even four loops measured anywhere — with 82% concentration and fourteen
  crossings. So the bend can give concentration and balanced loops; it depends on the pair.
  `x = T4(t + t³), y = T7` and the two composed curves are on `/exp/`.
- **Other formulae reach the same ornament.** A survey of 60 curves in four families
  (`exp/formulae.ts`, `exp/FORMULAE.md`) measured the same way: speed-first, position-first,
  Chebyshev pairs and the 40 catalogue picks. All four produce crossings and loops, so the
  construction is not the ornament. The best-balanced three-loop curve found anywhere is the
  classical **Chebyshev `T4, T7`** — loops 0.46, 0.71, 0.46, spread 0.46, nine crossings at
  degree 7 — and `T6, T7` carries **fifteen** crossings at the same degree, with `T7, T8`
  nineteen at degree 8, far above anything the desk produces. The speed-first family's
  advantage is control: three numbers (flat spots, amplitude, `p`) rebuild the curve exactly.
  Two equal loops mean nothing on their own — a symmetric curve always has them — so balance
  is only worth comparing at three loops or more. `/exp/` shows the three Chebyshev curves
  under "From other formulae", from `exp/rows.json`.
- **The alternating coefficients are the fingerprint, and both rows need them.** With
  `q` from five positive roots in (0,1) the coefficients alternate (−22, +431, −2457,
  +5958, −6480, +2592) and the curve has 7 crossings. Mixed-sign roots break the pattern
  and halve it to 3; roots outside (0,1) give coefficients that do not alternate and 0
  crossings. Make `p` all positive instead and the same `q` yields **1** crossing. The
  operator's word for it is right: the terms counterbalance, which is why `q` is small
  between the flat spots and swings hard at the ends — the same fact as the 0.0085
  product behind the amplitude rule.
- **The amplitude is a ratio, not a number.** The tangent is `θ = 2·atan(q/p)`, and
  `q = amplitude · Π(t − r)`, so `amplitude = tan(θ/2) · max|p| ÷ max|Π(t − r)|`.
  For `c-0057`'s roots the product at the ends is only **0.00849**, which is why the
  amplitude is in the thousands: `tan(72.5°) × 7 ÷ 0.00849 = 2,616`. The desk's
  "balance" button applies this and reproduces `c-0057` from a 145° swing target.
- **Copies of a root make the loops larger and rounder; they do not buy crossings.**
  A loop is a run where the tangent turns about one turn; its radius is 1 / the mean
  curvature there. At a balanced amplitude, 1/12, ½, 11/12 gives **three loops —
  2.95, 0.05, 2.95** — while 1/12, ½×3, 11/12 gives **three loops — 1.82, 0.19,
  1.82**. Same crossings (3), same speed ratio; the cubic pulls the extremes together,
  shrinking the outer loops and growing the middle one, and the accumulated turn falls
  from 2.68 to 2.16. `loopRuns()` reports it and the desk prints it. The loop count is
  stable only with analytic derivatives and a run split that ignores noise; a finite
  difference version reported 2 instead of 3 on the same curve, so that fix matters.
- **Repeating a root buys degree, not crossings.** Three roots at ½ plus 1/9 and 8/9
  gives 3 crossings at degree 11; the same three roots simple give 3 crossings at
  degree 7. The sandbox's own preset calls ½×5 a "flat stroke".
- **Crossings sit near the middle of the picture but are made by parameters at the
  ends.** `c-0057`'s seven crossings all lie within about one unit of the centre,
  from pairs such as t = 0.03 with t = 0.97. Removing the top turn throws the arms
  out to x = 285 and −298 and all seven vanish, while the middle is numerically
  unchanged — the same point and the same tangent at t = 0.5.
- **Degree** is `2·max(deg p, deg q) + 1`; each new simple flat spot costs 2. The
  response to amplitude is not monotone (0, 0, 0, 5, 3, 3, 5 while scaling), so a
  design is measured, not predicted.
- **Chebyshev curves are the exact skeleton under the family.** `C_ab(t) = (T_a(t), T_b(t))`
  on `t ∈ [−1,1]`; both rows are whole numbers, the ends are square corners, and the leg
  tangent is the integer vector `(a², b²)`. The measured table, the exact loop at `(1/2, 0)`,
  the join matrices (90° free, 45° at ×√2) and the smoothness of a join (G2 against itself,
  never G3 at a leg) are in `state/CHEBYSHEV-int.md`; the page is `/chebyshev/`.
  **Answered 2026-12-07:** the catalogue is **not** modified Chebyshev — 0 of 419
  coordinates (degree ≥ 4) are affine or bent Chebyshev, against controls that pass; in the
  Chebyshev basis our positions are dense sums, not single terms. The catalogue is exact **PH**
  curves: all 220 speed pairs satisfy `x′² + y′² = (u² + v²)²`, and 90 of them are station-form
  (both speeds a scalar times rational linear factors). A Chebyshev curve is a position,
  `(T_a(t), T_b(t))`; its derivative is `(a·U_{a−1}, b·U_{b−1})`, and it is never PH because
  `a⁴ + b⁴` is never a square. The derivative comes from the curve; it never defines it. The
  integration rules are the powers of the complex speed; only the square keeps a polynomial speed.
  The analysis, its controls
  and its report: `state/CHEBYSHEV-ANALYSIS-int.md`; the rules and their figures: `/chebyshev/` §14.

## Curve vocabulary — the words that classify what we have (2026-12-08)

The operator: "it sounds like what we have done is make rational analytic and non analytic
polynomial curves; is there any other term we could add to define the variety of curves listed so
far?" These are the standard terms, in the order that separates our curves most:

- **algebraic** vs **transcendental**. Algebraic covers everything exact here (polynomial or
  rational coordinates, integer or rational coefficients). The clothoid, the log spiral, the zeta
  spiral and every sampled fit are transcendental.
- **rational of genus 0** (the old word is **unicursal**): parametrisable by rational functions. A
  polynomial parametrisation is the special case with a polynomial rather than a ratio; every row
  curve and every Chebyshev curve is rational.
- **regular** (the velocity is never zero) vs **singular** at a parameter value. A cusp is a point
  where the velocity vanishes; the curve is algebraic and its map is analytic, but it is not an
  immersed curve there. Our cusped curves (semicubical, the A_k cuspoids) are singular at the cusp.
- **proper** vs **improper** parametrisation: improper means the curve is traced more than once
  (even–even Chebyshev pairs do this; `ACHIEVEMENTS-int.md` records "proper is not loop-free").
- **PH** (Pythagorean-hodograph): the speed is a polynomial, so the arc length and the offset are
  exact. All 220 row curves are PH; no Chebyshev curve is.
- **real-rooted** (**hyperbolic** in the algebra literature), for the speed polynomials: the station
  form is a scalar times a product of real linear factors with rational roots.
- **simple** (no self-intersection) vs **self-intersecting**; **open** vs **closed**; **rotation
  index** (net turn) and **accumulated turn** (the unsigned total, the project's "hand-made"
  measure).
- **single span** vs **piecewise** (a chain of spans, as an export); smoothness at a join is **G1,
  G2, G3** as `state/CHEBYSHEV-int.md` measures.
- **representation**: power, **Bernstein** (a Bézier), **Chebyshev** — three bases, one curve.
- **tier**: **exact**, **fitted**, **sampled** — every figure and every record states its tier.

Adopt these on the records: a catalogue line can say, for example, "algebraic, rational genus 0,
regular, proper, PH, closed, rotation index 1, degree 7, exact".

## The vine desk — circles, Gaussian rationals, growth warp and Born weights (2026-12-16)

The operator's vine branch: "the task is to show both harmony and variety in a graphic design; the
first attempt can be like a vine with various branches and curls", black-and-white 2 pt lines for
now, rectangles tall/wide/square, entries bottom or side, then growth warp, fixed foliage,
harmony/variety diagrams, and an expression of quantum-style probabilities. The page is `/vine/`;
maths `app/src/lib/vine.ts`, `gaussian.ts`, `vine-warp.ts`, `vine-svg.ts`, `vine-clearance.ts`;
page sections `app/src/components/VineHarmony.astro` and `VineTeaching.astro`; desk wiring
`app/src/scripts/vine-desk.ts`; tests `tests/js/vine.test.ts`, browser check
`app/scripts/check-vine.mjs`; spec/problems `state/SPEC-vine-int.md` and
`state/PROBLEMS-vine-int.md`.

- **Circles only, exact rational stations.** One canonical circle point is evaluated on the first
  octant: `x(t) = (1 − t²)/(1 + t²)`, `y(t) = 2t/(1 + t²)` at `t = 1/3` → `(4/5, 3/5)`. Swaps and
  sign flips give the eight reflections; with the four axes that is twelve rational unit
  directions (denominator 5). Turns are rational rotations from p-triples: 36.87° (3-4-5),
  53.13° (4-3-5), 73.74° (7-24-25), 90°, and 106.26°; no decimal trig enters a station.
- **The recipe (harmony).** The stem is four arcs: 53.13° right r 400, 90° left r 260, 36.87° left
  r 220, 73.74° right r 340. Five branches leave stem stations S1–S4: each turns the stem tangent
  by one named rational angle, takes one arc, then a volute of quarter-turn arcs whose radius is
  multiplied by 4/5 every quarter turn. Every join shares its station and tangent exactly. All
  arcs, centres, radii and stations are exact fractions.
- **Formats, entrance and ink.** Tall 6×9 in, wide 9×6 in, square 7.5×7.5 in, written in points so
  the SVG line is literally 2 pt black on white; `left`/`right` entry rotates the whole model by an
  exact quarter turn. Leaves and berries are outline-only.
- **Gaussian rationals and the growth warp.** `gaussian.ts` holds exact `a + bi` pairs (`Qa`
  fractions) with multiply, divide, conjugate, norm² and powers. A growth preset applies the
  Möbius map `w = s·|p|²/(z − p) − w(foot)` with pole `p = 0 + Yi` straight above the topmost tip
  (`Y = 5000, 3000, 2000` for gentle/steady/strong growth) and rational scale `s = 5/4`. The foot
  maps exactly to `(0,0)`; growth direction is preserved; local stretch `s|p|²/|z − p|²` is
  smallest at the foot and grows toward the top. A source circle `(c, R)` maps exactly to centre
  `s|p|²·conj(c − p)/D`, radius `s|p|²·R/|D|`, `D = |c − p|² − R²`; `D < 0` reverses the arc
  flag. One complex quotient moves stations, arc circles and arc direction; the real-only version
  needs separate inversion-of-circle formulas and arc-side handling.
- **Fixed foliage.** Every leaf has the same size: half length 54, half width 18, outline radius
  90 (the 54-72-90 triple); every berry is a fixed radius-8 2 pt circle at a volute end. Counts
  follow the branch/volute count (currently 6 leaves, 6 berries). Under a warp the strokes and
  leaf base map, but each leaf is rebuilt at its fixed size along the conformal rotation of the
  local tangent, and berries keep radius 8; leaves and berries have independent toggles.
- **Harmony and variety algorithm.** Harmony = the fixed alphabet (seed, turns, 4/5 volute law,
  one leaf size, one berry size, 2 pt black line); variety = the five branch-node/turn/arc/volute
  choices, the growth warp and the frame/entry. `/vine/` carries the ordered algorithm diagram H1,
  the branch recipe table, and teaching diagrams T1–T4 (rational symmetry, 3-4-5 turn, shrinking
  volute, inversion).
- **Quantum-style weights (probabilities only).** For each branch, `q = cosθ + i sinθ` is the
  exact rational turn as a Gaussian rational; amplitude `ψ = 1 + q` (incoming stem direction plus
  outgoing branch direction); Born weight `|ψ|²`, normalised `P = |ψ|² / Σ|ψ|²`. The five exact
  shares are 18/175, 9/35, 32/175, 8/35, 8/35 (sum 1) and are displayed as a table and Fig. Q1.
  This is a deterministic priority for extra curves/leaves/berries, not a claim of physical
  quantum mechanics. `branchChoices()` in `vine.ts` computes them exactly.
- **Checks.** `tests/js/vine.test.ts` (12 tests): exact circle arcs, tangent joins, volute 4/5
  law, leaf mirrors, fixed leaf/berry sizes under warp, zero collisions at floor 8 with exclusion
  14, growth warp foot anchor/orientation/monotone stretch, Gaussian rational arithmetic, Möbius
  circle image, preset clearance, formats/entry/black-and-white/2 pt/arc-only paths.
  `node app/scripts/check-vine.mjs` exercises the browser desk, warp presets, leaves/berries
  toggles, persistence/load/reset; `node app/scripts/check-pages.mjs /vine/` checks the shell.
- **Next theory branch (operator, 2026-12-16):** bifurcation, chaos and catastrophe code for the
  vine desk, to be built on this exact-circle/Gaussian-rational base; keep exact rationals where
  possible and label sampled/approximate pieces honestly. Parked separately in `TODO.md` is the
  earlier `/exp/` rows-curve zoom framing handoff.
- **Seeded variety cycling — existing pieces to reuse (2026-12-16):** there is no shared
  seeded-variety module yet. Reuse `seededRandom(seed)` and the `searchRandom` generate-filter-
  rank pattern in `app/src/lib/coupler-curves.ts`; pick discrete rational values from tables,
  not continuous random floats. `branchChoices()` gives exact Born weights for branch turns
  (convert to cumulative integer thresholds for deterministic exact selection); direction and
  turn vocabulary lives in `vine.ts` (`rationalDirections`, `TURN`, `turnDir`, `arcTurn`,
  `curl`, `leaf`). Exact helpers: `gaussian.ts` and `vine-warp.ts`; `chain.ts`
  (`stepFor`, `buildChain`, `repeatChain`, `closureOf`), `rotator.ts` and `regularize.ts`.
  More rational choices: `scripts/direction_curves.py` (`(k²−1, 2k)` directions, careful with
  grid cost above denominator 5), `scripts/mobile_exact.py` (`TILTS`, sums of rational
  vanes), `scripts/lattice_circle_mobile.py` (integer circle mobile), `curve_lab/pyth_triples.py`
  and `state/PRIME-MOVER-int.md`. Filter with `vine-clearance.ts` `clearanceReport`; score with
  `scripts/character_search.py` and `app/src/lib/exp-family.ts`; plant design vocabulary in
  `curve_lab/grammar.py`, `primal.py`, `plant.py` (clothoid, not drop-in TS). Watch the
  triangular-basis 30° maps in `chain.ts`/`rotator-mixed`: they skew square-basis arcs. Store
  the seed in the desk JSON/localStorage; cycle with Previous/Next; keep branch/leaf/berry
  counts fixed and reject collisions.
  **Updated 2026-12-16:** the operator rejected random-number generators for variety. Current
  `/vine/` (commits `af80efa3`, `3d8aace2`) uses deterministic rotated Halton coordinates,
  exact rational tables and a clear MAP-Elites gallery; the cycle varies spine curvature/arc
  count, branch side/curl direction, leaf/berry locations and subbranches off interior branch
  stations (leaves/berries follow subbranches), with fixed leaf/berry sizes. `state/SPEC-vine-int.md`
  §4 holds the next-session proposal (standalone chaos/catastrophe/Möbius/collision modules,
  growth seasons, light-seeking field coverage, pre-Möbius checks, ordering by variable or
  chaos/catastrophe level, branch capacity near the foot); it is **not built** and waits for
  operator review. `v-focus.md` is the vine-only opening checklist; twin: `/spec/vine.html`.
  Faults fixed: `state/PROBLEMS-vine-int.md` (including #14 coarse clearance at leaves).

## Open

- **Integer Bézier:** exact cubic and G2/Piece work is done; the n=2 triangle
  chain, ribbon width and the full cubic catalogue are open. Levien is
  background.

- The heart half (Fig. 3/4 on `hearts.html`) drifts at 11.7% — the sample path
  has a 0.5-unit jump at the lobe tip, which is where the error comes from.
- Double tangency: the model is rotation _plus_ placement; no solution yet.
- The Gerono leaf: the double-tangent line is right, the arc choice is not.
- **Offsets are drawn nowhere.** Every curve here will need an offset set, and
  the page only asserts "rational, exact" in a table. The PH integer curve now
  has its exact rail (`integer-ph-rail.html`); the conics, LACs and sampled
  curves are still unbuilt. The tiers decide it: PH
  curves offset exactly, rational quartics need fitting, sampled curves can only
  be fitted from samples. Nothing has been pushed through `curve_lab/offsets.py`
  yet, so we do not know which of the twenty-one are safe to give a width.
- **Plant-form arc.** `goals.md`: stalk → two-sided offsets → flower / seagrass
  / cone terminal (R = 2 × offset) → integer-lattice growth marks → branches
  (lower bigger than upper) → ornament-forms. No bare tip.

## The formula, not the speed curve — the last word

The first rule of this file, said again at the end because it is the one that has been broken:

- **The curve is `x(t)`, `y(t)` and an origin.** A speed pair `(u, v)` is its derivative; drawing a
  chain, a rail or a measurement from `(u, v)` draws the wrong object whenever a formula exists.
- **The formulae are written down:** `workbench/picks-formulae.json` holds 40 curves as printed
  (`x(t)`, `y(t)`, origin, `t ∈ [0,1]`); `workbench/pick-formula-uids.json` links 47 records to
  theirs by exact name or by shape. Those chains are built from the printed formula.
- **The rows stay, warned.** 220 records carry `speedNote: "DO NOT USE FOR BEZIERS…"`.
  `scripts/warn_speed_rows.ts --check` fails when one loses it.
- **Every record has its printed formula**, in `data/curves.json` (`formula.plain`, built by
  `app/src/lib/formula.js` as the exact integral). There is no "no other way" case left: all 145
  chains are built from a formula (127), stored control points (11) or a stored drawing (7).
- **The checks that keep it:** `state/CHAIN-SOURCES-int.md` lists what every chain was built from
  (`node scripts/chain_sources.ts --write`), and `tests/js/catalogue-curves.test.ts` fails when the
  list is stale, when a linked record is built from its rows, or when a rows record loses the
  warning.

Same rule, one sentence: **the formula is the curve; the speed curve is not.**
