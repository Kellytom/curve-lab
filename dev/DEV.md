# Dev — the memory system that decides what to do next

The operator, 2026-11-30: "you should be able to combine /memory / reflect and
/ think to figure out what to do next without me telling you... Self-sustaining
development. Speed iteration success... Call this system Dev."

Dev is not a fourth command beside the other three. It is the loop the three
already form, written down with one home each, so the loop can run without the
operator naming the next step.

## Two loops: ponder finds, dev builds

The operator, 2026-11-30: "what i wanted was something we will call / ponder which
iterates through the memory / think / sharpen and / reflect until the solution is
clear.... then we can act." That is the first loop. The second is the doing.

| job | one line | writes |
| --- | --- | --- |
| `/memory` | what is recorded, cited, with the stale parts named | nothing (refreshes the said roll only) |
| `/think` | the open problems, argued, three options at most | nothing |
| `/sharpen` | the area to aim the next round at | `state/DEV-SHARPEN-int.md` |
| `/reflect` | what this session learned, placed in one home, committed | the memory files |
| `/ponder` | one question, memory → think → sharpen → reflect, round by round, until the solution is clear | `state/PONDER-int.md`, then a queue row |
| `/dev` | builds what is decided: choose, work, tick, report | `state/DEV-NEXT-int.md`, `DEV-RUN`, `DEV-LOG` |

**Ponder may refine the prose.** Operator, 2026-11-30: "pondering touches md files
before an action, so yes a paragraph can be refined". A round can sharpen the markdown
that holds the answer — the project paragraph, a rule, a wrong sentence — through
`ponder.py refine`, which accepts markdown inside the repo and refuses code. The edit
is made with the editor; `refine` records it in the ponder's Evidence, so a changed
paragraph is as traceable as a changed claim.

**Ponder is the reasoning loop.** Each round answers three questions: what does the
memory already say, where is the uncertainty, and is the solution one sentence yet?
It stops at five rounds, and a close needs a falsifier — the observation that would
prove it wrong. It writes no code.

**Dev is the building loop.** It never decides what to build; it takes the queue row
that ponder produced, or the operator's words, and acts. A run that builds an
unsettled idea spends five actions proving nothing, so Dev stops and sends the
question back to ponder.

**Nothing is acted on before it is pondered.** Operator, 2026-11-30: "they both
should be pondered befor any action". A lookup closes in one round with the memory's
answer; a hard question takes more. `scripts/dev.py next` refuses while a ponder is
open or absent, so the gate is a script, not a habit. The operator can overrule it,
and `dev.py do --anyway` records that he did.

Each arrow is a file, so either loop survives a session ending in the middle.

## The workflow, in order

What you type, what it answers, and what it leaves behind.

| # | you type | it does | it leaves |
| --- | --- | --- | --- |
| 1 | `/focus` then `/handon` | opens the session, reads what is fixed, takes the pointed action | nothing new; the session knows the repo |
| 2 | `/memory "<question>"` | answers from the committed files, with citations, and says what is stale | the gitignored rolls are refreshed; no memory file is written |
| 3 | `/think "<question>"` | weighs the open problems touching the question, at most three options, each with a cost, a risk and a first step | nothing on its own; a good option becomes a queue row |
| 4 | `/ponder "<question>"` | reasons round by round — memory, think, sharpen, reflect — until the solution is one sentence with a falsifier | `state/PONDER-int.md`, then a queue row |
| 5 | `/dev` | builds: one run, five actions at most, each chosen from a row and ticked with a proof | `DEV-NEXT`, `DEV-RUN`, `DEV-LOG`, and the work done |
| 6 | `/sharpen <area>` | aims the next ponder round, and outranks the queue in the next dev run | a row in `DEV-SHARPEN`; a new run if one is open |
| 7 | `/reflect` | folds what the session learned into the base files, one home per fact | the memory files, committed |
| 8 | `/md` | copies the previous reply as markdown | `~/notes/replies/` and the clipboard |

`/ltreflect` sits beside step 6 but runs once per tree, every two or three days,
or when the gaps register holds three open lines: it surveys the whole memory
instead of one session.

**The shape of a working session:** ask (`/memory`, `/think`), run (`/dev`),
steer (`/sharpen`), run again, then record (`/reflect`). Questions never go to
`/dev`; the loop never answers one.

