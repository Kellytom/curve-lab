---
agent: build
description: Focused handoff — square the record fast, then write next-fhandoff-int.md with one action
---
> **THE FIRST RULE — half-inch margins on every HTML page, on every side, at every type size.**
> Operator, 2026-11-28, and twice on 2026-11-29: "use 1/2 inch margins ... i just dont see why you
> insist on wasting the margin space", and "the margins are changing every time i hit cmd + or -;
> keep them the same 1/2 inch all the time, but raise or lower the type size". Set once in
> `app/public/vendor/app-shell.css` as a **viewport fraction** — `padding: max(12px, 3.125vw)` — because
> a physical unit (`in`, `px`) scales with the browser's zoom and a viewport fraction does not: 3.125vw
> is 48 px (half an inch at 96 dpi) on a 1536 px window and stays the same screen size at every zoom.
> A page never declares its own margin, and `node app/scripts/check-pages.mjs` fails when `main`'s
> padding-left is not 3.125vw of the viewport.

Focused handoff for curve-lab. Work in
`/Users/thomaskelly/developer/curve-lab`. Do not start new feature work.

**Be fast.** Target a minute, not a session. One batched probe instead of six
calls, and no network round-trips for facts that only change when you deploy.
Anything you carry forward instead of re-checking must be labelled carried, with
the date it was last checked.

1. **Probe once.** Read `LTMemory-int.md`, then `state/HANDOFF-int.md`, then the
   previous `next-fhandoff-int.md`. Then run a single shell block with
   `--max-time 5` that prints: `git log -1 --format=%h`, `git status
   --porcelain`, and the HTTP status of local and remote. That is the whole
   default probe. Do not run `git diff` over the tree, and do not explore.

   Also answer one question in a line, because it decides what this handoff can
   claim: **did the previous action land?** Check its `Proves:` line — if it
   named a file, does that file exist and is it newer than the handoff? If not,
   the action did not land, and the next handoff says so rather than writing a
   new one.

2. **Re-verify only what moved.**
   - **Tests:** run `.venv/bin/python scripts/test.py --fast` (about 3 s); if a
     push is coming, `--full` in the background. Run `npm --prefix app test`
     (about 2 s) and `node app/scripts/check-db.mjs` if the database or a page
     changed. Otherwise carry the recorded count and label it carried.
   - **Register:** run `node --test tests/test_regressions.ts` (36 tests, ~5 s). If
     this session fixed a fault, the row and its test are already in the commit;
     if it deliberately changed a listed behaviour, the row is amended in the
     same commit with the reason. A red register is a defect to fix before the
     block is written, not a note to carry.
   - **Claims:** if this session proved something that was not proved before,
     run `.venv/bin/python scripts/recheck.py` and commit the regenerated
     `state/ACHIEVEMENTS-int.md`. A claim in `HANDOFF-int.md` that recheck cannot
     re-derive is a defect, not a result.
   - **Cloud:** skip `gcloud` entirely (revision, limits, budget) unless this
     session deployed or changed Cloud Run, Cloud Build, or billing. Carry the
     recorded values and label them carried.
   - **Parity:** never run `scripts/check-parity.py` here; it is its own check.
   - **Handover:** read `app/src/content/docs/docs/handover.md` only if a durable
     fact actually changed. There is no HTML twin to keep in step any more.
   - If something is genuinely ambiguous, write the uncertainty in one line
     rather than investigating it.

2d. **Refresh the reading list's numbers:** `.venv/bin/python scripts/reading_counts.py`.
   The counts in `state/READING-int.md` are a cache of `wc -l`; nothing refreshed them and they
   drifted by a thousand lines. If the action you just finished used a file that is not on the
   list, add its row in the same edit — that file's own rule says so, and this step is where it
   gets obeyed.

3. **Update `state/HANDOFF-int.md`** to the current truth: local, remote, tests,
   git state, risks, and the next move. Keep it to edits, not a rewrite. If the
   long arc moved, update `goals.md` (plant-forms → ornament-forms).

