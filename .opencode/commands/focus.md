---
description: Move this session to curve-lab and surface its focused work
---

Focus this session on curve-lab, without starting any work.

1. Move this session's working directory to
   `/Users/thomaskelly/developer/curve-lab`. Use the session-move tool; do
   not `cd` in a shell, because a shell `cd` does not move the session.
2. Follow the **short opening** in `state/READING-int.md` and `state/TRACKS-int.md`:
   read `senior-dev.md`, the **tail** of `state/HANDOFF-int.md`, and
   `next-fhandoff-int.md`. Read `state/REGRESSIONS-int.md` rows for any control the
   action touches (search, do not read whole files); do not read all of
   `state/DESIGN-int.md`, `TODO.md`, `LTMemory-int.md` or `state/PLAN-int.md` at
   startup. Search the one section an action needs. Do not run the unit tests in
   focus; the test run belongs to the work gate, not the opening. The wall clock
   is retired; `scripts/ctx.py` is the only measurement now.

3. Read `state/RESPONSIBILITIES-int.md`. Overlap is allowed: another agent working in
   the same file is not a reason to wait. The only things that need coordinating are
   listed there, and a shared file is not one of them.
4. Choose the workflow track from the action's area in `state/repo-status.json`
   (`core` or `variety`; see `state/TRACKS-int.md`), then read only that short
   track opening: `state/READING-core-int.md` or `state/READING-variety-int.md`.
   Read its row for the action's area and the clean spec/problems file it names:
   `state/SPEC-<name>-int.md` and `state/PROBLEMS-<name>-int.md`, when they exist.
   Add **Tier 1** from `state/READING-int.md` (`SPEC.md`,
   `app/src/content/docs/docs/project.md`,
   `app/src/content/docs/docs/philosophy.md`) only when the action adds a page or
   module or changes direction. The full Tier 0 table in `state/READING-int.md` is
   for memory, plan, design and cross-track work, not a normal session.
5. Read `next-fhandoff-int.md` at that repo root. Its **first line** names any
   further docs; read them in order and stop when they say. Its **second line** is
   the one focused action: restate it in one or two lines of your own words.
6. If `next-fhandoff-int.md` is missing or empty, read `state/HANDOFF-int.md` and
   restate the Next move section instead.
7. Stop there. Do not begin the action. The reading belongs here: `/fhandon` does
   not repeat it. The project-scoped `/fhandon` command is now available in this
   session and runs the action; `/fhandoff` writes the block `/fhandon` reads next
   time.

Report only the current focus, the clock state and that `/fhandon` is available.
If the move fails, say so plainly and do not report a focus from a directory you
are not in.
