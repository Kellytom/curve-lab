# The quintic lab's impact — what changes elsewhere, later

Written 2026-11-28. The lab (one curve, 1024 × 729 pad, integer grid, save/load) is
settled enough that the changes it forces on the rest of curve-lab can be listed. This
is a note for later: nothing here is started, and each line names the check that will
say it is done.

The two specs are `state/SPEC-quintic-lab-int.md` and `state/SPEC-quintic-save-int.md`.

## The numbers everything else inherits

- **Placement grid 746,496** across the pad; the pad is 1024 × 729, so one px is 729
  units. `1024 × 729 = 746,496` is not a coincidence, and every part of curve-lab that
  says "units" needs to say which of the two grids it means.
- **Store grid 74,649,600** = placement × 100, 72,900 units per px, because fullness is
  a chord blend with fifths and hundredths. Off-pixel placement needs ×500
  (373,248,000).
- **The save grid is the store grid**, not the placement grid. The pad's screen size
  never enters a record.

## The database

| change | why | check |
|---|---|---|
| A `Quintic` model: `uid`, `name`, `record` (JSON), `view` (JSON), `createdAt` | the lab's save needs a uid and a name; `SandboxCurve` is keyed by name and has no uid | `prisma db push`; one row round-trips through the endpoint |
| uid allocation, server-side, e.g. `q6-lab-0001` | the operator asked for the uid to come from the database; the sheet already owns `q6-<family>-NN` | two saves never collide; the form is in the row |
| `POST /api/quintic` and `GET /api/quintic/<uid>` | save and load; the file is the export, the row is the index | a save returns a uid; a load by uid returns the same record |
| Export to `data/quintic.json` via `scripts/export-data.mjs` | the visible-record rule: whoever writes the database refreshes the copy | `--check` refreshes first and verifies second |
| A snapshot before the migration | `npm run backup` is the house rule | the snapshot's `PRAGMA integrity_check` |
| Later, columns instead of the blobs (six points per span, frame, join residual) | so the numbers can be queried and audited; the blob cannot be indexed | a parity check between the row's columns and the JSON |

Not yet decided, and not mine: whether a lab curve may also appear in `Curve` (the
works table) once it is good enough, and which uid prefix the lab keeps.

## The Inkscape extension

| change | why | check |
|---|---|---|
| **DONE 2026-11-29** — read the wrapper: `load_sheet` accepts `curve-lab.quintic-lab/1` and uses its `record` | a saved lab file opens in the importer | `tests/test_quintic_sheet.py` (3 tests); the dialog path still to drive |
| Write `view` on export (width profile, fullness, join) | so a round trip keeps the drawing, not just the points | export → load in the lab → the readout numbers match |
| Quantise the exported points to the store grid and write `axes.units` honestly | Inkscape gives floats; the lab's record is integers | the strict checker on the export; the division is exact |
| Fullness cap: `.inx` `max="1"` stays unless the lab allows α > 1; if it does, both change in one commit | a curve saved at 1.4 must be reproducible | a 1.4 export reopens at 1.4 |
| The chain export stays as it is (cubics for Inkscape and Glyphs) but gains the same `derived: true` mark | the lab's save marks the chain derived; the two must say the same | the exported chain carries the mark |

## The shared contract and its checker

| change | why | check |
|---|---|---|
| Decide: wrapper forever, or a `view` object added to `curve-lab.quintic/1` | the wrapper keeps the contract pure but adds a second format; a schema addition is one format with a bump | DeepSeek1's decision; the strict checker follows it |
| `scripts/check_quintic_contract.py` learns the wrapper: check `record`, ignore `view` | the checker is the gate for every export | `--strict` passes on a lab file |
| `format/quintic.schema.json`'s `axes.units` examples name the store grid | units are the one thing two readers can disagree about silently | one example file with 74,649,600 |

## Blender and GeoGebra

Nothing, if the record stays a bare `curve-lab.quintic/1` inside the wrapper: the export
scripts keep writing order-6 NURBS and the Bernstein commands from the six points. The
check is the existing one — `scripts/check_blender_quintic.py`, and a paste into
GeoGebra.

## The rest of curve-lab

| place | change | check |
|---|---|---|
| `scripts/quintic-guides.ts` (the sheet generator) | keep placement 746,496 in its `axes.units`; say it is the placement grid, not the store | the sheet's `axes.units` string names one grid |
| `workbench/quintic-guides.json` | no new curves; the lab's curves stay out of the sheet until the senior says otherwise | the sheet's count is unchanged |
| The naming pages | the lab's name suggestion (S, C, loop, cusp) is a page rule, not a shared law; if it proves good, the naming desk can reuse it | the suggestion never overwrites a typed name |
| `app/scripts/check-pages.mjs` | `/quintic-lab/` is in the route list already | the page check |
| The register (`state/REGRESSIONS-int.md`) | one row when the save ships, named after the fault it prevents (a load that rounds differently) | `node --test tests/test_regressions.ts` |
| `docs/QUINTIC-EXPLAINED.md` | a short "save and load" section once the format is real | the twin regenerates by `scripts/quintic_explained.py` |
| `state/PORT-int.md` | nothing: the lab is TypeScript already | — |

## The order I would take it

1. The two specs agreed (grid, wrapper, uid prefix, name rule).
2. The save endpoint and the `Quintic` row; save and load in the page; the strict
   checker in the tests.
3. The extension reads the wrapper and quantises its export.
4. Columns instead of blobs, and the `data/` export.
5. The register row and the explainer section.

Each step is a commit with its check; no step needs the next one to be green.
