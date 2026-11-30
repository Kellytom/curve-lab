---
description: Recall what curve-lab remembers — read-only, cited, from files not conversation
subagent: true
---

Memory is committed files, not the conversation. `$ARGUMENTS` is the question;
empty `$ARGUMENTS` asks for the map. This command only reads.

Repo: `/Users/thomaskelly/developer/curve-lab`. Work there.

## Empty — the map (about a tenth of what `/focus` loads)

1. Read `state/READING-int.md` (146 lines). It names every file a session loads,
   its line count and its tier. Do not read the files it names.
2. Print both pointers verbatim: `next-shandoff-int.md` and
   `next-fhandoff-int.md` (about 35 lines together).
3. Run `node scripts/sc_memory_check.mjs` and keep its last line.
4. Run `git log -1 --format='%h %ad %s' --date=short` and count
   `git status --porcelain` lines.
5. Reply with the Tier 0 table, the two pointers, the checker line, and one
   freshness line. Nothing else. Do not summarise the project.

## A question — recall

1. Make 2–5 search terms from the question, using the project's own words
   (`rails`, `fold`, `pitch`, `grid`, `handoff`), not synonyms.
2. Search, cheapest first, and stop as soon as the answer is settled:
   - `grep -rn -i '<term>' state/*.md docs/*.md LTMemory-int.md next-*.md`
   - `git log --oneline -20 --grep='<term>'`
   - `ls state/ docs/ | grep -i '<term>'`
3. Read at most **three** slices, **80 lines each**, around the best hits.
   Never read `state/HANDOFF-int.md` (4,500 lines) whole — its tail only.
   Never read `TODO.md` (1,084 lines) whole.
4. Answer in plain English, 20 lines at most:
   - the answer in sentences first;
   - every claim followed by `path:line` or a commit hash;
   - last line `freshness: <newest cited file date or commit>`.
5. If nothing matches, reply exactly `not in memory: <terms tried>`, then the
   three closest file names. Never answer from general knowledge, and never
   fill the gap from a compaction summary.

## Rules

- The files win over every summary, including a compaction summary.
- Never edit, commit, run a build or a test. Read only.
- If two files disagree on a fact, say both, with both places. Do not pick one.
- Under 25 lines. Brevity is the point of this command.
