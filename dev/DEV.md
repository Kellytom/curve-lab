# Dev — the memory system that decides what to do next

The operator, 2026-11-30: "you should be able to combine /memory / reflect and
/ think to figure out what to do next without me telling you... Self-sustaining
development. Speed iteration success... Call this system Dev."

Dev is not a fourth command beside the other three. It is the loop the three
already form, written down with one home each, so the loop can run without the
operator naming the next step.

## The four jobs, one loop

| job | one line | writes |
| --- | --- | --- |
| `/memory` | what is recorded, cited, with the stale parts named | nothing (refreshes the said roll only) |
| `/think` | the open problems, argued, three options at most | nothing |
| `/reflect` | what this session learned, placed in one home, committed | the memory files |
| Dev's next step | the one action, chosen from the three above | `state/DEV-NEXT-int.md` |

The loop is **memory → think → choose → work → reflect → tick**. Each arrow is a
file, so the loop survives a session ending in the middle.

## Where every part lives

One home per thing. Nothing is described twice.

| what | file | edited by |
| --- | --- | --- |
| what Dev is and why | `dev/DEV.md` (this file) | by hand, rarely |
| what `/memory` does | `dev/commands/memory.md` | by hand |
| what `/reflect` does | `dev/commands/reflect.md` | by hand |
| what `/ltreflect` does | `dev/commands/ltreflect.md` | by hand |
| what `/think` does | `dev/commands/think.md` | by hand |
| what `/dev` does | `dev/commands/dev.md` | by hand |
| what `/sharpen` does | `dev/commands/sharpen.md` | by hand |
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
