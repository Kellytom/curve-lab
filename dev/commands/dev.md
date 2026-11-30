---
description: Run one Dev loop — recall, reason, choose the next action, then record what it taught
agent: build
---

`/dev` **builds what is already decided**. It is development, not discovery:
`/ponder` finds the solution, `/dev` acts on it. Operator, 2026-11-30: "you can keep
/dev for later development".

It runs one turn of the loop in `dev/DEV.md` and stops when the action's `Proves:`
line is satisfied. The next action comes from the queue or from the operator's
words, never from guesswork. If the queue holds no clear action, the answer is
`/ponder`, not a wider search.

Work in `/Users/thomaskelly/developer/curve-lab`.

**You are the loop, not a script.** The shell blocks hand you the state. Only you
can say whether the chosen action is the right one, and the last word is the
operator's: if the action is wrong, say so and change the queue row, do not
silently pick another.

## "Do that" — the operator's sentence is a row too

When the operator says "do that", the sentence is the choice. Do not act on it
loose in the chat; run:

```sh
.venv/bin/python scripts/dev.py do "<his words>" "<what will prove it>"
```

That writes a queue row, makes it the choice, and puts it in the current run. Then
do it, and tick it with the commit. The difference from `/dev` is who chose: he
did, now instead of the queue's rank. Everything after that — the proof rule, the
budget, the log — is the same. An instruction that leaves no row leaves no proof.

## If the question is not settled yet

Stop. `/dev` is not the place to decide what should be built; that is `/ponder`.
Operator, 2026-11-30: "they both should be pondered befor any action". The gate is
mechanical: `dev.py next` refuses while a ponder is open and refuses with no ponder
on record, so the first thing to do is run `/ponder` and close it — a one-round
ponder is enough for a lookup.

The one exception is the operator overruling the gate in words. Then run it with
`dev.py do "<his words>" "<proof>" --anyway`, and say in the reply that the gate was
overruled.

## If you were handed words

`/dev` takes no question. If `$ARGUMENTS` is not empty, route it before doing
anything, and say in one line where it went:

- **What, who, where, when, why, how** — a fact question. Run `/memory` with those
  words and answer it. Then choose as usual.
- **"How should we", "how could we", "what is the best way"** — a reasoning
  question. Run `/think` and give its answer with the options. Do not let an
  option become a tick: add at most three rows with `dev.py queue`.
- **`sharpen:<area>` or a short noun phrase** — steering. Run `/sharpen` with the
  area; that closes the current run and starts the next with it first.

A question has no action and no proof, so it cannot be a row. Answer it with the
command that owns it, then run the loop.

## 0. Know which run you are in

```sh
.venv/bin/python scripts/dev.py status
```

A run is five actions. If the line says `run 3 · done`, the loop stops here: read
the report in `state/DEV-RUN-int.md`, sharpen one area, and the next run starts
with it. Starting a run is not a decision you make; `dev.py next` makes it.

## 1. Recall — what the memory already knows

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/said.py 250 --push >/dev/null 2>&1
.venv/bin/python scripts/said.py --who deep2 200 --push >/dev/null 2>&1
.venv/bin/python scripts/dev.py status
node scripts/sc_memory_check.mjs | tail -1
```

`dev.py status` prints the last choice, the open sharpen rows, the queue and the
count of open asks and gaps. Read it; do not paste it.

## 2. Reason — only when the state is thin or the last cycle stalled

If `status` shows an open sharpen row, a queue row, or an open ask with a next
step, skip to step 3. Reason first only when:

- the queue is empty, or
- the same row has been chosen twice with no tick, or
- the operator's message named a new area.

Then run `/think` on that area, and add at most three rows to
`state/DEV-QUEUE-int.md`, each with an action and a proof.

## 3. Choose — the one action, written down

```sh
.venv/bin/python scripts/dev.py next
```

It writes `state/DEV-NEXT-int.md` and appends the choice to
`state/DEV-LOG-int.md`. The order is fixed: an open sharpen row first, then the
queue, then an open ask, then an open gap. The output names the source, so the
choice can be checked.

Say the action in one sentence, then do it. Stop at its `Proves:` line.

## 4. Record — what the action taught

```sh
cd /Users/thomaskelly/developer/curve-lab
.venv/bin/python scripts/said_checklist.py --write
.venv/bin/python scripts/dev.py tick <id> "<commit or file>"
```

`tick` closes the row only with a real commit hash or a file that exists. If the
action did not finish, leave the row open and say what blocked it.

Then run `/reflect` for the session's facts, in this order: tick first (so the
row is closed with its proof), reflect second (so the facts find their home).
Both commits may be one commit.

## 5. End the run, or keep it

A run ends by its budget (five ticks), by an empty queue, or when the operator
sharpens. If the action left work undone, run `dev.py end` rather than leaving the
run open with no next step; the report is what the operator reads before
sharpening.

```sh
.venv/bin/python scripts/dev.py end
```

## 6. Report

Six lines at most: what was chosen and from where, what was done, the proof, what
is next in the queue, and what would change your mind about the choice.

## Rules

- One action per run. Dev that does three things finishes none.
- No new file for a fact that has a home (the table in `dev/DEV.md`).
- The operator's message outranks the queue. If he names an area, `dev.py sharpen`
  it first, then choose.
- A cycle with no tick is not a cycle. Say it plainly instead of writing a plan.
