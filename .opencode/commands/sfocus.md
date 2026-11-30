---
agent: sidechat
description: Focus the sidechat on curve-lab, and surface its own work state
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

Focus this session (the sidechat) on curve-lab, without starting any work.
This is the sidechat's `/focus`: the main session's focus command reads the
main handoff; this one reads OUR files, so a reset lands in the right list.

1. Move this session's working directory to
   `/Users/thomaskelly/developer/curve-lab` with the session-move tool. Do not
   `cd` in a shell; a shell `cd` does not move the session.
2. Run the register — about five seconds, and it says what is fixed and
   guarded:

   ```sh
   node --test tests/test_regressions.ts
   node scripts/sc_memory_check.mjs
   ```

   Then, if the background service answers, read the bill:

   ```sh
   node scripts/session_usage.mjs
   ```

   It prints the cache-hit share, the context size of the last turn, and an
   estimate at list prices. A `WARN` line is a fact to say, not to fix here. If
   the share is under 90%, `node scripts/prefix_watch.mjs` names the file whose
   edit threw the cache away.

   The memory guard: it fails when the pointer is older
   than the handoff, when a file the pointer names changed after the handoff's
   `Verified:` date, or when a named commit does not exist. Restate any `FAIL`
   line before the next action — a stale pointer is the fault it exists to catch.

3. Read, in this order (the sidechat's tier 0):
   - `state/SC-HANDOFF-int.md` — where the work stands and the next action;
   - `state/SCToDo-int.md` — the queue, the long-term track, the parked items;
   - `state/SCmemory-int.md` — the environment facts that cost time;
   - `next-shandoff-int.md` — the one next action, and the docs to read first;
   - `state/SC-READING-int.md` only if a question turns out to be project-wide.

   Never step outside the `s` family on a focus: `next-fhandoff-int.md`,
   `state/HANDOFF-int.md`, `state/PLAN-int.md`, `state/SPRINT-int.md` and the
   `f*` commands are DeepSeek1's, not ours.

4. Restate the handoff's **one next action** in one or two lines of your own
   words. If the handoff is missing, read `state/SCToDo-int.md`'s immediate
   queue and restate its top row instead.

5. Stop there. Do not begin the action. Say what you read and what the next
   action is; the operator or the main session decides when to start. You are
   the junior developer/designer: restate the row, never re-plan it.

6. When the operator wants the action started, they call `/shandon` — the
   twin of this command at the other end: it reads the same two files and does
   the one row. This command never starts work.
