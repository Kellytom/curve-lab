> **THE FIRST RULE — half-inch margins on every HTML page, on every side, at every type size.**
> Operator, 2026-11-28, and twice on 2026-11-29: "use 1/2 inch margins ... i just dont see why you
> insist on wasting the margin space", and "the margins are changing every time i hit cmd + or -;
> keep them the same 1/2 inch all the time, but raise or lower the type size". Set once in
> `app/public/vendor/app-shell.css` as a **viewport fraction** — `padding: max(12px, 3.125vw)` on a
> `main` that fills the window (no width ceiling, no centring) — because a physical unit (`in`, `px`)
> scales with the browser's zoom and a viewport fraction does not: 3.125vw is 48 px (half an inch at
> 96 dpi) on a 1536 px window and stays the same screen size at every zoom. The header's
> `A− / 100% / A+` control zooms `main` (operator, 2026-11-30: "put a +- button in every astro css so
> wiwiwig what i want is what i get") and divides the padding by the same factor, so the type
> grows and the margin stays half an inch. A page never declares its own margin, and
> `node app/scripts/check-pages.mjs` fails when the rendered margin (`padding-left × zoom`) is not
> 3.125vw of the viewport or a page lacks the three buttons.

> **THE SECOND RULE — the curve is its formula, never its speed rows.**
> Operator, 2026-12-08: "keep to the original formulae, not integrals or speed curves unless there
> is no other way!" — then, when a generated page still described the rows as the curve, "how can we
> document something if it is not understood!" A curve is `x(t)`, `y(t)` and an origin. The stored
> `speedX`/`speedY` are its **derivative**; a page, a figure, a caption, a chain or a report presents
> the formula and never the pair as the curve. The rows are kept as evidence and warn at the data
> site (`speedNote: "DO NOT USE FOR BEZIERS…"` on 220 records). This was the same fault twice:
> `redo.md` R7 said "for all 40 curves the rows do not integrate to the printed formula", and exact
> arithmetic shows **37 of 40 agree exactly** and only the three decimal fits differ — a claim written
> as fact without being computed, then used to justify rebuilding what was right. `redo.md` R7 is
> corrected; `scripts/check_formula_first.py` fails when a memory file mentions the rows without the
> warning; the chain tests require every chain to name the object it was built from.

# curve-lab — agent notes

> **Words that are not allowed.** `ladder`, `descent` and `fold` are banned as
> names, in any file, at any time, without explicit permission (operator,
> 2026-11-30). Say **steps**, **going down**, or **cut in half**. This binds new
> writing; older files by other agents still carry them and are swept separately.

## Reason from the formula

The operator, 2026-12-01: "when i say dont fall back on statistics and data
collection, find a way to focus your thinking on higher things; the formulae that
makes data. anyone can crunch data." And: "harness yourself without blocking
yourself."

A curve here is **two formulae and an origin**. `x(t)` and `y(t)` are the curve.
The stored coefficient rows are those formulae written out, the control points are
the formulae's derivatives at a chosen `t`, a drawn dot is the formulae evaluated
at one `t`, and a database row is a place a formula was written down. None of those
is the curve, and none of them answers a question about the curve. So:

- **Answer with the formula first.** When a curve comes up, write `x(t)` and `y(t)`
  (or the rational form) and its origin, then the numbers that follow from them.
- **Data is evidence, never the subject.** Measure and count only to test a claim
  that came from reading the formula. A pattern found by crunching rows is a guess
  _about_ the formula; prove it on the formula.
- **Reason, then check.** The reasoning is the work; a check confirms it cheaply.
  A session that starts with a search and ends with a table has not done the work.
- **Harness yourself without blocking yourself.** This rule is kept by judgement,
  not by a new gate. A rule that must fail a command is for behaviour that must not
  regress; a habit of thought is kept by thinking. Turning every instruction into a
  script that has to pass adds one more thing that stops the work instead of
  starting it.

Instructions accumulate. The operator's latest message is authoritative, and a
new emphasis adds to the work rather than replacing what came before. Read what
the work needs, not only what the handoff names.

## Variety curves — the settled term

Operator, 2026-12-17: "i use the term variety curves to mean curves we have been
working on that have catastrophic or chaotic changes. if you want a better term,
lets settle on it. look at what we have achieved and continue it. it is a given
for this part of the project that we are not using just nonic or quintic beziers
etc to fit the curve, but actual catastrophic / chaotic curves. that is what the
variety curve solver module is for. every other question revolves around that..."

**Variety curves** is the settled term for this part of the project. A variety
curve is made by an actual catastrophe or chaos formula — cusp/fold catastrophe
potentials and manifolds, logistic/bimodal/torus maps, Shilnikov/torus loops and
the other named variety families — not by a generic high-degree polynomial or
Bézier fit substituted for the shape. The **variety curve solver**
(`app/src/lib/variety-solver.ts`) fits that family over the whole high-level
path, draws the rough fitted formula in grey behind the curve, and derives the
companion curves on either side from the same formula by varying its parameters
with separate left/right width controls. Generic curve measurement belongs in
the separate reusable analysis module (`app/src/lib/path-analysis.ts`), never
inside the solver or a page.

## How a session begins

Every session opens by hand: `/focus` then `/handon`. The sidechat's pair is
`/sfocus` then `/shandon`. Operator, 2026-11-30: "every session begins manually
with /focus and /handon so remember that". The pair is neither automatic nor
optional; `/fhandon` is the same opening for a focused `/fstart` session.

- **Two workflow tracks, one repository (2026-12-17).** Operator: "we wont split
  the repo actually but just divide the workflow so that context is not a problem".
  `state/TRACKS-int.md` and `state/repo-status.json` assign every area to `core`
  or `variety`; `/focus` reads the short opening in `state/READING-int.md` plus
  only that track's short reading list (`state/READING-core-int.md` or
  `state/READING-variety-int.md`), not the full Tier 0 table. Full Tier 0 is for
  memory, plan, design and cross-track work only. `v-focus.md` is the vine-only
  shortcut inside the variety track.
- `/focus` moves the session to this repo and reads what is already fixed.
  `/handon` takes the one focused action from `next-fhandoff-int.md` and stops
  at its `Proves:` line.
- `/memory` is the read-only recall command. With a question it answers from the
  committed files, with `path:line` citations. With no question it prints the
  map: the Tier 0 table from `state/READING-int.md`, both pointers, and the
  memory checker's line — about a tenth of what `/focus` loads.
