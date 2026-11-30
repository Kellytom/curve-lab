---
description: Think with the memory — take the project's open problems and propose solutions
agent: build
---

`/think` uses the memory to reason about the whole project and propose solutions.
It does not record, survey or change anything. `/reflect` writes, `/ltreflect`
audits, and `/think` argues.

**The argument is the work.** The greps below are a librarian: they hand you the
lines. They cannot tell you what the lines mean, which problem is worth solving,
or why one option beats another. Every sentence of the answer must be yours. If a
section of this file is only executed, the run has failed even when the output is
tidy.

Read only. It never edits, commits, builds or tests. Its output is the value, and
the operator copies it into Sublime.

Work in `/Users/thomaskelly/developer/curve-lab`. `$ARGUMENTS` weights the thinking
towards one area (`rails`, `plates`, `app`, `photos`); empty means the whole
project.

**The bound:** ten tool calls, at most three problems, one page of output. A
thinking session that reads everything says nothing.

## 1. Begin with the point, not the backlog

A solution is only good if it serves the aim. Read these two first, and keep the
sentence in view while judging every proposal:

- `app/src/content/docs/docs/project.md` lines 9-15 — find the classic and
  archetypal curves by searching higher-order rational parametric polynomials;
  exactness is the means, not the end.
- `LTMemory-int.md` §The point — the same sentence in the operator's own words.

Two more facts, both in `state/DESIGN-int.md`, decide what to look for:

- **What "interesting" means** (§2026-11-29 20:31): the most complicated quintic
  curves possible — most loops, most cusps, tight bends beside easy ones. Not
  "new", not "symmetric". The finder counts neither loops nor cusps.
- **The words for one target** (§The four words): *classic*, *archetypal* and
  *base* are the same set and are interchangeable in the operator's sentences;
  *original* is not — it means the curve before a cut, offset or mirror.

If a candidate solution does not move a found curve towards being identified,
named, drawn, or built into an ornament, it is administration. Say so and drop it.

## 2. Collect the open problems, from the files

Ask the memory what is actually unresolved. Read the sources, do not recall them:

```sh
cd /Users/thomaskelly/developer/curve-lab
grep -n "| open |" state/ASKS-int.md | head -10
sed -n '/^## Open/,/^## Filled/p' state/MEMORY-GAPS-int.md
grep -c "^- \[ \]" TODO.md
grep -nE "^\*\*Open|^## Open|Open —|open question" state/DESIGN-int.md | head -10
sed -n '1,12p' state/PLAN-int.md
cat next-fhandoff-int.md
```

`TODO.md` is 1,084 lines: grep it, never read it whole. `state/HANDOFF-int.md` is
not opened at all in this command; the pointer carries what is current.

**Grep finds the line; the sentence decides whether it is evidence.** Operator,
2026-11-30: "be careful not to rely too much on search, but look at the meaning of
the conversation or file". A hit whose word is incidental is not evidence, and a
word with two meanings (`base files` against `base curve`) proves nothing until
you say which one you mean. Read the paragraph around every line you intend to
quote.

A problem is worth thinking about when it is **open**, **on the point**, and
**cheap to disprove**. Rank by those three and take at most three.

## 3. Check each problem against the settled rules

The project has invariants that a good solution must respect or argue with. These
are the ones that decide most arguments:

| rule | where it is settled |
| --- | --- |
| exact numbers: `Fraction`, integer coefficients, no complex steps | `state/EXACT-NUMBERS-int.md`; `scripts/check_no_imaginaries.py` |
| cubic first; a quintic span only when no cubic chain meets the G3 gate | `AGENTS.md` §Degree |
| one exact core — `measure.py` for grid and bend, `crossings.py` for pairs | `AGENTS.md` §Files that matter |
| a page carries no rules; maths in `lib/`, wiring in `scripts/` | `AGENTS.md` §Language |
| two specs per page: clean and problems | `state/SPEC-*-int.md`, `state/PROBLEMS-*-int.md` |
| generated pages come from source tables, never from memory | `AGENTS.md` §Guardrails |
| no `cos`/`sin` of a general angle; use p-triples or rational `t` | `state/DESIGN-int.md` §Trigonometry |

A proposal that breaks one of these is not forbidden, but it must say which rule
it breaks and why the rule should change. That is a different, larger proposal.

## 4. Propose, and be concrete

For each of the at most three problems, write this and nothing more:

```text
### <problem, in six words> — <where it is recorded>

Evidence: <path:line or commit> — what is actually unresolved.
Options:   A <one line> — cost <…>, risk <…>
           B <one line> — cost <…>, risk <…>
           C <one line> — cost <…>, risk <…>
Recommend: <A/B/C>, because <the reason that decides it>.
First step: <one command, one file or one number that can be checked>.
Proves it: <the check that fails if the proposal is wrong>.
```

Three options, not ten. Each option names what it costs and what it risks: a
proposal with no stated cost is a wish.

**Prefer the solution that reuses what exists** — an exact core, a generator, a
proven check — over one that adds a layer. The repository's own pattern is that
the second copy of a rule is the bug.

**Rejected paths are evidence.** Before proposing something, search for it:

```sh
grep -n "Rejected" state/DESIGN-int.md | head -20
```

If the memory records that the path was rejected, either do not propose it or say
plainly why the recorded reason no longer holds. Do not rediscover a rejection.

## 5. Say what would change your mind

End each proposal with one line naming the fact that would overturn it. A
recommendation with no falsifier is an opinion, and the operator can get those
anywhere.

## 6. Report

At most three problems, one page, in plain English. Then:

- **Not proposed:** the paths memory records as rejected, in one line each, so the
  operator can see they were considered.
- **If the memory cannot support a proposal** — no recorded reason, no measured
  number — say so and name the missing file. Do not invent it, and do not fill the
  hole from this conversation: that is the failure `/memory` exists to prevent.
- **To keep an idea**, the operator runs `/reflect`; the home is
  `state/EXPLORATION-int.md` (the idea, what exists, what is new, the first
  measurable step) or `state/DESIGN-int.md` for a decision. `/think` writes
  nothing, so an idea that is not reflected is not remembered.

Close with `freshness: YYYY-MM-DD HH:MM <the newest file cited>`, with the clock
taken from `stat -f '%Sm'` or `git log --date=format:'%Y-%m-%d %H:%M'`.

## Rules

- The files win over every summary, including a compaction summary.
- No proposal without an evidence line. "It would be nice" is not evidence.
- One home per fact still applies: do not propose a second copy of a rule that
  already has one.
- Do not propose work that another session is holding; check `git status` and the
  pointer first.
- If the open problems are all administration and none touches the point, say
  that in one paragraph and stop. A short honest "nothing worth solving this way"
  is a true answer.
- Keep the whole reply to about 40 lines. Three problems, three options each, is
  already a page.
