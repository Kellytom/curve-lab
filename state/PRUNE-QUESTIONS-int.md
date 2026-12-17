# PRUNE-QUESTIONS-int — files and folders to label active, dormant or archive

**Started 2026-12-17.** Operator: "Then begin to organize and prune. make a list
of questions for files and folders for pruning. pruning means labeling dormant
or archive etc." Pruning here means **assigning a label and a reading rule**, not
deleting files. No path is deleted or moved until the operator answers its
question. The registry lives in `state/repo-status.json` (spec
`state/SPEC-REPO-STATUS-int.md`); once an answer is accepted it becomes an area
entry with the row's proof and check.

## Labels we can give

| label               | meaning                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **active**          | in the current app/engine or its kept tooling; its spec/check/test may be imported and loaded                            |
| **dormant**         | kept, buildable or readable, but outside the active front line; no new active imports without an operator decision       |
| **archive**         | history only: never loaded, imported or built by an active action; moved under `archive/` only when the operator says so |
| **rejected**        | tried or illustrative and deliberately absent from active routes, lists, imports and tests                               |
| **external**        | read-only third-party or reference input (`vendor/`, `reference/`, `node_modules/`)                                      |
| **local generated** | untracked build output, ignored by git and never read (`build/`, `dist/`, `site/`, `private/`, `.venv/`)                 |

## Already settled in this pass (no question needed)

- **One repo, two workflow tracks:** `state/TRACKS-int.md`,
  `state/READING-core-int.md`, `state/READING-variety-int.md`; checked by
  `scripts/check_repo_status.mjs` (every area has a track, each track list is at
  most 140 lines and names every area of its track).
- **Registry correction:** `variety-turtle` coupling now names the
  `variety-formula` companion law and the `catastrophe-cliff` fit (it still said
  `offset-band` from the earlier build).
- **Local generated paths already ignored:** `build/`, `dist/`, `site/`,
  `private/`, `.venv/`, `node_modules/` (tracked files: none; no action needed).
- **External inputs already declared:** `vendor/`, `reference/`, `node_modules/`,
  `app/node_modules/`.

## Questions to answer

Answer by id (for example `Q1: archive, Q2: dormant`). Proposed labels are the
default recommendation from the inventory; the question is the operator's call.

### Root folders not yet in the status registry

| id  | path                  | inventory (tracked / disk, last commit) | what it is                                                                                                                                                      | proposed label / question                                                                                                                                                                                       |
| --- | --------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | `ai-news/`            | 16 files, 372K, 2026-11-26              | orientation pack for another AI (`README.md`, `index.html`)                                                                                                     | archive or dormant? Not referenced by active app/checks                                                                                                                                                         |
| Q2  | `bus/`                | 4 files, 16K, 2026-11-18                | old HTTP + SQLite agent mailbox                                                                                                                                 | archive; the active mailbox notes are under `archive/notes/`                                                                                                                                                    |
| Q3  | `deep2/`              | 75 files, 2.8M, 2026-11-28              | DeepSeek2's image→equation sandbox, notes/refs/output                                                                                                           | archive (or dormant if the sidechat still uses it)?                                                                                                                                                             |
| Q4  | `docs/`               | 21 files, 1.3M, 2026-12-07              | project docs including `SIDE-CURVES.md`                                                                                                                         | active reference or archive? Which files are still referenced by active pages?                                                                                                                                  |
| Q5  | `engine/`             | 1 file, 4K, 2026-10-25                  | old engine Dockerfile                                                                                                                                           | archive or dormant? The active image uses root `Dockerfile` and `csrc/`                                                                                                                                         |
| Q6  | `exercises/`          | 2 files, 12K, 2026-11-01                | old one-script-per-prompt exercises                                                                                                                             | archive                                                                                                                                                                                                         |
| Q7  | `focus-math/`         | 12 files, 16M, 2026-11-01               | reading library of possible maths (repos/notes)                                                                                                                 | dormant or archive? It is a reading library, not a dependency                                                                                                                                                   |
| Q8  | `legacy/`             | 4 files, 24K, 2026-11-11                | retired agent rules and old timer                                                                                                                               | archive                                                                                                                                                                                                         |
| Q9  | `reduction/`          | 10 files, 324K, 2026-11-22              | degree-11 reduction pipeline spec/parity, kept separate from DeepSeek1                                                                                          | dormant (research branch) or archive?                                                                                                                                                                           |
| Q10 | `tph_tri_chain/`      | 17 files, 600K, 2026-11-11              | discrete Pythagorean triangle chain for Tschirnhausen points                                                                                                    | dormant or archive?                                                                                                                                                                                             |
| Q11 | `pythagorean-spiral/` | 96 files, 11M, 2026-11-01               | exact rational clothoid/Pythagorean chains, docs and app                                                                                                        | active shared spine library or dormant/archive? AGENTS calls it central, but the package does not import it                                                                                                     |
| Q12 | `inkscape/`           | 15 files, 324K, 2026-12-01              | Inkscape extension, quintic sheet math; imported by tests                                                                                                       | active: add to the shared/desks registry, or archive the old PH extension?                                                                                                                                      |
| Q13 | `format/`             | 1 file, 8K, 2026-11-27                  | `quintic.schema.json` used by JS tests and mirrors                                                                                                              | active shared format, not dormant?                                                                                                                                                                              |
| Q14 | `mem-refl-think/`     | 8 files, 100K, 2026-12-08               | command log for `/memory`, `/reflect`, `/ltreflect`, `/think`                                                                                                   | active process record (used by `check_command_log.py`); label active or keep outside areas?                                                                                                                     |
| Q15 | `founder/`            | 6 files, 308K, 2026-11-20               | founder screenshots/traces/photos, tracked on purpose                                                                                                           | active archive of the founder's desk, or dormant?                                                                                                                                                               |
| Q16 | `curves/`             | 77 files, 1.1M, 2026-11-18              | per-curve folders and figures referenced by the reading table                                                                                                   | active catalogue record, dormant or archive?                                                                                                                                                                    |
| Q17 | `exp/`                | 37 files, 712K, 2026-12-08              | data behind the active `/exp/`, `/exp-survey/`, `/exp-drive/` pages                                                                                             | active page data: add an `exp-survey` active area, or keep under catalogue?                                                                                                                                     |
| Q18 | `out/`                | 784 files, 6.9M, 2026-12-08             | tracked exported figures/generated outputs used by docs/pages                                                                                                   | active generated output or dormant/untracked?                                                                                                                                                                   |
| Q19 | `book/`               | 184 files, 238M, 2026-12-08             | temporary book plate export (PNG/SVG/gallery)                                                                                                                   | dormant per the status spec ("plate set dormant unless a spec names it active") or active? Recent commits touch it                                                                                              |
| Q20 | `workbench/`          | 464 files, 202M, 2026-12-16             | legacy generated pages (already `legacy-workbench` dormant) plus active shared inputs (`plate_math.js`, `curve-registry.json`, study JSON) and large HTML files | carve the active shared inputs out so the rest can be fully dormant? Also 11 tracked files are over 1MB (top two ~11MB each), against the generated-output guardrail — untrack generated HTML to archive/local? |

