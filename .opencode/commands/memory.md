---
description: Recall what curve-lab remembers — read-only, cited, from files not conversation
---

Memory is the committed files, not the conversation. `$ARGUMENTS` is the
question. If `$ARGUMENTS` is empty, the command prints the map. It only reads.
Run it in this session, not in a subagent, and keep it to three tool calls.

Work in `/Users/thomaskelly/developer/curve-lab`.

## No question: the map, in one call

Run this block once and print its output as it arrives.

```sh
cd /Users/thomaskelly/developer/curve-lab
sed -n '/^## Tier 0/,/^## Tier 1/p' state/READING-int.md
echo '--- next-shandoff-int.md ---'; cat next-shandoff-int.md
echo '--- next-fhandoff-int.md ---'; cat next-fhandoff-int.md
node scripts/sc_memory_check.mjs | tail -1
git log -1 --format='%h %ad %s' --date=format:'%Y-%m-%d %H:%M'
stat -f '%Sm  %N' -t '%Y-%m-%d %H:%M' next-shandoff-int.md next-fhandoff-int.md state/READING-int.md
echo "dirty files: $(git status --porcelain | wc -l | tr -d ' ')"
```

Then write one sentence: the next action that the pointer names. Do not summarise
the project.

## A question: three calls

### 1. Route the question

The shape of the question decides which file to read first, so that the search
starts where the answer lives.

| The question asks | Read first |
| --- | --- |
| why we did something, or what we decided | `state/DESIGN-int.md` |
| what has been proved | `state/ACHIEVEMENTS-int.md` |
| what broke, and what now guards it | `state/REGRESSIONS-int.md` |
| where the work stands, and what is next | the two pointers, then the last 80 lines of `state/HANDOFF-int.md` |
| what the thing is, or what the project does | `app/src/content/docs/docs/project.md`, then the map in `LTMemory-int.md`, then `goals.md` |
| where something is, or how it works | the map in `LTMemory-int.md`, then the source |
| what the operator asked for | `state/ASKS-int.md` |
| when something happened | the commit log |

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

### 3. Search every memory place once

Rank the files by how many times they match.

```sh
cd /Users/thomaskelly/developer/curve-lab
grep -rn -i -E '<term1>|<term2>|<term3>' \
  state/*.md docs/*.md *.md app/src/content/docs/docs/*.md 2>/dev/null \
  | cut -d: -f1 | sort | uniq -c | sort -rn | head -8
```

If fewer than two files match, or none is on point, search again with the
expanded words and then read the commit log. That is the second call.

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

### 6. When nothing matches

Reply exactly `not in memory: <the terms you tried>`, then the three closest file
names. For a question about behaviour, also name the one source path worth
grepping. Never answer from general knowledge, and never fill a gap from a
compaction summary. If the answer needed inference rather than a line, name the
line that is missing, so that it can be written later.

## Rules

- The files win over every summary, including a compaction summary.
- The command only reads. It never edits, commits, builds or tests.
- If two files disagree, give both answers and name both places. Do not choose.
- A freshness line without a time is a guess. Fault, 2026-11-30: a line read
  `2026-11-30` when the cited files were `2026-11-18 07:36`.
- Keep the answer under 25 lines. Brevity is the point of this command.