3a. **Record what failed.** One required line under the next move:

   ```text
   Tried and rejected: <path or idea> — <why>. (or: none)
   ```

   The rejected paths are the expensive knowledge; without them the next session
   pays for the same attempt twice. If nothing was rejected, write `none`.

3c. **Roll the plan.** `state/PLAN-int.md` is a queue, not a monument: mark the
   session's row **landed** (keep the line), move anything newly blocked into
   *Parked* with the one-line reason, and add any new direction to the top. The
   next unlanded row must match what step 4 puts in `next-fhandoff-int.md`; if
   they disagree, the plan is wrong and you fix the plan.

3b. **Tick `TODO.md`.** If the action completed a `- [ ]`, mark it `- [x]`. If it
   opened work that now needs a label, add the item. Then regenerate the twin:
   `.venv/bin/python scripts/todo.py` (and `scripts/hub.py` if the bar changed).
   An unticked box is a checklist that lies.

4. **Name the next action.** One action is one `Proves:` line: a result that can be
   checked. It is not one file. A result may need the several files it takes to make
   it true, and they belong in the same action.

   - If `$ARGUMENTS` names an area or an action, that is the action.
   - Otherwise take the next move from `state/HANDOFF-int.md`; if that points at a
     spec, the spec's own handoff block is the action.
   - If neither names one, the action is the smallest result that moves the next row
     of `state/PLAN-int.md`, and the block says which row was used.

   Do not start a second result in the same action, and do not split one result
   across two handoffs.

5. **Write `next-fhandoff-int.md` at the repo root.** One fenced block with
   exactly three lines:

   ```text
   Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
   You are <the single focused action>.
   Proves: <the artifact and the check that make it done>.
   ```

   The `Proves:` line is the finish line. It must name something checkable — a
   generated page, a test, a printed number, a clearance report. "It looks
   right" is not a finish line, and neither is a percentage without its
   reference.

   Below the fence, add one line: the source doc, the date, and the commit that
   wrote it. See step 6 for how that hash stays true.

6. **Commit, in two steps, so the hash in the block is real.**

   Allowed paths — the handoff files **and** the files this process runs on:

   - `state/HANDOFF-int.md`, `next-fhandoff-int.md`, `goals.md`, `TODO.md`,
     `LTMemory-int.md`, `state/ACHIEVEMENTS-int.md`, `state/READING-int.md`,
     `state/REGRESSIONS-int.md`, `state/DESIGN-int.md`, `state/PLAN-int.md`,
     `state/DATA-int.md`, `CHANGELOG.md`
   - `app/src/content/docs/docs/handover.md`
   - `workbench/todo.html` if `scripts/todo.py` rewrote it
   - `AGENTS.md`, `.opencode/commands/*.md`, `.gitignore` if they changed

   First commit everything except `next-fhandoff-int.md`. Take
   `git log -1 --format=%h` — that is the commit that wrote the handoff. Then
   write the `Source:` line with that hash and commit `next-fhandoff-int.md`
   alone. Two commits, and the provenance is true instead of off by one.

   Never add `out/play-template.svg`. Do not run the tests after committing.

6a. **Resolve untracked paths.** For everything `git status --porcelain` showed
   as `??`, do exactly one of: commit it, add it to `.gitignore`, or delete it.
   Do not leave it undecided — undecided files are how the next session's
   `git status` becomes unreadable. Root-level photographs are committed under
   `reference/` with attribution or not at all.

7. **Reply with at most five bullets:** current state, the focused action and its
   `Proves:` line, any blocker, the commit hash, and the next command
   (`/fhandon`).

## If the session is ending

Record where the work stands in the block: what landed, what is next, what was
tried and rejected. No context figure is quoted, because none is measured.
Do not silently narrow the work and call it complete — the next session starts
from this block and will trust it.