- `/memory` never replaces `/focus`. It answers what `/focus` deliberately does
  not load, and it never answers from a compaction summary.
- **`/memory` refreshes the said roll; `/reflect` merges it.** The `/said` data comes
  from a script, not from the app, so it goes stale without an error. Every
  `/memory` run re-writes the gitignored rolls and says how many messages are
  unmerged; merging — judging each message against what answered it — stays with
  `/reflect`, because a recall command that edits the record it reports from can no
  longer be trusted.
- `/reflect` is the write side: it records what this session learned, one home
  per fact, and commits the memory files alone. `/ltreflect` surveys the whole
  repo's memory instead of one session, and closes at most three gaps. Both are
  global doorways in `~/.config/opencode/commands/`, because project commands
  load only from the session's project directory and a session may start from
  `~` (operator, 2026-11-30: "/ reflect does not show up").
- **The survey runs once per tree.** `/reflect` is per agent, because a
  conversation's facts belong to one session. `/ltreflect` reads the shared
  committed files, so DeepSeek1 and DeepSeek2 running it would find the same
  gaps, append the same lines and race one commit. The session holding the
  commit runs it; the other reads the result through `/memory`. Run it every
  two to three days as a floor, or sooner when `state/MEMORY-GAPS-int.md` holds
  three open lines, or after a handoff that moved five or more state files.
- `/think` reasons over the same files for a third purpose: it collects the open
  problems that touch the point, and proposes at most three solutions, each with
  its cost, its risk and a first measurable step. It writes nothing. An idea is
  kept only when `/reflect` places it in `state/EXPLORATION-int.md`, or a
  decision in `state/DESIGN-int.md`.
- **A command is a prompt, not a script.** All four commands say it in their first
  paragraph: the shell blocks find the material, and the model reads it, judges it
  and answers in sentences. Pasting a block's output is not an answer. Operator,
  2026-11-30: "make sure memory reflect and think are not crippled slash commands
  because they dont use ai and just 'search'" — a command that only greps cannot
  be wrong, which is the failure it exists to prevent.
- **Every custom slash command is in the register.** `state/COMMANDS-int.md`
  lists all of them with their project file and global doorway; it is written by
  `scripts/restore_commands.py --write`, never by hand. The project copy in
  `.opencode/commands/` is the truth because git keeps it; the doorway in
  `~/.config/opencode/commands/` is a byte copy outside git, and
  `scripts/restore_commands.py` rewrites every doorway from the project.
  Operator, 2026-12-01: "keep a log of custome slash commands so if they get lost
  we can reconstruct them". `tests/test_command_register.py` fails when a command
  has no closed front matter or is missing from the register.
- **Every change to the memory commands is logged.** `mem-refl-think/LOG.md`
  records each change to `/memory`, `/reflect`, `/ltreflect` and `/think`, newest
  first, with its commit. The doorways in `~/.config/opencode/commands/` are
  outside git, so the log is the only durable record that they exist and what they
  did. Operator, 2026-11-30: "as you improve think memory and reflect keep a log in
  the same folder so nothing lost session to session". `scripts/check_command_log.py`
  fails when a command commit has no log line, and `CommandLogTest` runs it.

### Dev — the three commands decide the next action together

The operator, 2026-11-30: "you should be able to combine /memory / reflect and
/ think to figure out what to do next without me telling you... Call this system
Dev." Dev is the loop, not a fourth purpose: **memory → think → choose → work →
reflect → tick**. Each arrow is a file in `state/`, so a session that ends
mid-loop loses nothing.

- **Ponder finds; dev builds.** `/ponder "<question>"` reasons round by round —
  memory, think, sharpen, reflect — until the solution is one sentence with a
  falsifier, then queues the first action. Operator, 2026-11-30: "until the solution
  is clear.... then we can act." `/dev` builds what is decided and never invents the
  question; if the queue holds no clear action, it says so and points back to
  `/ponder`. Five rounds, one open question, no falsifier no close. A question the
  operator redirects is **parked**, not dropped: `ponder.py park "<why>"` keeps it in
  `state/PONDER-ARCHIVE-int.md` when the next one starts.
