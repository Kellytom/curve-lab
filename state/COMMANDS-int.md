# COMMANDS — every custom slash command, and how to get it back

Written by `scripts/restore_commands.py --write`; do not hand-edit. It lists a
command only when its file exists, so every row here had a body when the file was
written.

## The rule

A slash command is a markdown file in two places, and they are not equal:

- **`.opencode/commands/<name>.md`** — the project copy, tracked by git. This is
  the truth: every version is in the history, so a bad edit or a deletion can be
  undone with `git checkout`.
- **`~/.config/opencode/commands/<name>.md`** — the global doorway, outside git.
  It exists so a session that starts outside this repository can still run the
  command. It is a byte copy of the project file and has no history of its own.

A doorway deleted from disk is gone; that is the loss this register is for.

## The commands

| command | what it does | project file | global doorway | process lives in |
| --- | --- | --- | --- | --- |
| `/dev` | Run one Dev loop — recall, reason, choose the next action, then record what it taught | `.opencode/commands/dev.md` | `~/.config/opencode/commands/dev.md` | `dev/commands/dev.md` |
| `/dsaid` | The sidechat's recent messages — you to DeepSeek2, and DeepSeek2's replies | `.opencode/commands/dsaid.md` | `~/.config/opencode/commands/dsaid.md` | this file |
| `/fhandoff` | Focused handoff — square the record fast, then write next-fhandoff-int.md with one action | `.opencode/commands/fhandoff.md` | `~/.config/opencode/commands/fhandoff.md` | this file |
| `/fhandon` | Focused handon — read next-fhandoff-int.md and carry out its one action | `.opencode/commands/fhandon.md` | `~/.config/opencode/commands/fhandon.md` | this file |
| `/focus` | Move this session to curve-lab and surface its focused work | `.opencode/commands/focus.md` | `~/.config/opencode/commands/focus.md` | this file |
| `/fstart` | Focused start — park the pending /fhandon direction, take the operator's direction, then run the /fhandon steps | `.opencode/commands/fstart.md` | `~/.config/opencode/commands/fstart.md` | this file |
| `/ltreflect` | Survey the whole project's memory — find what is thin, close three gaps, commit | `.opencode/commands/ltreflect.md` | `~/.config/opencode/commands/ltreflect.md` | `dev/commands/ltreflect.md` |
| `/mail` | Read the DeepSeek1 / DeepSeek2 mailbox and take the newest job | `.opencode/commands/mail.md` | `~/.config/opencode/commands/mail.md` | this file |
| `/md` | Copy the last reply as markdown — clipboard and a file, for pasting into Sublime | `.opencode/commands/md.md` | `~/.config/opencode/commands/md.md` | `dev/commands/md.md` |
| `/memory` | Recall what curve-lab remembers — read-only, cited, from files not conversation | `.opencode/commands/memory.md` | `~/.config/opencode/commands/memory.md` | `dev/commands/memory.md` |
| `/morsel` | Do the next unchecked item in docs/BACKLOG-int.md | `.opencode/commands/morsel.md` | `~/.config/opencode/commands/morsel.md` | this file |
| `/ponder` | Ponder one question until the solution is clear — memory, think, sharpen, reflect, round by round | `.opencode/commands/ponder.md` | `~/.config/opencode/commands/ponder.md` | `dev/commands/ponder.md` |
| `/precompact` | Write the in-flight state to a file, then compact safely | `.opencode/commands/precompact.md` | `~/.config/opencode/commands/precompact.md` | this file |
| `/quick` | Quick answer at low reasoning effort, in a background child session | `.opencode/commands/quick.md` | `~/.config/opencode/commands/quick.md` | this file |
| `/reflect` | Improve the memory from this session — write its facts into the base files, close gaps, commit | `.opencode/commands/reflect.md` | `~/.config/opencode/commands/reflect.md` | `dev/commands/reflect.md` |
| `/said` | Your recent messages, newest first, exactly as said — ready to paste into a new chat | `.opencode/commands/said.md` | `~/.config/opencode/commands/said.md` | this file |
| `/sfocus` | Focus the sidechat on curve-lab, and surface its own work state | `.opencode/commands/sfocus.md` | `~/.config/opencode/commands/sfocus.md` | this file |
| `/shandoff` | Write the sidechat's handoff before a reset — what exists, what is next | `.opencode/commands/shandoff.md` | `~/.config/opencode/commands/shandoff.md` | this file |
| `/shandon` | Sidechat handon — read next-shandoff-int.md and carry out its one action | `.opencode/commands/shandon.md` | `~/.config/opencode/commands/shandon.md` | this file |
| `/sharpen` | Name an area to sharpen — Dev measures it, improves it, and proves the gain | `.opencode/commands/sharpen.md` | `~/.config/opencode/commands/sharpen.md` | `dev/commands/sharpen.md` |
| `/think` | Think with the memory — take the project's open problems and propose solutions | `.opencode/commands/think.md` | `~/.config/opencode/commands/think.md` | `dev/commands/think.md` |

## Restoring

    python3 scripts/restore_commands.py            # rewrite every doorway from the project
    python3 scripts/restore_commands.py --check    # prove each doorway matches
    python3 scripts/restore_commands.py --write    # regenerate this file

- **A doorway is missing or wrong.** Run the restore above. The project copy is
  the source, so nothing is typed again.
- **A project file is missing.** Recover it from git:
  `git log --diff-filter=D -- '*.opencode/commands/<name>.md'`, then
  `git checkout <commit>^ -- .opencode/commands/<name>.md`. Then restore.
- **A project file was edited wrongly.** `git log -p -- .opencode/commands/<name>.md`.

## What has gone missing, and why

- **2026-11-30.** Four commands (`memory`, `reflect`, `think`, `ltreflect`) were
  moved from `.opencode/commands/` to `dev/commands/` in commit `b209486b`, a
  commit labelled `data: sync`. The sync script ran a plain `git commit`, which
  takes the whole index — including a rename an agent had staged. The sync script
  now commits with `--only` and its named paths (`scripts/sync-data.sh`).
- **2026-11-29.** `/fhandon` was lost and remade. Its file is tracked, so the loss
  was on disk, not in git; the same doorway copy now protects it.

## Global-only commands

- `/chrome` — /Users/thomaskelly/.config/opencode/commands/chrome.md

These have no project copy, so they are the ones with no history. Any that matter
belong in `.opencode/commands/` too.
