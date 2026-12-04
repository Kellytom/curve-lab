---
description: Move this session to curve-lab and surface its focused work
---

Focus this session on curve-lab, without starting any work.

1. Move this session's working directory to
   `/Users/thomaskelly/developer/curve-lab`. Use the session-move tool; do
   not `cd` in a shell, because a shell `cd` does not move the session.
2. Read `state/REGRESSIONS-int.md` (the faults and their guards) and
   `state/DESIGN-int.md` (settled decisions and why), so this session starts by
   knowing what is already fixed. Do not run the unit tests in focus; the test
   run belongs to the work gate, not the opening. The wall clock is retired;
   `scripts/ctx.py` is the only measurement now.

3. Read `state/RESPONSIBILITIES-int.md`. Overlap is allowed: another agent working in
   the same file is not a reason to wait. The only things that need coordinating are
   listed there, and a shared file is not one of them.
4. Read `state/READING-int.md` and follow its **Tier 0**, in the order it gives:
   `senior-dev.md`, `LTMemory-int.md`, the **tail** of `state/HANDOFF-int.md`,
   `TODO.md`, `goals.md` and `state/ACHIEVEMENTS-int.md`. Tier 0 is not optional
   because the action looks small. Then read the **Tier 2 row** the action names —
   a desk's save points at `state/DESK-STANDARD-int.md`, the 1200 series at
   `state/LACE-int.md`. Add **Tier 1** (`SPEC.md`,
   `app/src/content/docs/docs/project.md`, `app/src/content/docs/docs/philosophy.md`)
   when the action adds a page or module or changes direction.
5. Read the clean spec and problems file for the page or module the action names:
   `state/SPEC-<name>-int.md` and `state/PROBLEMS-<name>-int.md`, when they exist.
   For the 1200 series also read `state/LACE-int.md`, which holds the tiles, the
   exact-turn rule and the decisions that may change.
6. Read `next-fhandoff-int.md` at that repo root. Its **first line** names any
   further docs; read them in order and stop when they say. Its **second line** is
   the one focused action: restate it in one or two lines of your own words.
7. If `next-fhandoff-int.md` is missing or empty, read `state/HANDOFF-int.md` and
   restate the Next move section instead.
8. Stop there. Do not begin the action. The reading belongs here: `/fhandon` does
   not repeat it. The project-scoped `/fhandon` command is now available in this
   session and runs the action; `/fhandoff` writes the block `/fhandon` reads next
   time.

Report only the current focus, the clock state and that `/fhandon` is available.
If the move fails, say so plainly and do not report a focus from a directory you
are not in.
