---
description: Survey the whole project's memory — find what is thin, close three gaps, commit
agent: build
---

`/ltreflect` surveys the long-term memory: not what one session learned, but
where the memory of the whole repository is thin. It writes and commits memory
files only. It does not fix code, start a feature, or run the gate.

`/reflect` is the session-sized command. This is the project-sized one, and it is
deliberately bounded, because an unbounded survey becomes a second handoff that
nobody reads.

Work in `/Users/thomaskelly/developer/curve-lab`. `$ARGUMENTS`, when given, is an
area to weight the survey towards (`photos`, `plates`, `commands`); otherwise
survey the whole repo.

**The bound:** twelve tool calls, five files edited, one commit, at most three
gaps closed. If the survey wants more, it writes gap lines instead.

**Judge the numbers, do not report them.** The checks below count rows and list
paths; they cannot say whether a thin file matters or whether a "missing" path is
really gone. Every finding in the report must be read and judged — a path that
does not resolve may have moved, and a file named by neither the reading list nor
the map may be deliberate. If you only run the block, you are printing, not
surveying.

**One run per tree, not one per agent.** The survey reads the committed files,
which DeepSeek1 and DeepSeek2 share, so a second run finds the same orphans and
the same gaps, appends the same lines and races the first commit. Run it in the
session that holds the commit for this block; the other session reads the result
through `/memory`. `/reflect` is the per-agent command, because a conversation's
facts belong to only one session.

## When to run

Every two to three days as a floor, and sooner on either trigger:

- **`state/MEMORY-GAPS-int.md` holds three or more lines under `## Open`.** A gap
  is a question the operator already asked and the files could not answer, so
  three of them is the survey's cue rather than a calendar's.
- **A handoff moved five or more state files, or the direction changed** (a
  parked focus pushed or popped). That is when map rows and pointers fall out of
  date fastest.

Do not run it twice for one tree, and do not run it to answer a single question:
`/memory` does that. On 2026-11-30 the state directory had 53 of its 105 files
touched in seven days, so wait by the calendar alone and the map is a week behind.

## 1. Measure the drift before judging anything

Run the checkers that already know the answer. Each is fast. A FAIL is a finding,
not something to repair in this pass.

```sh
cd /Users/thomaskelly/developer/curve-lab
node scripts/sc_memory_check.mjs
.venv/bin/python scripts/memory_practice_doc.py --check
.venv/bin/python scripts/check_asks.py
.venv/bin/python scripts/reading_counts.py
git status --porcelain
```

`git status` matters. Another session may be mid-work; its files are not yours to
reflect on, edit or commit. Note them and leave them.

## 2. Inventory the places, and name the orphans

Count what `/memory` searches. Then list the state files that neither the reading
list nor the map names. An orphan is not automatically a fault — the map is
selective on purpose — but an orphan is a file a future session will not find.

```sh
cd /Users/thomaskelly/developer/curve-lab
echo "state $(ls state/*.md | wc -l) docs $(ls docs/*.md | wc -l) root $(ls *.md | wc -l) app $(ls app/src/content/docs/docs/*.md | wc -l)"
for f in state/*.md; do b=$(basename "$f"); grep -q -- "$b" state/READING-int.md LTMemory-int.md || echo "orphan $b"; done
```

Report the counts and the orphan count. Name at most ten orphans. Never add a map
row for every orphan: the map's job is to be selective, and the report says so.

## 3. Check the map's promises

A map is only useful if its rows are true. Check three kinds:

- every path the `LTMemory-int.md` map names exists;
- every file a `state/READING-int.md` Tier 0 row names exists;
- every commit a pointer (`next-fhandoff-int.md`, `next-shandoff-int.md`) names
  exists, checked with `git cat-file -e <sha>`.

A missing path is a gap, not a typo to delete quietly.

## 4. Probe the grammar

`/memory` looks a question up by its interrogative. Probe one question per key and
see whether the files answer it. A probe is one grep, not an essay.

| key | the probe | a failure means |
| --- | --- | --- |
| who | who decided the current focus | no name on the decision |
| what | what is proved about the plate ladder | `ACHIEVEMENTS` has no row |
| where | where the trim desk's maths lives | the map has no path |
| when | when the dependency overrides landed | no commit behind it |
| why | why the margin is a viewport fraction | no recorded reason |
| how | how a new page gets its shared JS | no written rule |

A failed probe becomes a line in `state/MEMORY-GAPS-int.md`, in the same form
`/memory` writes. Do not answer the probe from the conversation; the survey is
about the files.

## 5. Close at most three gaps

Choose the three gaps that cost the most to rediscover, and write each one properly
in its home, using the placement table in `/reflect`. Leave the rest under
`## Open` with a date and the file that should hold them.

A survey that closes everything produces a diff nobody reviews. A survey that
closes three leaves a list that is honest and a change that can be read.

## 6. Refresh, check, commit

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/reading_counts.py
.venv/bin/python scripts/memory_practice_doc.py
node scripts/sc_memory_check.mjs
.venv/bin/python scripts/memory_practice_doc.py --check
.venv/bin/python scripts/check_asks.py
git status --porcelain
```

Commit the memory files only, as `memory: project survey — <the three gaps closed>`.
Never stage another session's files, and never stage code or generated pages
other than the memory-practice twins that its own script rewrote.

## 7. Reply as a short report

| what | count |
| --- | --- |
| memory places searched | … |
| state files the map never names | … |
| map rows whose path is missing | … |
| grammar probes that failed | … |
| gaps closed this run | at most 3 |
| gaps left open | … |

Then three lines at most: the gaps closed, and the commit hash. Say plainly what
was left undone. A survey that reports a clean bill without the orphan count is
not a survey.

## Rules

- A survey is not a handoff. It produces gap lines and at most three small writes.
- One home per fact, as in `/reflect`. Two copies drift and both look current.
- If a new fact contradicts a file, record both, mark the disagreement in
  `state/DESIGN-int.md`, and say so.
- Never edit `state/HANDOFF-int.md` to make a survey tidy, and never read it whole.
- Another session's uncommitted work is not evidence about memory. Leave it.
- If the checkers are all green and no probe fails, reply `memory is sound` with
  the counts, and change nothing.