### Unclassified root files and local extras

| id  | path                                                                                                            | inventory                                           | question                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Q21 | `opencode/` (untracked, 2 notes, 2026-12-17)                                                                    | OpenCode V2 notes saved outside git                 | move to `archive/notes/opencode/`, add to `.gitignore`, or delete? It is not an app folder                                             |
| Q22 | `llms-full.txt` (373K), `llms.txt` (7K), `probe_formula.mjs` (tracked)                                          | root files with no active area                      | archive or delete the two `llms` dumps and probe?                                                                                      |
| Q23 | `IMG_2832.JPG`, `IMG_4668.JPG`, `ppoi-Def.md`, `ppoi.json`, two `*.whl`, `.DS_Store` (untracked local, ignored) | personal images/handoff notes/wheels                | keep locally ignored, or move the useful notes into `archive/notes/`?                                                                  |
| Q24 | `state/backups/` (1.1G), `state/monitor.log`                                                                    | local snapshots/logs                                | already local generated; confirm they stay ignored (no question if yes)                                                                |
| Q25 | `scripts/` (432 files, 12M), `state/` (159 markdown files)                                                      | many historical scripts and finished specs/problems | run a later orphan-reference pass to label dormant/archive scripts and completed notes; approve that approach or name folders to skip? |
| Q26 | `dev/` | 9 files, active | command homes for `/memory`, `/reflect`, `/ltreflect`, `/think`, `/dev` etc. | active process commands (used by slash commands and checks): label active or keep outside areas? |
| Q27 | `archive/` | 23 files, 928K, 2026-12-03 | `archive/notes/` mailbox and older notes referenced by the reading table | keep as the archive label's home (active memory/archive, not dormant)? |
| Q28 | `assets/`, `deploy/` | 1 file 140K; 2 files 8K, 2026-11-18 | one asset and deployment config | active infrastructure/reference or archive? name the files before moving |
| Q29 | repo config (`biome.json`, `package*.json`, `pyproject.toml`, `requirements*.txt`, `.github/`) | tracked repo config | package/test/CI configuration | keep active local tooling; no pruning needed unless superseded |

## What happens after the answers

1. Add or update the area in `state/repo-status.json` with the chosen `status`,
   `track`, `coupling` rule and existing paths/checks/tests.
2. Update `state/SPEC-REPO-STATUS-int.md` and the matching track reading file if
   the label changes what a session may load.
3. For an `archive` answer, move the path and update references in its own
   commit; for `dormant`, add it to the registry and remove it from active
   startup reads; never delete without the operator's explicit word.
4. Run `node scripts/check_repo_status.mjs` and `node --test
   tests/js/repo-status.test.ts` and commit the answer with its proof.
