> **THE FIRST RULE — half-inch margins on every HTML page, on every side, at every type size.**
> Operator, 2026-11-28, and twice on 2026-11-29: "use 1/2 inch margins ... i just dont see why you
> insist on wasting the margin space", and "the margins are changing every time i hit cmd + or -;
> keep them the same 1/2 inch all the time, but raise or lower the type size". Set once in
> `app/public/vendor/app-shell.css` as a **viewport fraction** — `padding: max(12px, 3.125vw)` — because
> a physical unit (`in`, `px`) scales with the browser's zoom and a viewport fraction does not: 3.125vw
> is 48 px (half an inch at 96 dpi) on a 1536 px window and stays the same screen size at every zoom.
> A page never declares its own margin, and `node app/scripts/check-pages.mjs` fails when `main`'s
> padding-left is not 3.125vw of the viewport.

# READING-int — what a session loads, and in what order

This file **names files, their cost, and why they are loaded**. It never
summarises what they say. If a fact here disagrees with the file it points at,
the file wins and this list is wrong.

Read it at the top of every focused session. Then follow the tier the action
needs — no higher.

**The opening message adds to this list; it never replaces it.** When the
operator names files to read, those join Tier 0 — they are not a shorter list.
A session that reads only the files named in the message has skipped Tier 0.

## Tier 0 — every fhandon, no exceptions (~3,670 lines, of which HANDOFF is read as a tail)

| # | file | lines | why |
|---|---|---|---|
| ★ | `redo.md` | 217 | the redo plan the operator named: the object, the fold theorem, the steps as linear conditions, the work order and its log |
| 0 | `state/SPRINT-int.md` | 175 | the sprint plan: found curves → integers → offsets → plates, one session per sprint |
| 1 | `state/ASKS-int.md` | 66 | the operator's asks in their own words, with status and proof; a repeated ask means the first answer failed |
| 2 | `senior-dev.md` | 63 | twelve working rules: verify where the operator looks, one number one definition, never write after a failed read, commit then stop |
| 3 | `LTMemory-int.md` | 599 | the map, the invariants, what is settled and what is open |
| 4 | `next-fhandoff-int.md` | 6 | the default next action, when the operator has not set one |
| 5 | `state/PLAN-int.md` | 491 | the next few sessions, one action each, with what is parked and why |
| 6 | `state/HANDOFF-int.md` | 5,133 | current truth — **read the tail (~80 lines), not the whole file** |
| 7 | `TODO.md` | 1570 | the real checklist: grades, workstreams, open decisions. `workbench/todo.html` is its generated twin; load one, never both |
| 8 | `goals.md` | 266 | the long arc and the offset tiers (also Tier 1) |
| 9 | `state/ACHIEVEMENTS-int.md` | 118 | what is proved, with the command that re-derives it; stops rework |
| 10 | `state/DESIGN-int.md` | 2084 | decisions already taken on controls, pages and naming, and why; stops the same argument twice |
| 11 | `state/REGRESSIONS-int.md` | 172 | fixed faults and the test that guards each; read before changing a control, run before a handoff |

If an action names a file, that file joins the load. Nothing else joins it.

**Local extras, when present:** `state/SAID-CHECKLIST-int.md` is the rolling checklist made
from `/said/` (`scripts/said_checklist.py`); it is gitignored with `data/said.json` because the
history is personal.

## Tier 1 — the scope anchor

Read these when the action changes direction, adds a page or module, claims a
new result, or touches a grade. They answer *what is this project*, as opposed
to *what is the next step*.

| file | lines | answers |
|---|---|---|
| `SPEC.md` | 149 | what the deliverable is |
| `app/src/content/docs/docs/project.md` | 183 | scope in and out; what is deliberately not built |
| `goals.md` | 266 | the arc: plant-forms → ornament-forms, and the offset tiers |
| `app/src/content/docs/docs/philosophy.md` | 231 | glyph, full line, sections, joints — the design rules |
| `state/PORT-int.md` | 137 | the language boundary: browser JS, Node for tests only, Python kept where it is debugged |
| `founder/LOG.md` | 188 | the founder's current focus, dated entries and priority tags; read the top section |

**Scope in one line**, so it is never absent even when the files are not open:
exact integer and rational curves on one grid; the goal is a grammar of
plant-forms that becomes the ornament grammar, not a gallery of drawings.

