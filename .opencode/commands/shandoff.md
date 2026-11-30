---
agent: sidechat
description: Write the sidechat's handoff before a reset — what exists, what is next
---

Write (or overwrite) `state/SC-HANDOFF-int.md` — the sidechat's own handoff,
for the session that starts after a context reset or a model switch. Keep it
under 120 lines. The sections, in this order:

0. Before writing, run `node scripts/session_usage.mjs` and `node
   scripts/prefix_watch.mjs`. The first gives the context size and the cache
   share; the second lists any prefix file edited during the session. Put the
   two numbers in section 3 (they are environment facts, not narrative), and
   accept a prefix change with `--write` only after recording it.

1. **Where the work stands** — one numbered line per workstream, each naming
   the file or command that proves it. Only committed, pushed things count as
   standing; mark anything else "uncommitted".
2. **The operator's open asks, in order** — their words where possible, and
   for each, the file the next session should open first.
3. **Environment facts a fresh session must not rediscover** — the gotchas
   that cost time (tool flags, encoding traps, which agent owns which files).
4. **The one next action**, exactly.

Then write the same action as `next-shandoff-int.md` (its `Proves:` line, and
the docs to read first), so the next session has a one-screen pointer beside
the long handoff. Never write `next-fhandoff-int.md`, `state/HANDOFF-int.md`,
`state/PLAN-int.md` or `state/SPRINT-int.md` — those are DeepSeek1's.

Then commit and push the file (and any uncommitted work it describes) before
the reset — a handoff that exists only in the conversation is not a handoff.

The block is not finished until the guard says so. After the commit, run:

```sh
node scripts/sc_memory_check.mjs --dirty
```

It must print `ok`. It fails when the pointer is missing or older than the
handoff, when a file the pointer names changed after the handoff's `Verified:`
date, when a named commit does not exist, or when a file under the pointer's
paths is still uncommitted. If it prints `FAIL`, fix the named file and run it
again; do not reset with a red guard.
