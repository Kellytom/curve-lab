# Memory that can fail — the sidechat's practice

The sidechat forgets at every reset. What survives is a file in `state/` and a commit in git;
what does not survive is the conversation. This page says which files are the memory, which
command proves the memory is current, and what went wrong the day the rule was first enforced.
It was written after the operator asked how other people do it and whether this can be
improved (2026-11-30).

## 1. What is memory, and what is not

- **Memory is a committed file.** `next-shandoff-int.md` is the one-screen pointer;
  `state/SC-HANDOFF-int.md` is the long handoff; `state/SCToDo-int.md` is the queue. Each fact
  in them names a file or a commit, so a reader can check it.
- **Memory is not the conversation.** `/new` empties it, and nothing carries over.
- **Memory is not compaction.** OpenCode summarises a long session near the model's context
  limit and keeps about 15,000 recent tokens; the rest becomes a summary and the original
  wording is gone. It is a way to keep working, not a way to remember.
- **Memory is not a promise in a prompt.** A rule that no command can fail is a wish.

## 2. The six rules, each with its check

`node scripts/sc_memory_check.mjs` reads the pointer and the handoff and fails on any of
these. `--dirty` adds the last one.

| Rule | Fails when |
|---|---|
| The pointer exists, is not empty, and carries a `Proves:` line | the pointer is missing, or a row cannot be closed |
| The pointer is at most 24 lines | it grows into a second handoff |
| The handoff is at most 120 lines | it outgrows its own spec |
| The pointer is not older than the handoff | the handoff moved and the pointer did not |
| Every file the pointer names was last changed no later than the handoff's `Verified:` date | the row describes work that has since landed |
| Every short commit hash in either file names a real commit | a hash was typed from memory or a rebase moved it |

`--dirty` adds rule 7: `git status` is clean on the s files and on the files the pointer names.
That is the rule `/shandoff` runs after its commit; a handoff that exists only in the working
tree is not a handoff.

The fixture tests in `tests/js/sc-memory.test.ts` make each rule fail on purpose, and one more
test runs the same checks on this repository, so the guard cannot quietly stop working.

## 3. How to run it

```sh
node scripts/sc_memory_check.mjs            # current? prints ok, or one FAIL line per fault
node scripts/sc_memory_check.mjs --dirty    # also refuse uncommitted work on the s paths
node --test tests/js/sc-memory.test.ts      # the fixtures and this repository
```

The three s commands call the checker themselves: `/sfocus` runs it after the register and
restates a FAIL line, `/shandon` runs it with the register before touching code, and
`/shandoff` runs `--dirty` after its commit.

### The read side: `/memory` (2026-11-30)

`/memory` answers a question from the same files, with `path:line` citations, or prints the
map when it is called with no question. It searches `state/`, `docs/`, the repo root and
`app/src/content/docs/docs/`, plus the git log; it does not read code, and says so rather
than guessing. It runs **in the session**, not in a subagent: the search is 0.23 s measured,
and a child session was all overhead. The map is one shell call and about 180 lines, against
the 1,571 that `/focus` reads.

Two rules make its answers checkable: every claim carries a line number, and the freshness
line carries a clock taken from `git log` or `stat`. A date without a time is a guess — on
the day it was added, one read `2026-11-30` for files that were `2026-11-18 07:36`.

The lookup is by the grammar of the question. **Who, what, where, when, why, how** each name
a home file and a hole: *why* belongs in `DESIGN-int.md`, so a gap there is a change with no
recorded reason; *where* belongs in the map, so a gap there means the map is incomplete. Every
answer ends with one line, `gaps: none` or `gaps: memory is missing for …`, and a real gap is
appended once under `## Open` in `state/MEMORY-GAPS-int.md`. That append is the command's only
write. The file is the list of things to write down next, so a gap cannot vanish with the
conversation that found it.

### The write side: `/reflect` (2026-11-30)

`/reflect` changes the memory and nothing else — no code, no feature, no gate. It harvests the
facts a session produced that can be cited, gives each one exactly one home by the table above,
closes any gap it filled, opens any gap it found, refreshes the line counts and this page, and
commits. It refuses to record a fact it cannot point at, and it says `no new facts` rather than
writing a diary. Its rule against two homes for one fact is the same rule §6 gives for state
files: several small truths that disagree is the failure mode, not the goal.

### The survey: `/ltreflect` (2026-11-30)

`/reflect` covers one session. `/ltreflect` surveys the whole repository: it counts the memory
places, names the state files that the map never mentions, tests the map's paths and the
pointers' commits, and probes one question per interrogative. It closes at most three gaps in a
run and leaves the rest in `state/MEMORY-GAPS-int.md`. A survey that fixes everything is a diff
nobody reads; the orphan count is the finding.

Both commands run from this project or from `~`, because each has a doorway in
`~/.config/opencode/commands/` that delegates to the project copy. Project commands load only
from the session's project directory, which is why `/reflect` was invisible until the doorway
was added.

## 4. The fault it caught, 2026-11-30

`next-shandoff-int.md` was committed on 2026-11-29 and still asked for `gesture(control)` to be
added to `app/src/lib/quintic-lab.ts`. That function had landed in `c36ba7aa` on 2026-11-30,
with six tests. Nothing failed, so the next session would have rebuilt a function that already
existed. On its first run the checker printed three faults: the pointer older than the
handoff, the two named files changed after the handoff date, and the handoff over its line
limit. The pointer was rewritten and the handoff trimmed in the same commit as the checker.

## 5. What other tools do

- **Claude Code:** `CLAUDE.md`, `/memory` to edit it, `#` to append a note, `/compact` to
  summarise. One file, no check.
- **Codex CLI:** `AGENTS.md`, `/compact`, `codex resume`. Same shape as OpenCode.
- **Gemini CLI:** `GEMINI.md` with `/memory show`, `/memory add`, `/memory refresh`.
- **OpenCode:** `AGENTS.md` plus `instructions`, and automatic compaction. It had no memory
  command until 2026-11-30, when `/memory` was added (§3): read-only, cited, and it may say
  "not in memory".

None of them checks that the memory is new, and none of them can fail on a stale pointer.
That is the gap this guard closes, and it is a small file of git commands.

## 6. What not to do

- Do not add a fourth state file. The failure mode of this pattern is several small truths
  that disagree.
- Do not let the handoff become prose. A sentence with no file or command behind it goes.
- Do not force a handoff rewrite when the other agent commits elsewhere. The guard compares
  the pointer only with files the pointer names, not with the whole tree.
- Do not treat a green checker as proof the work is done. It proves the memory is current.

## 7. The numbers, measured

<!-- memory:start -->

| file | lines | last commit |
|---|---|---|
| `next-shandoff-int.md` | 16 | 2026-11-30 |
| `state/SC-HANDOFF-int.md` | 120 | 2026-11-30 |
| `state/SCToDo-int.md` | 234 | 2026-11-30 |
| `state/SCmemory-int.md` | 267 | 2026-11-30 |
| `scripts/sc_memory_check.mjs` | 181 | 2026-11-30 |
| `tests/js/sc-memory.test.ts` | 133 | 2026-11-30 |

The checker has 10 places it can fail, and 7 tests make those places fail on purpose. The last commit touching code outside `state/` is 2026-11-30; the last commit touching the pointer or the handoff is 2026-11-30.
<!-- memory:end -->

Measured by `scripts/memory_practice_doc.py`, which writes the twin `docs/memory-practice.html`
and copies it to `app/public/memory-practice.html`. `--check` fails when either is stale.