## Tier 2 — by action

| the action is about | load |
|---|---|
| Pythagorean field / integer cubic and G2 | `app/src/content/docs/docs/pythagorean-families.md`, `app/src/content/docs/docs/integer-cubic.md`, `curve_lab/pyth_triples.py`, `curve_lab/pyth_cubic.py`, `curve_lab/pyth_g2.py` |
| the exact spine / pythagorean-spiral | `app/src/content/docs/docs/spine.md`, `pythagorean-spiral/docs/AUDIT.md`, `pythagorean-spiral/pythagorean_spiral/{spiral,triples,closure,design}.py`, `curve_lab/spine.py` |
| sequence curves | `scripts/sequence_curves.py`, `tests/test_sequence_curves.py` |
| the showcase / a catalogue page | `scripts/showcase.py`, `scripts/showcase_notes.py`, `scripts/showcase_catalogue.py`, `scripts/curve_morphs.py`, `scripts/stem_variants.py`, `scripts/generators.py` (the `NAMED` table), `tests/test_exploration_pages.py`, `tests/test_curve_census.py` |
| the fleur grammar / W04 sets | `curve_lab/grammar.py`, `curve_lab/fleur_sets.py`, `scripts/fleur_grammar.py`, `scripts/fleur_sets.py`, `tests/test_fleur_grammar.py`, `tests/test_fleur_sets.py` |
| the integer cubic catalogue / offset | `scripts/integer_cubic_catalogue.py`, `scripts/integer_cubic_offset.py`, `tests/test_pyth_cubic_catalogue.py`, `tests/test_integer_cubic_offset.py` |
| an ornament proof | `scripts/plant_forms.py`, `scripts/euler_sections.py`, `scripts/{fleur,volute,cruciform}_proof.py`, `scripts/ending_fit.py`, `scripts/modulated_width_proof.py`, `tests/test_{fleur,volute,cruciform}_proof.py`, `tests/test_ending_fit.py`, `tests/test_modulated_width_proof.py` |
| offsets, rails, clearance | `app/src/content/docs/docs/clearance.md`, `curve_lab/offsets.py`, `curve_lab/ph_offset.py`, `curve_lab/parallel_bezier.py`, `curve_lab/piece.py`, `scripts/integer_ph_rail.py`, `scripts/rail_chart.py`, `workbench/integer-ph-rail.html`, `tests/test_integer_ph_rail.py` |
| endings, terminals, flowers | `app/src/content/docs/docs/junction.md`, `archive/notes/FLOWERS-int.md`, `curve_lab/terminals.py`, `curve_lab/plant.py` |
| primal ornaments | `app/src/content/docs/docs/primal.md`, `curve_lab/primal.py` |
| plant-form proof | `app/src/content/docs/docs/philosophy.md`, `curve_lab/plant.py`, `scripts/plant_forms.py` |
| the page map / breadth | `workbench/workbench.html` + `workbench/manifest.json` (365; generated — index only, do not read through) |
| a page's opening, above the fold | `state/FOLD-int.md`, `scripts/fold_report.mjs` |
| the Pell / √2 hyperbola (d as a dial) | `scripts/pell.py`, `tests/test_pell.py` |
| constant width / Reuleaux | `scripts/reuleaux.py`, `tests/test_reuleaux.py` |
| PH quintics | `scripts/ph_quintic.py`, `tests/test_ph_quintic.py` |
| the quintic guide set, chain and fullness | `scripts/quintic-guides.ts`, `scripts/quintic-chain.ts`, `scripts/quintic-closed.ts`, `scripts/quintic-fullness.ts`, `scripts/lib/quintic-geometry.ts`, `workbench/quintic.schema.json`, `tests/js/quintic-*.test.ts` |
| the picks and the quintic path | `state/SPEC-CATALOGUE-QUINTIC-int.md`, `state/QUINTIC-FROM-CATALOGUE-int.md`, `state/PICKS-int.md`, `state/SPEC-picks-int.md`, `state/PROBLEMS-picks-int.md`, `scripts/catalogue_quintic.py`, `workbench/quintic-from-catalogue.json`, `workbench/quintic-from-catalogue-report.json`, `scripts/picks_analysis.py`, `workbench/picks-analysis.json`, `app/src/pages/picks.astro`, `app/src/lib/picks-figures.ts`, `app/src/scripts/picks-figures.ts`, `app/scripts/check-picks.mjs`, `tests/js/picks-figures.test.ts`, `tests/test_regressions.ts` |
| the septic sandbox / degrees 6 and 7 | `scripts/ph_septic_sandbox.py`, `scripts/ph_septic_panels.js`, `scripts/septic_curves.py`, `scripts/septic_samples.py`, `scripts/ph_quintic_metrics.py`, `tests/test_ph_septic_sandbox.py`, `scripts/check-ph-page.mjs`, `workbench/septic-samples.json`, `workbench/septic-curves.json` |
| PH families (all rungs) | `workbench/ph-families.html`, `scripts/ph_families.py`, `app/src/content/docs/docs/ph-integer.md` |
| the eleventh-power sandbox / the degree ladder | `scripts/ph_nth_sandbox.py`, `scripts/ph_nth_panels.js`, `scripts/ph_math.js`, `scripts/ph_quintic_metrics.py`, `tests/test_ph_nth_sandbox.py`, `scripts/check-nth-page.mjs`, `workbench/ph-nth-sandbox.html` |
| a curve's folder and its figure | `curves/README.md`, `scripts/curve_files.py`, `scripts/curve_svg.py`, `scripts/curve_png.mjs`, `scripts/curve_png_all.mjs`, `workbench/figures/` |
| book plates (PNG export) | `book/README.md`, `book/kept.json` (the kept print manifest), `book/plates.json`, `workbench/real-curves.json`, `scripts/real_curves.mjs`, `scripts/plates_export.mjs`, `workbench/plate_math.js`, `tests/js/plates.test.js` |
| the tuning desk (`/tune/`, `/tune/<uid>`) | `state/SPEC-tune-lab-int.md`, `state/PROBLEMS-tune-lab-int.md`, `app/src/lib/desk-tune.js`, `app/src/scripts/tune-render.js`, `app/src/scripts/tune-uid.js`, `app/tests/desk-tune.test.mjs`, `scripts/check-tune-lab.mjs` |
| the cut desk (`/cut/`, `/cut/<uid>`) | `state/SPEC-cut-int.md`, `app/src/lib/cut-doubles.js`, `app/src/pages/api/cut-double.js`, `tests/js/cut-doubles.test.mjs` |
| a desk's save — naming, uid, collisions, rename, the formula slots | `state/DESK-STANDARD-int.md`, `app/src/lib/desk-tune.js`, `app/src/pages/api/tune.js`, `app/src/pages/api/rename-curve.js` |
| the gothic desk (`/gothic/`, `/gothic/<uid>`) | `state/SPEC-gothic-int.md`, `state/PROBLEMS-gothic-int.md`, `app/src/lib/gothic.js`, `app/src/scripts/gothic-tuner.js`, `app/src/pages/api/gothic-arch.js`, `tests/js/gothic.test.js` |
| the review desk (bulk approval) | `state/SPEC-review-int.md`, `state/PROBLEMS-review-int.md`, `app/src/pages/review.astro`, `app/src/scripts/review.js`, `app/src/pages/api/curve-stars.js`, `app/scripts/check-review.mjs` |
| the docs ornament theme (Marginalia) | `app/src/theme/marginalia/README.md`, `app/src/theme/marginalia/marginalia.css`, `app/src/theme/marginalia/Head.astro`, `app/src/theme/marginalia/ornaments.json`, `scripts/marginalia.mjs`, `app/src/pages/ornaments.astro`, `app/src/content/docs/docs/marginalia.md`, `tests/test_marginalia.py` |
| the side-curve partners sandbox | `docs/SIDE-CURVES.md`, `scripts/side_curves.mjs`, `workbench/side-curves.html`, `app/src/pages/api/d3js.js`, `app/src/lib/parallel-bezier.ts` |
| the illustration border and its pillars | `state/SPEC-side-pillars-int.md`, `state/PROBLEMS-side-pillars-int.md`, `workbench/side_pillars.js`, `scripts/side_pillars.py`, `tests/test_side_pillars.py`, `tests/js/side-pillars.test.js` |
| square and frame figures | `curve_lab/square_assembly.py`, `workbench/plate_math.js`, `workbench/square-frame.html`, `scripts/square_frame.py`, `scripts/square_try.py`, `tests/js/plates.test.js`, `tests/test_square_frame.py` |
| the 1200 series, the lace tiles and their open decisions | `state/LACE-int.md` |
| the integer 30°/60° turns: expansion/contraction, no floats, why distortion is avoided | `state/ROTATION-INTEGER-int.md` |
| the mixed rotation lab: 60/30/15, the 30 pair, the 15 two-layer, the triangular reading | `state/SPEC-rotator-mixed-int.md`, `state/PROBLEMS-rotator-mixed-int.md`, `app/src/lib/mixed.ts`, `app/src/scripts/rotator-mixed.ts`, `app/src/pages/rotator-mixed.astro`, `tests/js/mixed.test.ts`, `app/scripts/check-rotator-mixed.mjs` |
| the rotator lab: the lettered chain, the two lattices, the regular tiles | `state/SPEC-rotator-lab-int.md`, `state/PROBLEMS-rotator-lab-int.md`, `app/src/lib/chain.ts`, `app/src/lib/regularize.ts`, `app/src/lib/rotator.ts`, `app/src/lib/rotator-record.ts`, `app/src/scripts/rotator-lab.ts`, `app/src/pages/rotator-lab.astro`, `app/src/pages/api/rotator-lab.ts`, `tests/js/chain.test.ts`, `tests/js/regularize.test.ts`, `tests/js/rotator.test.ts`, `tests/js/rotator-record.test.ts`, `app/scripts/check-rotator-lab.mjs`, `app/scripts/regularize-tiles.mjs`, `app/scripts/make-triangle-tile.mjs`, `workbench/triangle-list.json` |
| the prime mover: circle-driven parametrics, p-triple points, the closure fact | `state/PRIME-MOVER-int.md` |
| future exploration (the pendulum mobile, Gaussian transforms, tails, the review) | `state/EXPLORATION-int.md` |
| the Riemann–Siegel spiral built from rational turns | `app/src/lib/zeta-spiral.ts`, `app/src/pages/zeta-spiral.astro`, `tests/js/zeta-spiral.test.ts` |
| the gallery's clean-up and order | `scripts/moved_notes.py`, `workbench/moved-curves.json`, `workbench/curve-figures.html` |
| finding curves / the census | `scripts/family_census.py`, `scripts/related_families.py`, `scripts/import_found.py`, `workbench/family-census.json`, `scripts/direction_curves.py` |
| part 2, the fitted gallery | `scripts/ph_nth_sandbox2.py`, `scripts/ph_fit_showcase.py`, `workbench/ph-fitted-curves.json`, `tests/test_ph_nth_sandbox2.py` |
| the complementary curve and its crossings | `scripts/ph_crossings.py`, `scripts/ph_nth_panels.js` (the grey curve), `workbench/ph-nth-sandbox.html` |
| Chebyshev curves — the exact legs, the joins, the measured counts, and the catalogue analysis "are our curves modified Chebyshev?" | `state/CHEBYSHEV-int.md`, `state/CHEBYSHEV-ANALYSIS-int.md`, `app/public/chebyshev-analysis.html`, `state/SPEC-chebyshev-int.md`, `state/PROBLEMS-chebyshev-int.md`, `app/src/lib/chebyshev-joins.ts`, `app/src/lib/chebyshev-catalogue.ts`, `app/src/lib/chebyshev-balance.ts`, `app/src/lib/bezier-form.ts`, `app/src/components/ChebStrip.astro`, `scripts/export_chebyshev_fig14.ts`, `scripts/export_cubic_chain.ts`, `app/src/lib/bezier-form.ts`, `out/chebyshev/`, `out/chebyshev/fig14.svg`, `out/chebyshev/fig14.json`, `tests/js/bezier-form.test.ts`, `app/src/pages/chebyshev.astro`, `app/src/pages/chebyshev-search.astro`, `scripts/chebyshev_analysis.ts`, `tests/js/chebyshev-joins.test.ts`, `tests/js/chebyshev-catalogue.test.ts`, `app/src/lib/exp-family.ts` (`chebyshevRows`, `composedCurve`), `exp/composed.ts` |
| the cubic chains exported for Inkscape, and their ledger page | `state/SPEC-cubic-chains-int.md`, `state/PROBLEMS-cubic-chains-int.md`, `scripts/export_cubic_chain.ts`, `app/src/lib/catalogue-family.ts`, `app/src/lib/double-curve.ts`, `app/src/lib/exact-rational.ts`, `app/src/lib/cubic-exports.ts`, `app/src/lib/cubic-ledger.ts`, `app/src/lib/simplify-formula.ts`, `app/src/pages/cubic-chains/index.astro`, `app/src/pages/cubic-chains-simple/index.astro`, `app/src/scripts/cubic-simple.ts`, `app/src/scripts/chain-accept.ts`, `state/DEGREE-RULE-int.md`, `scripts/degree_rule.ts`, `app/src/pages/api/cubic-chain/[id].svg.ts`, `tests/js/cubic-exports.test.ts`, `tests/js/catalogue-curves.test.ts`, `tests/js/simplify-formula.test.ts` |
| finding curves by count | `scripts/ph_find.py`, `scripts/ph_quintic_metrics.py` (`inflections`), `scripts/ph_crossings.py` |
| arches from genus 1+ curves | `scripts/arches.py`, `tests/test_arches.py` |
| Maclaurin trisectrix | `scripts/maclaurin.py`, `tests/test_maclaurin.py` |
| arches and pillars | `scripts/arches_pillars.py`, `tests/test_arches_pillars.py` |
| biarcs | `scripts/biarcs.py`, `tests/test_biarcs.py` |
| qAC and discrete LAC | `scripts/qac_dlac.py`, `tests/test_qac_dlac.py` |
| the six missing families | `scripts/missing_families.py`, `tests/test_missing_families.py` |
| the discrete clothoid | `scripts/discrete_clothoid.py`, `tests/test_discrete_clothoid.py` |
| Gen-Arch / LA radials | `scripts/gen_arch.py`, `tests/test_gen_arch.py` |
| the parabola evolute / involute | `scripts/pyth_plane.py`, `tests/test_exploration_pages.py` |
| source intake | `goals.md` §Source intake, `reference/manifest.json`, `app/src/content/docs/docs/corpus.md` |
| a W-label | `state/BACKLOG-int.md` — that label only |
| what is parked | `state/BACKBURNER-int.md` |
| unresolved curves (need a link) | `state/UNRESOLVED-int.md` |
| talking to the side chat | `archive/notes/deep-to-side.md`, `archive/notes/side-to-deep.md` — one direction each, newest entry at the top |
| the datasets and their formats | `state/DATA-int.md`, `curve_lab/datafile.py`, `scripts/data_format.py`, `scripts/data_audit.py`, `tests/test_data_audit.py` |
| the photo archive (reduction, naming, site) | `state/SPEC-photo-reduction-int.md`, `scripts/photo-naming.ts`, `scripts/photo-rename.ts`, `scripts/lib/photo-rename.ts`, `scripts/photo-site.ts`, `scripts/verify-photos.ts` |
| verification | `scripts/recheck.py`, `scripts/test.py` |
| architecture / print review | `app/src/content/docs/docs/architecture.md`, `app/src/content/docs/docs/review.md` — after the current work, not before |

## Never on a load

`app/src/content/docs/docs/handover.md` (durable architecture/deploy/security only, deliberately
long), `vendor/`, `out/caps/*.svg`, `site/`, `node_modules/`, `docs/HANDOVER.html`,
`state/monitor.log`, and the `ornaments` repository except for extraction or
comparison.

Images are readable. The 2026-11-04 rule "the engine has no image input" was wrong:
the failures were very large files, not images. Limits since 2026-11-17 are 450 KB and
3000 px on the long side; check with `sips -g pixelWidth -g pixelHeight` and downscale
with `sips -Z 2400` only when a limit is broken. A visual judgement is still the
operator's; a rendered check is still best verified by printed numbers.

## Cost rule

Tier 0 is ~750 lines and no source code. Tier 1 adds ~650 when direction is in
question. Tier 2 is capped by the action: one row of the table, not the table.

If a session finds itself loading a file outside this list, either the action
needs it — say so in `state/HANDOFF-int.md` and add the row here — or it does
not, and the load is a mistake being paid for in context.