- **A ponder may refine markdown.** Operator, 2026-11-30: "pondering touches md files
  before an action, so yes a paragraph can be refined". `ponder.py refine <path>
  "<what changed>"` accepts markdown inside the repo and refuses code, which is
  `/dev`'s work. The refinement is recorded in the ponder's Evidence under a clock.
- **Nothing is acted on before it is pondered.** Operator, 2026-11-30: "they both
  should be pondered befor any action". A lookup is a one-round ponder, not an
  exemption. `scripts/dev.py next` refuses while a ponder is open or missing;
  `dev.py do --anyway` is the only bypass and it records that the operator overruled
  the gate.
- **The workflow is ask → ponder → run → steer → record.** `dev/DEV.md` §The workflow
  has the table: `/memory` and `/think` answer questions, `/dev` runs five actions,
  `/sharpen` steers, `/reflect` records, `/md` copies a reply. A question inside
  `/dev` is a misuse: `dev/commands/dev.md` routes it to `/memory` or `/think`.
- **A run is the unit.** Operator, 2026-11-30: "one run, then sharpened then
  another run is the usual loop". A run is five actions, written in
  `state/DEV-RUN-int.md`; it ends by budget, by an empty queue, or when you
  sharpen. `dev.py next` refuses to choose while a run is done and prints three
  sharpen candidates read from the files. Sharpening closes the run and starts
  the next with that area first; it never duplicates an open area.
- **`/dev` runs one turn.** It reads `state/DEV-NEXT-int.md`, does that one
  action, stops at its `Proves:` line, ticks the row and reflects. If nothing is
  open, it runs `/think` and adds at most three queue rows.
- **`/sharpen <area>`** writes the area the operator names (`sharpen:septic
  math`) into `state/DEV-SHARPEN-int.md`, with a measure and a proof. An open
  sharpen row outranks the queue, because it is the operator naming the target.
- **The choice is checkable.** `scripts/dev.py next` picks from rows that exist,
  in a fixed order — sharpen, queue, open ask, open gap — and writes the source.
  `scripts/dev.py tick <id> "<proof>"` refuses a commit-less, file-less proof.
- **One home per command.** The process text is `dev/commands/<job>.md`;
  `.opencode/commands/*.md` and the doorways in `~/.config/opencode/commands/`
  are stubs pointing at it, and `scripts/dev.py spec <job>` prints the same
  words. Edit the home file and every way of running it changes.
- **`/md`** copies the previous reply as markdown to the clipboard and
  `~/notes/replies/`, for pasting into Sublime. Run `~/bin/oc-md` before
  answering; report the word count and path, never the reply again.
- **A cycle is only a cycle with a tick.** If the action did not finish, leave the
  row open and say what blocked it. `/dev` that writes a plan did not run.

### The base files are shared — add to them as you go

`/memory` searches every markdown file that holds project memory: `state/`
(about 104 files), `docs/`, the repo root (`TODO.md`, `goals.md`,
`senior-dev.md`, `AGENTS.md`, `SPEC.md`, `README.md`, `CHANGELOG.md`) and
`app/src/content/docs/docs/` (39 files). It also reads `LTMemory-int.md`, both
pointers and the git log. **It does not read code** — a "where is this
implemented" question needs a grep of the source, not `/memory`.

Operator, 2026-11-30: "deep2 does not own the base files. you both add to them
as you go along and find new things." Nobody owns them; every session, either
agent, writes into them when it learns something new — not only at a handoff.

- A fact learned mid-session goes into the file `/memory` would read, in the same
  commit as the change. Stable homes: `state/DESIGN-int.md` for a decision and
  its reason, `LTMemory-int.md` for the map and the invariants, the pointers for
  the next action. `state/HANDOFF-int.md` is reachable by its tail only, so a
  fact kept only there is half-visible.
- A fact in none of those places does not exist to `/memory`. That is the whole
  failure mode: it answers confidently from what it can grep.
- After a file `READING-int.md` names changes size, run
  `.venv/bin/python scripts/reading_counts.py` in that same commit. `/memory`
  prints those line counts as current, so a wrong count is a wrong map.
- Every freshness line carries a clock, taken from
  `git log --date=format:'%Y-%m-%d %H:%M'` or `stat -f '%Sm'`, never from memory.
  Fault, 2026-11-30: a freshness line read `2026-11-30` when the cited files were
  `2026-11-18 07:36`.

### Before you send — the basics, in order

Operator, 2026-11-30: "i feel like u need more context becaus you are forgetting to do
basic things". More context is not the fix; these five checks are. Run them on every
reply that ships work:

1. **Is there a URL to click?** `http://127.0.0.1:4321/...` for a page, never a file
   path dressed up as a link. The Astro server is the app.
2. **Did the edit happen before the sentence claiming it?** A patch's "done" is not
   evidence; read the file or curl the page.
3. **Does a new record have an id?** Any question, run or row that will be referred to
   later gets one that can be read aloud (`P-20261130-best-way-find-interesting-curves`).
4. **Did this change run the suite once, or three times?** Once per change.
5. **Does it look like the pages beside it?** Reuse the stylesheet that already exists
   (`app/src/styles/doc-page.css`) instead of inventing a second look.

## Each reply carries the question

Operator, 2026-11-30: "since i usually copy your repsonsese and put theim in
sublime if i think they are importaant, both you and deep1 should include the
question in the response." So every reply that answers a question quotes it
first, in the operator's words, then answers. A reply pasted into an editor has
to say what it is answering without the conversation beside it.

## Plain English, always

Write in plain English: short sentences, everyday words, one idea per sentence.
Jargon is allowed only when it is the name of something real in the project
(`pitch`, `Pythagorean`, `PH`) and then it is defined in the same breath.

- Say what a number measures and in what unit: "grid 1/27720", "bend 2.259
  (arc over chord)", not "pitch 27720".
- **Plain English needs more words, not fewer.** The operator, 2026-11-30: "plain
  english yes. that requires more words not less." Explain the idea, the reason, and
  what follows, in full sentences; a table follows the prose as evidence, it does not
  replace it. Never compress an answer to look brief.
- No filler verbs: use "use", "show", "make", "fix" instead of "utilise",
  "leverage", "facilitate".
- No sales words: "robust", "seamless", "powerful", "nice" — say what it does.
- If a sentence needs a diagram to parse, rewrite it. If a term has two
  meanings in the project, name both.
- The operator may not be a mathematician: explain the result in words first,
  the formula second.

## Listening — the operator's asks are a register

The operator, 2026-11-23: "i should not have to repeat myself". A repeated ask is a
process failure — the first answer was wrong, or the ask was never written down where
the next session could see it. "Save the cut curves" was asked two or three times and
each answer fixed something on the server without clicking the button on the page.

- **Write the ask down when it arrives**, in the operator's own words, in
  `state/ASKS-int.md` — not paraphrased into a plan. It is Tier 0 of
  `state/READING-int.md` and read at the start of every session.
- **Answer where the operator looks first.** Before reading code, open the page and
  use the control that failed. A fix proved by a test that never reproduces the
  operator's click is not proved.
- **A second mention is a fault, not a nudge.** Do not reply with a new plan. Read the
  row, say what blocked the first answer, test it again, and close the row.
- **Close a row only with a commit, a file or a command** in its proof column. No
  proof, no close. `scripts/check_asks.py` and `RepeatedAskTest` fail the register when
  a row has no verbatim ask, no status, or no evidence.
- **If you do not understand, ask questions.** Operator, 2026-12-17: "if you dont
  understand ask questions." When the ask or the target is unclear, ask specific
  questions and wait for the answer before building; do not guess at a design.
  This sharpens the literal-sentence rule below: act on the literal sentence when
  it is clear; when it is not clear, stop and ask.
- **When the ask is ambiguous, say so and act on the literal sentence.** Guessing a
  bigger, easier ask is how a two-line save request turned into two sessions of server
  work.
- **The /said/ roll is checked at every boundary.** `scripts/said_checklist.py --write` merges
  new messages into `state/SAID-CHECKLIST-int.md`; the check fails on a missing row, changed
  words, or a `done` row with no real commit or file. It is local, like `data/said.json`,
  because the history is personal. Proof is the place the operator looks.
- **Sidechat keeps its own roll, by the same rule.** `data/said-deep2.json` is the sidechat's
  said file and `state/SAID-DEEP2-CHECKLIST-int.md` is its checklist: run
  `scripts/said_checklist.py --who deep2 --write`, tick each statement with the commit that
  proves it, and run the check with no `--write` before a handoff. The sidechat does this for
  its own work; DeepSeek1 does not tick sidechat's rows.
- **The sidechat is `deep2` is DeepSeek2 — one agent, three names** (operator, 2026-11-24).
  DeepSeek1 is the other one. The `s` files, the sidechat's said roll and git for its own work
  belong to DeepSeek2.

## Language — TypeScript for new work (2026-11-24)

The operator, 2026-11-24: "add to agents to write any new code or current js code in typescript
directly". DeepSeek2 owns the migration of the Python/JS that already exists; do not start a
sweep of old files.

- **New code is TypeScript.** A new module, page script, API route or test is `.ts` (or `.tsx`),
  not `.js`. Node 24 runs `.ts` directly with type stripping; Astro and Vite import `.ts`.
- **When you change an existing `.js` for a feature, convert that file in the same commit** —
  rename it, add the types its call sites need, update every import. Never leave a new `.js`
  beside an old one.
- **Python stays Python in `curve_lab/` and the root `scripts/`** until DeepSeek2 moves it; do
  not rewrite a debugged Python module here. `state/PORT-int.md` holds the boundary.
- **A page carries no rules.** The `trim` desk is the first example: maths in
  `app/src/lib/trim-curve.ts`, wiring in `app/src/scripts/trim-desk.ts`, save in
  `app/src/pages/api/trim-curve.ts`, test in `tests/js/trim-curve.test.ts`, page import with the
  `.ts` specifier.

## Achievements are logged, not remembered

Hours go into fixing a fault, and a fault fixed twice is a process failure. So:

- **`state/REGRESSIONS-int.md` is the register** of every fault that cost real
  work, with the test that guards it. It is Tier 0: read it before changing a
  control, not after breaking one.
- **A fix and its register row land in the same commit.** A fix without a test is
  not finished. The test goes in `tests/test_regressions.ts`, named after the
  fault, with the operator's own words in the docstring. (The Python twin
  `tests/test_regressions.py` was ported on 2026-11-24 and no longer exists.)
- **Nothing is deleted from the register** because a change made it awkward. If a
  test fails and the new behaviour is right, amend the row in that same commit
  and write why.
- **Run it at the work gate:** `node --test tests/test_regressions.ts`
  (36 tests, 36 pass, 4.8 s measured 2026-11-26). `/fhandoff` runs it before writing the
  block. `/fhandon` reads the register file but does not run the tests in focus.
- **Settled decisions go in `state/DESIGN-int.md`**, with the reason, so the same
  argument is not had twice. Published numbers go in `state/ACHIEVEMENTS-int.md`
  via `scripts/recheck.py`.

## Iteration: no wait over 5 seconds

**Admin runs in the background too** (operator, 2026-11-30: "make that the norm: background so we can talk").
A push, a doc rebuild, a test run, a mailbox append, a backup, a screenshot: start it, say in one line
that it is running, and keep talking. Never make the operator wait for admin before the next question;
report the result when it lands.

**Nothing runs in the foreground for more than 5 seconds.** A command that will
take longer goes to the background, and the work continues; report it when it
lands. The operator does not sit and watch a test run.

- The fast loop is `.venv/bin/python scripts/test.py --fast` — 15 modules, **75 s**
  measured on 2026-11-23 (the plate renders in the register are most of it), so it is a
  background job too, not a 3-second loop. Run it once per change, then work.
- The commit gate and `--full` are **background** jobs. Start one, keep working,
  read the result at the next natural boundary.
- A page rebuild, a plate export, an image raster, a dependency install: all
  background.
- If a check cannot be made to run in under 5 seconds, split it, or move it out
  of the loop. Waiting is a bug in the workflow.
- **Think async.** Start independent jobs together instead of queueing them;
  a long job runs in the background and is reported when it lands, never waited on.
- **The handoff is part of the gate.** `tests/test_memory_freshness.py` fails when
  the newest handoff section is older than the last code commit, or when the next
  action names a commit that does not exist. Update the memory in the same commit
  as the work, not "later".
- **A loop runs once per change.** Never run the same check twice to "confirm".
  A second run needs a code change and a reason. Re-running is waste, not care.
- **A fault found off the action goes in `TODO.md`, not into this reply.** Operator,
  2026-11-30: "it is ok to put in a todo file for later remember". Fix it if the
  current action needs it; otherwise write one line under a dated `## Deferred`
  heading and keep moving. Chasing every loose end is how a one-line answer takes
  twenty minutes.

## Data: the database is the record

- Names, importance, rotation and pieces are edited in **SQLite through
  Prisma** (`app/prisma/schema.prisma`, `app/prisma/dev.db`). A save is a
  transaction; a bad uid is refused before a row is written.
- `workbench/curve-registry.json` is the **seed**; `curve-notes.json` and
  `finder-stars.json` are **exports**. Never hand-edit a name into an export and
  expect it to stick — use `/names` or `/api/curve-notes`.
- After a schema change: `cd app && npx prisma db push`. After a fresh clone:
  `npx prisma db push && node scripts/migrate.mjs && node scripts/check-db.mjs`.
- The database is gitignored; the schema and the migration are not.
- The data exports are pushed to GitHub every five minutes by
  `scripts/sync-data.sh` (a LaunchAgent); GitHub is the off-site copy and the
  database rebuilds from it. `app/data/users.json` is the one store that is
  deliberately not there.
- A snapshot is taken on dev start, before a build and before the migration;
  `npm run backup` takes one now and `npm run restore` puts the newest back.
  Snapshots are in `state/backups/db/`, checked with `PRAGMA integrity_check`.

## Start cheap

0. **`state/READING-int.md`** — the authoritative reading list (its line counts are refreshed by `scripts/reading_counts.py`, which `/fhandoff` runs): what to load, in
   what order, at what cost, and what never to load. Follow it; do not invent a
   reading order. If an action needs a file that is not on it, add the row.

   Read **`senior-dev.md`** (twelve rules, one page) before the action, on every
   focus command. It is the working standard, not a process.

Tier 0 of that list, in short: `LTMemory-int.md` (map, invariants, settled),
`next-fhandoff-int.md` (the one action), `state/HANDOFF-int.md` (**tail only** —
current truth), `TODO.md` (checklist), `goals.md` (the arc),
`state/ACHIEVEMENTS-int.md` (what is proved, and `scripts/recheck.py`).

Tier 1 — **the scope anchor**, read when direction or a grade is in question:
`SPEC.md`, `app/src/content/docs/docs/project.md`, `goals.md`, `app/src/content/docs/docs/philosophy.md`. Scope in one
line, so it is never absent: exact integer and rational curves on one grid; the
deliverable is a grammar of plant-forms that becomes the ornament grammar, not a
gallery of drawings.

Then, per action only: `state/BACKLOG-int.md` (the W-label detail, and nothing
else), `workbench/ornament-board.html` (visual order and labels; generated — do
not edit by hand).

Do **not** read `app/src/content/docs/docs/handover.md` unless the action needs durable
architecture/deploy/security detail. It is deliberately long. Do not read
`vendor/`, `out/caps/*.svg`, or the `ornaments` repository unless the action is
extraction or comparison. Generated pages may be read: reading the built page
is how a claim about the page is checked.

## Focus (2026-10-26)

The long order is **W01 piece model** → **W02 terminals** → **W03 fleur
grammar** → **W04 twenty parameter sets**, then the primal studies (fire,
water, earth, air — see `app/src/content/docs/docs/primal.md`), then the
archetypal ornaments. **Current (2026-11-19):** finish naming the 212 chosen
curves on `/names`, then the pictures — the Gallery of Illuminations and the
figures sheet. Sprint 1 (the grid bill) is parked behind them; the long order
resumes after. Auth and render limits are live; accounts/roles are
later. Keep the deployed app's URL private (the repository is public).

## Degree: cubic first — quintic only when the curve needs it

A curve goes to Inkscape or a glyph editor as **four-point cubic spans**. Try a
cubic chain first. A quintic (six-point) span is allowed only when no cubic chain
can meet the G3 gate and the deviation tolerance. The **lead** carries only the
few curves that need it — about **five to ten**, and each one says why the cubic
attempt failed. The same showcase page also carries the **full gallery** below, so
one page gives the overall view. Quintic spans may appear in the side construction
panels as the working view. The full fallback index may also exist on
`workbench/g3-handover.html`.

## Naming — descriptive, unique, one meaning per name

A reader should never have to ask which `c`. The rule applies to code, page text
and documentation alike.

- **JavaScript/TypeScript:** `camelCase`. Nouns for values (`bendRatio`,
  `lineIntercept`, `speedYLinear`), verbs for functions (`buildRecipePanel`,
  `drawCurve`). Single letters only as loop indices (`i`, `j`, `k`).
- **DOM ids and CSS classes:** `kebab-case`, prefixed by the figure
  (`q9-plot`, `q9-controls`, `q9-readout`). A number/slider pair is `<id>` and
  `<id>-slider`.
- **Python:** `snake_case`, already the house style.
- **Math symbols stay on the page** (`λ`, `u₀`, `k`, `c`), but every one gets a
  descriptive code name, and the page says both when they could be confused —
  Q9's `c` is `lineIntercept`, Q7's is the constant term of `v`.

## Files that matter

| Path                                                 | Purpose                                                                                                                                                                                         |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `web/server.py`                                      | stdlib server, auth, rate limit, `/api/render`                                                                                                                                                  |
| `curve_lab/model.py`                                 | `Design` and `Segment`                                                                                                                                                                          |
| `curve_lab/measure.py`                               | **the one exact core**: grid, bend, arc, inflections, closest in `Fraction`                                                                                                                     |
| `curve_lab/crossings.py`                             | **the one crossing-pair counter**: grid-bucketed, identical to the brute-force loop                                                                                                             |
| `scripts/build-pages.py`                             | rebuilds the eight pages that load the shared JS, then the hub                                                                                                                                  |
| `scripts/exact_numbers.py`                           | audits every record's grid and bend against `curve_lab/measure.py`                                                                                                                              |
| `scripts/crossing_audit.py`                          | audits every record's crossing-pair count                                                                                                                                                       |
| `scripts/operator_list.py`                           | writes `workbench/operator-list.json` from the stored records                                                                                                                                   |
| `scripts/check-saved.mjs`                            | the saved-curve buttons: seed, repair, undo, load (headless)                                                                                                                                    |
| `scripts/check-rails.mjs`                            | rails draws and the complementary controls exist (headless)                                                                                                                                     |
| `workbench/ph_math.js`, `workbench/ph_nth_panels.js` | the shared page JS, written once by `build-pages.py`; pages load them                                                                                                                           |
| `curve_lab/piece.py`                                 | `Piece`, `Trace`, multi-trace render (W01)                                                                                                                                                      |
| `curve_lab/clearance.py`                             | min-gap and crossing report; `piece_clearance()`                                                                                                                                                |
| `curve_lab/fillet.py`                                | tangent-arc fillet at a corner (`corner_fillet`)                                                                                                                                                |
| `curve_lab/junction.py`                              | `Junction`: branch + trunk + declared merge                                                                                                                                                     |
| `curve_lab/grammar.py`                               | fleur study 01 ported from the old grammar                                                                                                                                                      |
| `curve_lab/contact.py`                               | `Contact`: a declared legal touch                                                                                                                                                               |
| `curve_lab/section.py`                               | `Section`: one station across a full line                                                                                                                                                       |
| `curve_lab/bundle.py`                                | `Bundle`: the design box — full lines that must not touch                                                                                                                                       |
| `curve_lab/primal.py`                                | earth, water, air, fire: one grammar each                                                                                                                                                       |
| `curve_lab/svg.py`                                   | SVG writer; `document(..., groups=...)`                                                                                                                                                         |
| `curve_lab/presets.py`                               | bracket, ogee, petal, S-curve                                                                                                                                                                   |
| `scripts/board/`                                     | board generator + template + extractors (edit these, not `workbench/*.html`)                                                                                                                    |
| `tests/`                                             | the suite; `scripts/test.py` runs it (never count the tests by hand)                                                                                                                            |
| `app/src/content/docs/docs/review.md`                | architecture/print review — act after the current work                                                                                                                                          |
| `app/src/content/docs/docs/philosophy.md`            | the design philosophy: glyph, full line, sections, joints                                                                                                                                       |
| `goals.md`                                           | the long arc: plant-forms → ornament-forms; offsets, endings, lattice growth marks, branches                                                                                                    |
| `app/src/content/docs/docs/primal.md`                | primal ornaments (fire, water, earth, air) and their gate                                                                                                                                       |
| `docs/G3-showcase-docs.md`                           | how the G3 showcase is built; the HTML twin is generated by `scripts/g3_showcase_doc.py`                                                                                                        |
| `state/G3-FIXES-int.md`                              | the tracked figure fixes, the colour rule and their proofs                                                                                                                                      |
| `reference/principles.json`                          | principle cards: gesture, 3 numbers, not-this                                                                                                                                                   |
| `reference/`                                         | attributed reference images + manifest (measurement only)                                                                                                                                       |
| `app/src/content/docs/docs/clearance.md`             | the clearance/crossing rule and its limits                                                                                                                                                      |
| `app/src/content/docs/docs/junction.md`              | junctions: vocabulary, fillet, what comes next                                                                                                                                                  |
| `workbench/spirals/`                                 | recovered Stage II + LAC spines and their parity report                                                                                                                                         |
| `workbench/`                                         | the working pages, one generator each; these become the app's input pages                                                                                                                       |
| `pythagorean-spiral/`                                | the exact spine layer — central to the curve work, not a spike; not yet imported by the package                                                                                                 |
| `state/DESIGN-int.md`                                | settled design decisions, with the reason; read before changing a control                                                                                                                       |
| `state/PRIME-MOVER-int.md`                           | the prime mover: drive parametrics with a unit circle walked by p-triples, not by a linear t; read before designing a new family                                                                |
| `state/EXPLORATION-int.md`                           | future ideas with their first measurable step: the pendulum mobile, Gaussian transforms, tweaks as rows, rails on every curve, tails, the review, the empty cells                               |
| `book/`                                              | the book plates: manifest, PNGs, SVGs, gallery; rules in `book/README.md`                                                                                                                       |
| `workbench/plate_math.js`                            | the plate maths in JS: character rails, caps, designs                                                                                                                                           |
| `app/`                                               | the Astro app: the lab and the save endpoint; see `app/README.md`                                                                                                                               |
| `app/src/lib/stars.js`                               | the plain-Node star save; portable to Next and Hono                                                                                                                                             |
| `app/src/pages/trim/`                                | **the trim desk**: cut any curve's legs off at rational t = p/q; the list leads with the 196 curves on `/plates`, the rest follow; maths in `app/src/lib/trim-curve.ts`, save `/api/trim-curve` |
| `curve_lab/square_assembly.py`                       | the same corner rule in Python, for static proofs                                                                                                                                               |
| `founder/LOG.md`                                     | the founder's current focus, dated entries and priority tags                                                                                                                                    |
| `state/PORT-int.md`                                  | the language boundary: browser JS, Node for tests, Python where debugged                                                                                                                        |
| `state/REGRESSIONS-int.md`                           | fixed faults, each with the test that keeps it fixed                                                                                                                                            |
| `state/HANDOFF-int.md`                               | current truth                                                                                                                                                                                   |
| `state/DOT-SOLVER-int.md`                            | the dot-solver sub-focus and its image exception                                                                                                                                                |
| `next-fhandoff-int.md`                               | one action                                                                                                                                                                                      |
| `state/PLAN-int.md`                                  | the rolling queue of the next sessions; edited at every handoff                                                                                                                                 |
| `senior-dev.md`                                      | twelve working rules; read on every focus command                                                                                                                                               |
| `state/parked-focus-int.md`                          | parked directions, newest first; `/fstart <direction>` pushes, `/fstart return` pops                                                                                                            |

## Commands

Start the one server if it is not already up (this is idempotent — it says
"already serving" and exits):

```sh
.venv/bin/python scripts/serve.py            # http://127.0.0.1:8003
```

```sh
.venv/bin/python -m unittest discover tests
node --test tests/test_regressions.ts               # the fixed-bug register, ~5 s
.venv/bin/python scripts/check_asks.py               # the operator's asks are recorded and closed
.venv/bin/python scripts/said_checklist.py --write   # merge new /said/ messages into the roll
.venv/bin/python scripts/said_checklist.py           # the roll: every message a row, every done proved
.venv/bin/python scripts/check_command_log.py        # a command change with no line in mem-refl-think/LOG.md
.venv/bin/python scripts/restore_commands.py --check  # every custom slash command has its global doorway
.venv/bin/python scripts/restore_commands.py        # rewrite the doorways from the project copies
.venv/bin/python scripts/restore_commands.py --write  # regenerate state/COMMANDS-int.md
.venv/bin/python scripts/dev.py status               # what Dev would do next, one screen
.venv/bin/python scripts/dev.py next                 # choose one action, write state/DEV-NEXT-int.md
.venv/bin/python scripts/dev.py check                # every command has one home and one stub
~/bin/oc-md                                          # last reply as markdown: clipboard + ~/notes/replies/
node scripts/set_png_flag.mjs <uid> keep|ignore   # flip one curve's PNG in git, then apply the flag
npm --prefix app run check                        # astro check + eslint: the static gate
npm --prefix app run test:pages                   # the 12 pages, stars and names, in a browser
npm --prefix app run gate                         # check + the unit tests
.venv/bin/python scripts/test.py --fast           # engine, data, register: background (75 s on 2026-11-23)
.venv/bin/python scripts/test.py --slim          # engine only, ~3 s
.venv/bin/python scripts/test.py                 # commit gate: background
.venv/bin/python scripts/test.py --browser       # the gate plus the headless page checks
.venv/bin/python scripts/test.py --full          # before a push
.venv/bin/python scripts/build-pages.py          # rebuild every page that loads the shared JS
.venv/bin/python scripts/exact_numbers.py        # audit stored grid/bend; --write repairs
.venv/bin/python scripts/crossing_audit.py       # audit stored crossing counts; --write repairs
.venv/bin/python scripts/operator_list.py        # rebuild the button list from the records
node tph_tri_chain/audit_t1.mjs                  # Fig. T1: label audit, ~2 s
npm --prefix app run dev                         # the app and the book, :4321/docs (Node 24)
curl -s localhost:4321/api/health                # who is serving: node and astro versions
npm --prefix app run build                       # a production build
.venv/bin/python web/server.py                  # local, open on 127.0.0.1
node scripts/check-ph-page.mjs                  # gallery readouts in a headless browser
node scripts/plates_export.mjs                  # book plates: SVG, PNG, gallery
node scripts/real_curves.mjs                     # rebuild workbench/real-curves.json
.venv/bin/python scripts/square_frame.py         # the square/frame lab page
node --test tests/js/*.test.js                   # the browser modules' own tests
sh scripts/code_count.sh                         # the language split at handoff
cd app && npm run dev                            # the Astro lab on :4321
npm --prefix app test                            # the save endpoint tests
astro --version                                  # the global Astro 5.18.2
node scripts/board/build-board.mjs              # regenerate both board pages
.venv/bin/python scripts/g3_showcase_doc.py      # refresh the G3 showcase doc + HTML twin
.venv/bin/python scripts/g3_cubic_native.py      # the cubic-native side list
.venv/bin/python scripts/g3_gate.py              # strict / source / near-G3 tiers
.venv/bin/python scripts/ph_families.py           # PH family gallery, degree by degree
node scripts/check-web.mjs                      # when it exists: layout gate
```

Deploy is thin (~30 s):

```sh
gcloud run deploy clothoid-web --source . --region us-central1 \
  --allow-unauthenticated --memory 512Mi --cpu 1 --concurrency 2 \
  --min-instances 0 --max-instances 1 --timeout 60 --port 8080 \
  --set-env-vars HOST=0.0.0.0,CLOTHOID_RATE_PER_MIN=60,CLOTHOID_RATE_BURST=20 \
  --set-secrets CLOTHOID_TOKEN=clothoid-token:latest --quiet
```

## GitHub — run it like a normal developer

- **No internet unless the operator says so.** No fetch, no push, no `gh`, no remote
  probe. Work from the files on disk and say what you ran.
- **No CI unless the operator says so.** Do not run `gh run watch`, do not poll
  `gh run list`, do not wait for a workflow. Make the push, report it in one
  line, and leave the run alone.
- **Anything on GitHub that takes more than a minute needs approval first.**
  Say what it is and how long it takes, then wait for a yes.
- **Commit per action** when its `Proves:` line is satisfied and the suite is
  green. A finished action left uncommitted is the one thing a crash or a
  `git checkout` can destroy.
- **Push after every green block, not only at handoff.** The remote is the
  backup: a red or stale remote is worse than a local commit. If a push turns
  the `native` workflow red, fix or revert before starting the next task.
- **DeepSeek2 owns git (2026-11-19).** It commits and pushes its own work when
  `scripts/prepush.sh` is green, and reports the hash. DeepSeek1 decides what is
  work, reviews the diff and writes the handoff; it does not commit while
  DeepSeek2 is mid-job. One committer at a time, always.
- **Push `main` at every handoff.** Do not end a session with green local
  commits GitHub has not seen. Before pushing: `scripts/test.py --full` and
  `scripts/recheck.py` must pass; then `git push origin main`; then
  `gh run list -L 1` and confirm the `native` workflow is green. Leave the
  remote green — fix or revert a red build immediately.
- **Never force-push `main`.** Stage the paths the action touched.
- **The remote is `Kellytom/curve-lab` (private).** The old `clothoid-lab`
  name redirects; do not use it in links or commands.
- **Auth is the `gh` keyring.** Never print, paste or commit a token.
- **A push is not a deploy.** Cloud Run deploys stay explicit and separate.

## Guardrails

- **No Homebrew installs.** This machine's Xcode (13.2.1) is older than the
  bottles expect, so brew compiles dependencies from source — installing
  `oxipng` pulled a 30–60 minute LLVM + rust build and delivered nothing
  (2026-11-20). Install the vendor's prebuilt binary instead (GitHub releases,
  a pip wheel that ships the binary, or `python -m pip`), and say which URL or
  package was used. Brew reads are fine; only installs are banned.

- **Generated output over ~1 MB never enters git.** A built page or export
  larger than about a megabyte (showcase HTML, print plates, dense JSON) gets a
  gitignore row before it is first committed — the generator and its source are
  the record; the output is a local artefact. Small figures and the compressed
  plate set stay tracked, on the operator's say-so.

- **No complex steps, ever.** They import a length that is not a ratio (`2 + i`
  has length √5), and that length stays in every position afterwards. Use
  p-triples: `(3, 4, 5)` turns by a rational angle and keeps the length whole. The
  rule, the reason, the replacement vocabulary and the conversion recipe are in
  `state/EXACT-NUMBERS-int.md`; `scripts/check_no_imaginaries.py` fails the push
  if one gets back into the pages or their scripts.
- **A `cos` or `sin` of a general angle is a red flag, not a style choice.** It
  is irrational and leaves the integer grid for good. Use a rational point of the
  circle (a `p`-triple, or `t = tan(θ/2)` with rational `t`); if a figure was
  sampled with real trig, its caption says "sampled" and it claims no exactness.
  Reason and examples: `state/DESIGN-int.md` §Trigonometry.

- **Every reply ends with the link to click.** Put the page URL and any file the
  work produced on their own lines, plainly, so the operator can ctrl-shift-click
  them: `http://127.0.0.1:4321/prime-mover/`, `workbench/walk-curves.svg`. No
  hunting, no "it is in the repo somewhere". This is not optional.
- **Never open a page for the operator.** Do not run `open`, do not launch a tab,
  do not add a browser window. Give the link as plain text in the reply; the
  operator opens it with ctrl-shift-click when they want it. Opening a page while
  they are typing steals the focus, and repeated opens leave duplicate tabs.
- **Two specs per page: clean and problems.** Before building or changing a page,
  write `state/SPEC-<page>-int.md` — the clean description: what it is for, the
  words it owns, the layout, and the rules, each with a check that can fail. Work
  from that file, and update it in the same commit as the page; if the page and the
  clean spec disagree, the page is wrong. Every fault that page has had — the
  operator's words, what was actually wrong, the fix, and the guard — goes in
  `state/PROBLEMS-<page>-int.md`, never in the clean spec. Examples:
  `state/SPEC-prime-mover-int.md` and `state/PROBLEMS-prime-mover-int.md`.
- **No line segments; cubic Béziers at minimum.** Operator, 2026-12-18: "we do not
  do line segments here unless there is an explicit demand for line segments. we do
  at minimum cubic beziers." Every plotted curve, surface grid line, boundary,
  connector and sampled figure is a **cubic Bézier chain** (`C` commands), never a
  straight `L` segment or `<line>` / `<polyline>` element. Only an explicit operator
  request can authorise a straight line segment. When a straight connector is needed
  for a diagram, write it as a cubic Bézier whose control points lie on the line.
  Existing figures with line-segment paths are faults to rewrite, not precedents.
- **Curves, not jagged lines.** A plotted sequence is drawn as a smooth curve: join
  the exact stations with a **cubic Bézier chain** (Catmull-Rom through the points),
  never straight segments. The stations stay exact; the drawing between them is
  **approximate**, and the figure says so in its title or legend. A zigzag through
  correct points is still a wrong picture.
- **Display widths — side curves 1px, main curve 2px minimum.** Operator,
  2026-12-18: "the rules for display are 1px for the side curves and 2px for the
  main curve minimum. those look too thin." Every side/companion/outlier/grid curve
  is at least 1px and every main curve is at least 2px in the rendered display. The
  grey variety fit, when it is the only curve shown (Family 1), is the main curve
  and gets the 2px minimum. Do not let a three-column preview shrink a figure until
  its curves render below those minimums; show the figure larger instead.
- **Before a new page, read the last spec.** Open the previous page's clean spec
  and its problems file before writing the new spec. Carry forward every invariant
  that applies — exact ratios, no decoration on a reference circle, named axes, a
  figure that fits its own frame, no dead controls — and say in the new spec which
  ones are inherited. A new page starts from the last page's lessons, not from a
  blank sheet.
- **Patch a line; rewrite a structure.** String replacement is for one-line
  fixes with unique context. When a change moves code, renames a concept or
  touches several places, rewrite the file in one pass. Patching by strings is
  how `input_left()` came to return a constant, three checkboxes came to be wired
  to nothing, and comments came to describe code that had moved. Check behaviour
  (alternation, row counts, exact values), never the strings you typed.
- One task at a time, at the scope the operator set; verify, commit, stop.
- **A page carries no rules.** Its `<script>` is one import; logic lives in
  `app/src/scripts/` (linted) or `app/src/lib/` (linted and tested). A rule that
  cannot fail a command is a wish: add the check before the note.
- Never edit `docs/ornament-board.html` or `docs/fleur-studies.html` by hand.
  Change `scripts/board/build-board.mjs` or `board-template.html`, then rebuild.
- Never touch `out/play-template.svg`.
- Do not change `vendor/`; caps are baked into the app image.
- **No context budget is enforced here (2026-11-17).** The 2026-11-16 meter measured
  OpenCode while the actual pressure was Chrome holding memory, so it has been retired
  and every instruction that constrained context use is gone. The operator monitors and
  decides how long a session runs. The one rule that stays is about honesty, not memory:
  never report a narrowed result as complete — "complete" needs a diff or a test.
- **Catalogue pages are generated from the source tables**, never drawn from
  memory. Diff the page against `generators.NAMED` and `heart_forms.FORMS`
  before claiming completeness; `recheck` fails when one is missing.
- The auth token is at `~/.config/<app>/token` and in Secret Manager.
  Never print it, commit it, or put it in a URL.
- Auth is HTTP Basic on everything except `/health`; `/healthz` is intercepted
  by Google's frontend.
- Browser checks: headless Chrome on CDP port 9223, never the Review pane.
- **Images are allowed, under 450 KB and 3000 px on the long side** (raised
  2026-11-17: the old 150 KB / 1000 px was over-cautious — the failures were
  multi-thousand-pixel exports, not ordinary figures). Check with
  `sips -g pixelWidth -g pixelHeight` and `ls -l`; downscale with `sips -Z 2400`
  only when a limit is actually broken. SVG is text and has no limit.
- **Exception — the dot-solver subproject only** (`state/DOT-SOLVER-int.md`):
  images it generates may be sent back for diagnosis. The operator authorises
  it per session and runs `/fhandoff` then `/fhandon` first, so a freeze costs
  one step. Scope: only images the solver produced, only in this sub-focus.
  If the engine rejects one, say so at once and start a fresh session instead
  of retrying in place.

## Layout

- **Every page carries the same margin: half an inch on every side** (operator,
  2026-11-28: "1/2 inch margins on all html please unless i say so"), set once in
  `app/public/vendor/app-shell.css` (`main { max-width: none; margin-inline: 0;
  padding: calc(max(12px, 3.125vw) / var(--type-scale, 1)) ... }`). The box fills the
  window — no 1180 px ceiling, no centring — and the header's `A− / 100% / A+` control
  zooms the type while the width and padding are divided by the same scale, so the margin
  holds. A page does not invent its own, and a narrow inner column is a second margin.
- **A panel of large numbers scrolls, it never widens the page.** Raw tables belong at
  the foot of the page: exact numbers are evidence, not the reading order.

## Figures

- **Name the geometric object first.** Before drawing, say what the figure is — a
  circle and its centre, a congruence, a rotation, an orbit — and check it against
  `state/GEOMETRY-int.md` (Euclid I.4, I.47, III.20; reflection keeps the radius;
  two reflections make one rotation). A figure that cannot be named is not ready.

- Label every figure **inside the figure**, not only in a caption: a figure
  number or letter (for example `Fig. 1`, `Fig. C1`, `Fig. G1`), a title naming
  the curve/case, x and y axis labels, units when they matter, a legend for the
  marks (source, handles, points, rails), and the key endpoint or coordinate
  values.
- A caption is an explanation, not a substitute for axis and series labels.
- Use the full width of the figure box. Size the canvas/SVG from the data or
  grid aspect instead of leaving large side margins; a narrow drawing in a wide
  box is a layout error.
- Label integer control points with their names and coordinates, and enlarge
  the figure until those labels are legible. An integer result is not visible
  if the reader cannot read the integers.
- Legend type must stay readable at full width: at least 15px (about 11pt), which is 2pt larger than the 12px floor. Do not shrink a legend to fit; move it or wrap it.
- This applies to generated workbench SVGs, docs figures, and board panels.
  If a figure deliberately suppresses axes, it still needs a title and a legend.
- Check the rendered figure at full width before committing; labels must not
  overlap the curve or each other.
- Exports stay under 150 KB and 1000 px on the long side, so they can be looked at.

## Above the fold — measure it, do not guess

The operator's definition (2026-11-23): "above the fold" is what the reader sees before
scrolling — a height in CSS pixels at the window they use, not a breakpoint. The anchor words
and the measured numbers are in `state/FOLD-int.md`; `node scripts/fold_report.mjs <width>`
re-measures them. Do not add a `--fold` variable or a page rule for it. When an opening is too
tall, shorten or widen the opening, and say what the change cost or bought.

## Reading discipline

- **Do not grep `scripts/board/data/ornaments-full.json`.** It is 1.0 MB with a
  142 KB line; a grep hit dumps that line into the context and can force
  compaction. `.ignore` already hides it from ripgrep; plain `grep -R` does not.
  Use `rg` (which honours `.ignore`) or read it with a parser. Splitting it is
  tracked in `TODO.md` (2026-12-16).
- Probe once with a single shell call; grep to find the file, then read the
  sentence that matched. A match is not an answer: the same word often carries two
  meanings (`base files` is not `base curve`), and a hit whose word is incidental
  proves nothing. Operator, 2026-11-30: "be careful not to rely too much on
  search, but look at the meaning of the conversation or file". Do not re-read a
  file already in context.
- Prefer `git diff --stat` and targeted `sed` over whole-file reads.
- If a file is over ~200 lines, read the section the action names, not the file.
- Stop when the action is done; do not explore adjacent work.