**`/dev` against "do that".** Both end in one action, a tick and a proof; the
difference is who chose and when. `/dev` takes the top row, written hours ago, and
records the source. "Do that" takes the operator's sentence, now — `dev.py do
"<his words>" "<proof>"` turns it into a row first, so it is ticked and logged like
any other. If the two disagree, the operator's sentence wins and the queue row is
stale: say so.

**What is automatic, and what is not.** The five-action budget, the refusal to
choose while a run is done, the proof rule on a tick, the log, the staleness
check and the command-log check are all enforced by scripts. The sharpen, the
reading of a report, and every judgement about whether a curve is good are yours.
Nothing schedules a run: you start it.

## Where every part lives

One home per thing. Nothing is described twice.

| what | file | edited by |
| --- | --- | --- |
| what Dev is and why | `dev/DEV.md` (this file) | by hand, rarely |
| what `/memory` does | `dev/commands/memory.md` | by hand |
| what `/reflect` does | `dev/commands/reflect.md` | by hand |
| what `/ltreflect` does | `dev/commands/ltreflect.md` | by hand |
| what `/think` does | `dev/commands/think.md` | by hand |
| what `/ponder` does | `dev/commands/ponder.md` | by hand |
| what `/dev` does | `dev/commands/dev.md` | by hand |
| what `/sharpen` does | `dev/commands/sharpen.md` | by hand |
| the open question and its rounds | `state/PONDER-int.md` | `scripts/ponder.py` |
| the one action now | `state/DEV-NEXT-int.md` | `scripts/dev.py next` |
| the ranked candidates | `state/DEV-QUEUE-int.md` | `/dev`, `/think`, `dev.py queue` |
| the areas to sharpen | `state/DEV-SHARPEN-int.md` | `dev.py sharpen` |
| every cycle that ran | `state/DEV-LOG-int.md` | `dev.py next` and `dev.py tick` |
| every change to a command | `mem-refl-think/LOG.md` | with the change |

`.opencode/commands/*.md` and `~/.config/opencode/commands/*.md` are **stubs**.
Each one says one thing: read its `dev/commands/` file. So a command edited in
one place is edited everywhere, and an agent that cannot run a slash command runs
`scripts/dev.py spec <job>` and gets the same words.

## The rule that keeps the loop honest

- **A choice needs a reason in a file.** `dev.py next` only picks a row that
  exists in the queue, the sharpen register, an open ask, or an open gap, and it
  writes which one. There is no made-up action.
- **A done needs a proof.** `dev.py tick` will not close a row without a commit
  hash or a file path that exists. No proof, no tick.
- **The loop may not close its own question.** `/think` proposes, the work
  decides, `/reflect` records. A cycle that only writes a plan did not run.
- **Every cycle is logged.** `state/DEV-LOG-int.md` holds the choice and the
  result, so a session that stops mid-loop loses nothing.

## Sharpen

The operator asks for an area, in his own words, with a colon:

    sharpen:septic math

A sharpen row is an area plus a **measure** (what number would show it improved)
and a **proof** (the check or file that shows the number moved). Dev runs an open
sharpen row before anything else, because it is the operator naming the target.
An area with no measure yet is a valid row; the first action is to find the
measure. `dev.py sharpen "septic math"` writes it; `/sharpen` is the command form.

## Speed

The loop is four small commands and three small files. `dev.py status` is one
screen; `dev.py next --brief` is one line. Nothing here needs a build, a server
or a test run to decide the next action.

## The run, then the sharpen — the usual loop

The operator, 2026-11-30: "one run, then sharpened then another run is the usual
loop". So the unit is a **run**, not a session:

1. **A run starts** when `dev.py next` finds no run, or when a sharpen starts one.
2. **The run is bounded**: five actions, or nothing left to choose, or
   `dev.py end`. Every action is a `tick` with a proof.
3. **The run ends** by budget, by an empty queue, or by the operator sharpening
   mid-run. It writes `state/DEV-RUN-int.md`: what it did, and three sharpen
   candidates taken from the files — an area whose measure is still missing, an
   open gap's question, the next queue row.
4. **Sharpening is the steering wheel.** `sharpen:<area>` (or `/sharpen`) closes
   the run and starts the next one with that area first. Sharpening an area
   already open does not duplicate it; it restarts the run with that row on top.
5. **The next run begins** from the new state. Nothing else changes mode.

While a run is done, `dev.py next` refuses to choose and prints the candidates.
That is deliberate: the sharpen between runs is where the operator steers, and a
loop that skips it is guessing.

## What each way of running buys and costs

| way | how it starts | what it costs | what it protects |
| --- | --- | --- | --- |
| slash by slash | you type one job | your attention on every step | nothing runs unseen |
| supervised run | `/dev`, you read the report and sharpen | one review per five actions | taste stays yours |
| unsupervised run | a clock calls `/dev` | the loop's errors compound; git fills with unread commits | speed, and nothing else |

The recommendation is the middle one, with the safe lane from the section above:
let a run proceed alone through checks, docs, data and register upkeep; stop at
anything that changes a rule, a command, a bound, or a curve's look. A sharpen is
the natural checkpoint, because it is already the moment the operator speaks.
