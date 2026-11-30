---
description: Move this session to curve-lab and surface its focused work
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
4. Read `next-fhandoff-int.md` at that repo root. Restate its second line — the
   one focused action — in one or two lines of your own words.
5. If `next-fhandoff-int.md` is missing or empty, read `state/HANDOFF-int.md` and
   restate the Next move section instead.
6. Stop there. Do not begin the action. The project-scoped `/fhandon` command
   is now available in this session and runs it; `/fhandoff` writes the block
   `/fhandon` reads next time.

Report only the current focus, the clock state and that `/fhandon` is available.
If the move fails, say so plainly and do not report a focus from a directory you
are not in.
