# PROBLEMS-photos-int — what the photo work got wrong, and what keeps it right

The clean page is `state/SPEC-photos-int.md`. This file is the history: the operator's words, what
was actually wrong, the fix, and the guard. A fault goes here, never in the clean spec.

## 1 · "apply the naming plan" — and the plan was 29 % of the archive

- **Operator, 2026-11-29:** "apply the naming plan".
- **What was wrong:** `naming-plan.csv` was written 2026-11-27 with 39,378 rows; the batch then grew
  the archive to 137,526 kept files. Applying the file as written names 39,378 files and leaves
  ~98,000 machine names — a partial answer that reads as a complete one.
- **Fix:** applied literally (the operator's literal sentence), and said so on the page and in the
  handoff. A second plan over the whole archive was generated separately and renames nothing.
- **Guard:** the page prints both numbers; `photo-reduced/naming-plan-2.csv` exists as a proposal.

## 2 · a second pass doubled the album slug

- **Found 2026-11-29** while generating the second plan: `bw-copy-of-mass-0002` → `bw-bw-copy-of-mass-0002`.
- **Cause:** the rule took the *current* stem as the original name.
- **Fix:** one rule in `scripts/lib/photo-name.ts` that strips whole slug prefixes.
- **Guard:** `tests/js/photo-name.test.ts`; register row 80.

## 3 · the site was a grid of grey tiles

- **Found 2026-11-29** after the rename: 10,120 tiles for 137,375 pictures.
- **Cause:** `--thumbs-only` skipped page building and only the page builder called the writer, so the
  mode wrote nothing; a failed tile linked the full file; a shard run shrank `index.json`; the weight
  report summed full copies and printed 73.60 MB for an album of tiles.
- **Fix:** tiles have their own mode (`--thumbs-only`, `--shard i/n`), `sharp` in-process, a missing
  tile is a grey box, and the weight is the tiles the grid fetches.
- **Guard:** `tests/js/photo-site.test.ts`; register row 79.

## 4 · 67 portrait HEIC rows were on their side

- **Found 2026-11-29** by the verify pass: `3000×2250` recorded, `2250×3000` on disk.
- **Cause:** a swap when the size was written, not a rotation.
- **Fix:** `--fix-records` repairs a swap only, keeping `manifest.jsonl.pre-fix`.
- **Guard:** `tests/js/photo-verify.test.ts`; register row 81.

## 5 · the first margin answer was a page that set its own

- **Operator, 2026-11-28 and again 2026-11-29** ("use 1/2 inch margins … i just dont see why you
  insist on wasting the margin space").
- **What was wrong:** pages that carried their own padding read as a different shell, and the rule
  sat far down `AGENTS.md` where it was easy to miss.
- **Fix:** the rule is the **first line of `AGENTS.md`, `LTMemory-int.md`, `senior-dev.md` and
  `state/READING-int.md`**, and this page re-declares nothing — it inherits `main`'s 0.5 in.
- **Operator again, 2026-11-29:** "the margins are changing every time i hit cmd + or -; keep them
  the same 1/2 inch all the time, but raise or lower the type size."
- **Cause:** the margin was `0.5in`, a physical unit, so browser zoom scaled it with the type.
- **Fix:** `max(12px, 3.125vw)` — a viewport fraction is the same screen size at every zoom, while the
  type keeps growing; and every page that declared its own padding (`/lab`, `/finder`,
  `/illuminations`, `/ph-nth-sandbox`, `/problems`) now declares none.
- **Guard:** `check-pages.mjs` fails when `main`'s padding-left is not 3.125% of the viewport.
