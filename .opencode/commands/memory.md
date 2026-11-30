---
description: Recall what curve-lab remembers — read-only, cited, from files not conversation
---

Memory is committed files, not the conversation. `$ARGUMENTS` is the question;
empty `$ARGUMENTS` asks for the map. Read only, run **in this session** (no
subagent), three tool calls at most.

Repo: `/Users/thomaskelly/developer/curve-lab`.

## Empty — the map, one call

Run this block once and print its output as it arrives:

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

Then one sentence: the next action the pointer names. Nothing else; do not
summarise the project.

## A question — three calls

**1. Route it.** The shape of the question picks the first file, so the search
starts where the answer lives:

| it asks | read first |
|---|---|
| why, or what did we decide | `state/DESIGN-int.md` |
| what is proved | `state/ACHIEVEMENTS-int.md` |
| what broke, what guards it | `state/REGRESSIONS-int.md` |
| what is the state, what next | the pointers, then `tail -80 state/HANDOFF-int.md` |
| where is it | the map table in `LTMemory-int.md`, then the source |
| when did we | `git log --grep` |

**2. Expand the words.** The operator speaks plainly; the files use the
project's names. Search both:

| operator says | the files say |
|---|---|
| margin | half-inch, viewport fraction, 3.125vw, padding |
| pitch | grid, 1/N |
| bend | arc over chord |
| rail, width | offset, character rail, d·κ, fold |
| fifth / seventh / eleventh | quintic, septic, degree 11 |
| fit | Bézier fit, tolerance, drift |
| exact | Fraction, integer, whole numbers |
| photo | manifest, naming plan, sidecar |

**3. One grep over every memory place**, ranked by file:

```sh
cd /Users/thomaskelly/developer/curve-lab
grep -rn -i -E '<term1>|<term2>|<term3>' \
  state/*.md docs/*.md *.md app/src/content/docs/docs/*.md 2>/dev/null \
  | cut -d: -f1 | sort | uniq -c | sort -rn | head -8
```

Fewer than two files, or nothing on point: grep once more with the expanded
words, then `git log --oneline -20 --grep='<term>'`. That is the second call.

**4. Read at most three slices, 80 lines each**, at the best hits. Never read
`state/HANDOFF-int.md` (4,500 lines) whole — `tail -80`; never `TODO.md` (1,084
lines) whole — grep it.

**5. Answer in 20 lines.** Sentences first. Every claim carries `path:line` or a
commit hash, prefixed by the layer it came from — `memory:` for a recorded
decision, `code:` for something read off the source — so a reader knows which it
is. Last line:

    freshness: 2026-11-30 14:15 <the file or commit that clock came from>

The clock comes from the machine, never from memory:

```sh
stat -f '%Sm  %N' -t '%Y-%m-%d %H:%M' <cited files>
git log -1 --format='%ad' --date=format:'%Y-%m-%d %H:%M' <commit>
```

**6. Nothing matches:** reply exactly `not in memory: <terms tried>`, then the
three closest file names and, for a behaviour question, the one source path worth
grepping. Never answer from general knowledge or a compaction summary. If the
answer needed inference rather than a line, name the line that is missing — that
is a gap to fill later, not to paper over.

## Rules

- The files win over every summary, including a compaction summary.
- Never edit, commit, build or test. Read only.
- Two files disagree on a fact → say both, with both places. Do not pick one.
- A freshness line without a time is a guess. Fault, 2026-11-30: one read
  `2026-11-30` when the cited files were `2026-11-18 07:36`.
- Under 25 lines. Brevity is the point of this command.
