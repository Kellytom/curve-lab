---
description: Recall what curve-lab remembers — read-only, cited, from files not conversation
---

Memory is the committed files, not the conversation. `$ARGUMENTS` is the
question. If `$ARGUMENTS` is empty, the command shows the map. Run it in this
session, not in a subagent, and keep it to five tool calls.

Work in `/Users/thomaskelly/developer/curve-lab`.

## 0. Refresh the roll, then read it — one call, every time

The `/said` data is written from the chat database by a script, not by the app, so
it goes stale in silence. Refresh it before answering, or the reply is a week old
and the gap it reports is not the gap that exists:

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/said.py 250 --push >/dev/null 2>&1
.venv/bin/python scripts/said.py --who deep2 200 --push >/dev/null 2>&1
.venv/bin/python scripts/said_checklist.py --pending
.venv/bin/python scripts/said_checklist.py --who deep2 --pending
```

That writes only the gitignored rolls (`data/said*.json`); it never touches a
memory file. If either line reports messages not yet folded, say so in one sentence
— "12 operator messages since the last fold; `/reflect` is due" — and answer the
question anyway.

`/memory` refreshes, it does not fold. Folding means judging each message against
what answered it, and a recall command that edits the record it reports from is
the one thing this command must not be.

**You are the reader, not the printer.** These shell blocks find material; they do
not answer anything. Never paste a block's output as the reply. Read it, say what
it means in sentences, and when two files disagree or none is on point, say that
plainly. A command that only greps is a command that cannot be wrong, and that is
the failure mode.

## No question: the map, in one call

Run this block once, then read it and answer in at most six lines.

```sh
cd /Users/thomaskelly/developer/curve-lab
sed -n '/^## Tier 0/,/^## Tier 1/p' state/READING-int.md
echo '--- next-shandoff-int.md ---'; cat next-shandoff-int.md
echo '--- next-fhandoff-int.md ---'; cat next-fhandoff-int.md
node scripts/sc_memory_check.mjs | tail -1
git log -1 --format='%h %ad %s' --date=format:'%Y-%m-%d %H:%M'
stat -f '%Sm  %N' -t '%Y-%m-%d %H:%M' next-shandoff-int.md next-fhandoff-int.md state/READING-int.md
echo "dirty files: $(git status --porcelain | wc -l | tr -d ' ')"
echo '--- gaps ---'; sed -n '/^## Open/,/^## Filled/p' state/MEMORY-GAPS-int.md
```

Then write the map in at most six lines, in your own words: what the next action
is, which files the pointer needs and which are stale, what the open gaps mean,
and what is dirty in the tree. Do not summarise the project and do not repeat the
block.

## A question: look it up by its grammar

### 1. Read the grammar of the question

Every question starts with one of six words, and that word is the lookup key.
Each key names the file that holds the answer and the hole it leaves when that
file has nothing.

| grammar | it asks | home | a gap means |
| --- | --- | --- | --- |
| **who** | who decided, who owns, who asked | `state/ASKS-int.md`, then `state/DESIGN-int.md` | a decision with no name attached |
| **what** | what it is, what we decided, what is proved, what broke | `project.md`, `DESIGN`, `ACHIEVEMENTS`, `REGRESSIONS` | an object, decision or result nobody wrote down |
| **where** | where it lives, which file | the map in `LTMemory-int.md`, then the source | the map is incomplete |
| **when** | when it happened, what came first | the commit log | an event with no commit behind it |
| **why** | why it is like this, what was rejected | `state/DESIGN-int.md`, decision and reason | a change with no recorded reason |
| **how** | how it works, how it is done | the map, then the source, then `docs/` | behaviour with no written rule |

A question often carries two keys: "why is the margin where it is" is **why**
(DESIGN) and then **where** (the CSS). Read the first home, and go to the second
only when the first is thin.

### 2. Expand the words

The operator speaks plainly, and the files use their own names. Search for both.

| The operator says | The files say |
| --- | --- |
| margin | half-inch, viewport fraction, 3.125vw, padding |
| pitch | grid, 1/N |
| bend | arc over chord |
| rail, width | offset, character rail, d·κ, fold |
| fifth, seventh, eleventh | quintic, septic, degree 11 |
| fit | Bézier fit, tolerance, drift |
| exact | Fraction, integer, whole numbers |
| photo | manifest, naming plan, sidecar |
| classic, archetypal, base | archetype, classic designs, the finder families; "base or classic quintics", operator 2026-11-28 — the same set |
| interesting | loops, cusps, tight bends beside easy ones (`DESIGN-int.md` §2026-11-29 20:31) |
| original | the curve before the cut, offset or mirror — not an archetype; do not search it as one |

### 3. Search every memory place once

Rank the files by how many times they match.

```sh
cd /Users/thomaskelly/developer/curve-lab
grep -rn -i -E '<term1>|<term2>|<term3>' \
  state/*.md docs/*.md *.md app/src/content/docs/docs/*.md 2>/dev/null \
  | cut -d: -f1 | sort | uniq -c | sort -rn | head -8
```

If fewer than two files match, or none is on point, search again with the
expanded words and then read the commit log.

**A match is a doorway, not an answer.** Operator, 2026-11-30: "be careful not to
rely too much on search, but look at the meaning of the conversation or file".
Grep finds the file; the sentence decides. Read the line the word sits in, and
throw the hit away when the word is incidental:

- `reflect` matched "it reflects committed docs" — an agent describing its own
  work, not the thing asked about.
- `base` matched both "the base files" (memory) and "a base curve" (the starting
  shape). Two meanings, one word; a search that counts both answers neither.

When the word is ambiguous, say which meaning you used. When the only hits are
incidental, that is the gap: the memory does not carry the fact.

### 4. Read three slices at most

Each slice is at most 80 lines, taken around the best matches. Never read
`state/HANDOFF-int.md` whole: it is 4,500 lines long, so read its last 80 lines
only. Never read `TODO.md` whole either: grep it, because it is 1,084 lines long.

### 5. Answer in 20 lines

Write the answer in sentences first. Then support each claim with `path:line` or
a commit hash, and begin that claim with the layer it came from: `memory:` for a
recorded decision, and `code:` for a line of source. End with a freshness line:

    freshness: 2026-11-30 14:24 <the file or commit that the clock came from>

Take the clock from the machine, never from memory:

```sh
stat -f '%Sm  %N' -t '%Y-%m-%d %H:%M' <cited files>
git log -1 --format='%ad' --date=format:'%Y-%m-%d %H:%M' <commit>
```

### 6. Name the gap

Every answer ends with exactly one gap line, whether or not anything is missing:

    gaps: none
    gaps: memory is missing for "<the question>" — <grammar> — <what is missing> — home: <the file that should hold it>

Write the gap line when any part of the answer was absent, stale, or inferred
rather than read. Then append that same line, once, under `## Open` in
`state/MEMORY-GAPS-int.md`. That append is the command's only write; never rewrite
the file, and never write anywhere else. If the same gap is already listed, say
so and do not add it twice.

If nothing matched at all, reply exactly `not in memory: <the terms you tried>`,
then the three closest file names, then the gap line. Never answer from general
knowledge, and never fill a gap from a compaction summary.

## Rules

- The files win over every summary, including a compaction summary.
- The command reads. Its one write is a single appended line in
  `state/MEMORY-GAPS-int.md`; it never edits, commits, builds or tests.
- If two files disagree, give both answers and name both places. Do not choose.
- A freshness line without a time is a guess. Fault, 2026-11-30: a line read
  `2026-11-30` when the cited files were `2026-11-18 07:36`.
- Keep the answer under 25 lines. Brevity is the point of this command.
