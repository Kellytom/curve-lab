---
description: Improve the memory from this session — write its facts into the base files, close gaps, commit
agent: build
---

`/reflect` improves the memory and nothing else. It does not fix code, start a
feature, or run the gate. One job: make the next session know more than this one
did, and leave that knowledge in the files `/memory` reads.

**The judgement is the work.** The lists below are prompts for you, not a script.
Only you can say which fact from this session matters, which file owns it, and
whether two statements are really the same fact. A search can find the words; it
cannot tell you that the session learned something. If you cannot say why a line
will help the next session, do not write it.

Work in `/Users/thomaskelly/developer/curve-lab`. `$ARGUMENTS`, when given, is the
topic to reflect on; otherwise reflect on the whole session.

For a survey of the whole repo's memory rather than one session, use
`/ltreflect`, which is the long-term counterpart of this command.

## 0. Fold the roll first

`/memory` refreshed `data/said*.json` but did not read it into the register. Do
that first, so this session answers the messages that actually arrived:

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/said_checklist.py --write
.venv/bin/python scripts/said_checklist.py --who deep2 --write
.venv/bin/python scripts/said_checklist.py
```

Every new operator message becomes a row. Tick the rows this session answered with
the commit or file that answered them; leave the rest `open` with a real next step.
A row that records what the operator asked and nothing about what answered it is
the fault the register exists to catch.

## 1. Harvest — only what can be cited

List every fact the session produced that a file should hold:

- a decision and its reason;
- a number with the script or command that produced it;
- a path that was tried and rejected, and why — the rejected paths are the
  expensive knowledge;
- a correction the operator made, in their own words;
- a fault and the check that now guards it;
- a question the session could not answer from memory.

Drop anything whose only source is tone, an assumption or a summary. If it cannot
be pointed at in a file, a command output or a commit, it is not a fact yet.

## 2. Place each fact in exactly one home

| the fact is about | its home |
| --- | --- |
| a decision, and why | `state/DESIGN-int.md` |
| the point, the map, an invariant | `LTMemory-int.md` |
| a result with a re-derivable number | `state/ACHIEVEMENTS-int.md`, written by `scripts/recheck.py` |
| a fault and its guard | `state/REGRESSIONS-int.md` |
| the public description | `app/src/content/docs/docs/project.md` |
| the next action | the pointer, `next-*-int.md` |
| something the operator asked for | `state/ASKS-int.md` |
| the shape of a question and its home | `.opencode/commands/memory.md` |

Two homes for one fact is the failure this command exists to prevent: keep the
fuller copy and make the other a pointer to it, or delete the weaker one and say
which you kept.

## 3. Write a line, not a story

One line per fact, dated, with the operator's words when they gave them. No
narrative and no "we then decided". A future reader scans, so the first six words
carry the fact. Never invent a date: take it from
`git log --date=format:'%Y-%m-%d %H:%M'` or `stat -f '%Sm'`.

## 4. Close and open gaps

Read `state/MEMORY-GAPS-int.md`. For every line under `## Open` that this session
filled, move it to `## Filled` with the date, the file that now holds it, and the
commit. For every fact that could not be placed because no file was right, add a
line under `## Open` in the same form `/memory` writes.

## 5. Refresh the caches that quote other files

- `.venv/bin/python scripts/reading_counts.py` when a file that
  `state/READING-int.md` names has changed size;
- `.venv/bin/python scripts/memory_practice_doc.py` when
  `docs/MEMORY-PRACTICE.md` changed.

## 6. Check, then commit

```sh
node scripts/sc_memory_check.mjs
.venv/bin/python scripts/memory_practice_doc.py --check
git status --porcelain
```

Commit the memory files only, as one commit: `memory: <what was learned>`. Do not
add code, generated pages, or another session's work.

## 7. Reply in one table

| file | lines added | what it now records |

Then report the gaps closed, the gaps opened, and the commit hash. Nothing else.

## Rules

- If a new fact contradicts a file, do not overwrite in silence. Record both,
  mark the disagreement in `DESIGN-int.md` as an open question, and say so.
- Memory is not a diary and not a summary of the chat. A line that only says what
  happened, and that a later session cannot use, does not belong.
- Never pour a whole session into one file. Spread the facts by home, or the map
  becomes a second handoff.
- Another session's uncommitted work is not a fact about memory. Leave it alone.
- If nothing new was learned, reply `no new facts` and change nothing. An empty
  reflection is a true answer.
