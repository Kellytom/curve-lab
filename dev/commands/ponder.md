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

## A question can be parked, never quietly dropped

If the operator changes direction while a question is open, close it honestly or set it
aside — do not leave it open (it blocks the next one) and do not close it (there is no
solution to write).

```sh
.venv/bin/python scripts/ponder.py park "<why it is being set aside>"
```

Parked is a third state in `check`. Starting the next question copies the parked text to
`state/PONDER-ARCHIVE-int.md` first, so a redirect costs the operator nothing.

## Refining the paragraph is part of pondering

Operator, 2026-11-30: "pondering touches md files before an action, so yes a paragraph
can be refined". So a round may edit the markdown that holds the answer — sharpen the
paragraph in `project.md`, tighten a rule in `state/DESIGN-int.md`, fix a wrong
sentence in a queue row. That is not a side effect; it is how a lookup becomes a
solution.

```sh
.venv/bin/python scripts/ponder.py refine app/src/content/docs/docs/project.md "one paragraph, drop the 'draft A' hedge after the operator approves it"
```

The edit itself is made with the editor, as any other edit. `refine` is the receipt
and the rule: it refuses a `.py`, a `.ts`, a path outside the tree, or a file that does
not exist, because code belongs to `/dev`; a markdown file is accepted and the
refinement is written into the ponder's Evidence with its clock, so the prose has the
same trace as the reasoning.

A refined paragraph still needs its falsifier at close. "This reads better" is not a
solution; "a later decision contradicts this sentence" is.

## Everything is pondered before it is acted on

Operator, 2026-11-30: "they both should be pondered befor any action". So there is
no exempt question, only short ones:

- "What is the project in one paragraph" is a **one-round ponder**. The round reads
  `project.md` §draft A, the solution is that paragraph with its citation, and the
  falsifier is that a later decision contradicts the draft. Closed.
- "The best way to find interesting curves" is a **many-round ponder**, because three
  findings compete and none rules.

The difference is how many rounds, not whether. `/dev` enforces it: while a ponder is
open, or with no ponder on record, `dev.py next` refuses and says why. The only
exception is the operator explicitly overruling the gate, and then `dev.py do
"<words>" "<proof>" --anyway` records that he did.

A one-round ponder is honest, not a formality: it puts the question, the source and
the falsifier on record, so the action that follows has a stated reason.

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
