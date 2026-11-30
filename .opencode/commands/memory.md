---
description: Recall what curve-lab remembers — read-only, cited, from files not conversation
---

Memory is committed files, not the conversation. `$ARGUMENTS` is the question;
empty `$ARGUMENTS` asks for the map. This command only reads, and it runs **in
this session** — do not spawn a subagent. Keep it to three tool calls.

Repo: `/Users/thomaskelly/developer/curve-lab`. Work there.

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

Then one sentence: what the pointer says the next action is. Nothing else. Do
not summarise the project.

## A question — recall, three calls at most

1. One grep, ranked by file, using the project's own words (`rails`, `fold`,
   `pitch`, `grid`, `handoff`), not synonyms. Search every memory place, not a
   subset: `state/`, `docs/`, the repo root (`TODO.md`, `goals.md`,
   `senior-dev.md`, `AGENTS.md`, `SPEC.md`) and `app/src/content/docs/docs/`.

```sh
cd /Users/thomaskelly/developer/curve-lab
grep -rn -i -E '<term1>|<term2>|<term3>' \
  state/*.md docs/*.md *.md app/src/content/docs/docs/*.md 2>/dev/null \
  | cut -d: -f1 | sort | uniq -c | sort -rn | head -8
```

2. One grep with line numbers over the top three files that list returns,
   `| head -40`.
3. Read at most three slices, 80 lines each, around the best hits.

Never read `state/HANDOFF-int.md` (4,500 lines) whole — `tail -80` at most.
Never read `TODO.md` (1,084 lines) whole — grep it.

Answer in plain English, 20 lines at most: the answer in sentences first; every
claim followed by `path:line` or a commit hash; last line

    freshness: 2026-11-30 14:15 <the file or commit that clock came from>

Take that clock **from the machine**, never from memory:

```sh
stat -f '%Sm  %N' -t '%Y-%m-%d %H:%M' <each cited file>
git log -1 --format='%ad' --date=format:'%Y-%m-%d %H:%M' <commit>
```

Nothing matches: reply exactly `not in memory: <terms tried>`, then the three
closest file names. Never answer from general knowledge, and never fill a gap
from a compaction summary.

## Rules

- The files win over every summary, including a compaction summary.
- Never edit, commit, run a build or a test. Read only.
- If two files disagree on a fact, say both, with both places. Do not pick one.
- **A freshness line without a time is a guess.** On 2026-11-30 one was written
  as `2026-11-30` when the cited files were `2026-11-18 07:36` — twelve days
  stale, and invisible until the clock was asked for. The time is the whole
  point: a date alone cannot say whether a fact moved this morning or last week.
- Under 25 lines. Brevity is the point of this command.
