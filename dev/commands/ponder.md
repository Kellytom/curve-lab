---
description: Ponder one question until the solution is clear — memory, think, sharpen, reflect, round by round
agent: build
---

`/ponder` finds the solution. It does not build it. The operator, 2026-11-30: "i
wanted was something we will call / ponder which iterates through the memory / think
/ sharpen and / reflect until the solution is clear.... then we can act."

`$ARGUMENTS` is the question. Work in `/Users/thomaskelly/developer/curve-lab`.

**One question at a time, five rounds at most.** A round that adds nothing new is
the signal to close, not to keep going. A solution without a falsifier is a guess.

## 0. Open the question

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/ponder.py status
.venv/bin/python scripts/ponder.py start "<the question>"
```

If a question is already open, take a round on it instead of starting a second. One
open question, so the reasoning has one home.

## Each round: the four steps, in order

**1. Memory — what is already recorded, and where it is silent.** Run `/memory` with
the question's words. Read the sentences, not the hit counts. If the memory answers
it outright, the round is over and the solution is that answer, with its citation.

**2. Think — where the uncertainty actually is.** Run `/think` on the part the
memory cannot settle. Keep its three-option shape: an option with no first step is
not an option.

**3. Sharpen — re-aim if the question was wrong.** If the thinking shows the question
is the wrong one, that is the round's finding. `/sharpen <area>` records the new aim
and outranks the old one in the next development run.

**4. Reflect — write down what this round settled.** One line per round, in the
ponder, not a story:

```sh
.venv/bin/python scripts/ponder.py round "<what this round settled, in one sentence>"
```

The memory file the fact belongs to is written by `/reflect`, not here. Ponder
records the reasoning; reflect records the decision once it is clear.

## When the question is already answered

Not every phrase is a ponder. Two tests tell them apart:

- **Is the answer already written down?** "What is the project in one paragraph" is
  `project.md` §draft A, word for word. That is `/memory`, not ponder: asking ponder
  to re-derive a recorded paragraph burns a round to reach the same file.
- **Does someone have to weigh something?** "What is the best way to find interesting
  curves" has three competing findings and no ruling. That is ponder, and it should
  take more than one round.

A lookup can still be pondered — it closes in one round with the citation — but say
so and keep it short. The output of ponder is a solution sentence and a falsifier,
not an essay: if the operator asked for a paragraph, he wants `/memory`'s quote.

## How a round ends

A round ends when one of these is true, and you say which:

- the memory answered it — close now;
- a number or a check settled it — close now;
- the question was wrong — sharpen, then close the old one as answered by
  replacement;
- nothing new arrived — close with what is known and name the hole.

## Close, then hand it to Dev

```sh
.venv/bin/python scripts/ponder.py close "<the solution, one sentence>" \
  --falsifier "<the observation that would prove it wrong>"
.venv/bin/python scripts/dev.py queue "<the first action>" "<its proof>" ponder
```

Closing writes the solution and the falsifier into `state/PONDER-int.md`. The queue
row is what `/dev` picks up; ponder never touches code, and dev never invents the
question.

## Report

Five lines at most: the question, what settled it, the solution, the falsifier, and
the first action waiting in the queue. If the solution is not clear, say what is
still unclear and stop — do not spin a sixth round to look thorough.

## Rules

- The memory is evidence, not a vote. A word found is not a fact proved.
- One question stays open at a time; a second begins only when the first is closed.
- The falsifier is mandatory. "It seems right" is not a solution.
- No code, no commits to source, no queue of work: ponder produces a sentence and a
  test for it.
