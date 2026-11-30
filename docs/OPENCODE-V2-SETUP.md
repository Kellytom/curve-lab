# OpenCode V2 — what was wrong, what changed, and what it costs

Written 2026-11-30, after the V1 → V2 upgrade on this machine (V2.4.3).
Every number here was printed by a command named beside it. Nothing is recalled.

## The fault the operator saw

"I opened `opencode` and it shows sidechat, and sidechat opened DeepSeek1."

Two windows, the wrong way round. The cause was one V1 habit that V2 changed.

**V1 ignored `default_agent`.** Register row 77 records that: the shared service
stamped `build` on every new session and the value in `sidechat.json` was never
read.

**V2 reads it — and it reads every `.json` in `~/.config/opencode/` as a config
document**, not only `opencode.jsonc`. So `sidechat.json`, sitting in that
folder, set `default_agent: "sidechat"` for *every* client, including a plain
`opencode`. Proof, with no environment variables set:

```sh
opencode debug config | grep default_agent
# 468:      "default_agent": "build",     ← opencode.jsonc
# 523:      "default_agent": "sidechat",  ← sidechat.json, auto-loaded
```

Two smaller faults came with it:

- `sidechat.json` used the V1 key `"agent": { "sidechat": { "variant": "high" } }`.
  V2 reads that as `agents.sidechat = {}`, so the **high variant was silently
  dropped**: the resolved sidechat agent reported `variant: None` while build
  reported `high`.
- `OPENCODE_CONFIG` is ignored by V2. A config file named through it never
  appears in `debug config` (checked with a throwaway file). Both launchers
  exported it, so the launchers looked right while the setting came from the
  stray file in the shared folder.

## What changed

| File | Change | Why |
|---|---|---|
| `~/.config/opencode/profiles/sidechat.json` | the old `sidechat.json` moved here (folder not scanned) | a profile in the config root set the default agent for every client |
| `~/.config/opencode/agents/sidechat.md` | `model: opencode-go/deepseek-v4.1-flash#high` | the V1 `variant` key was dropped; the variant belongs in the model string |
| `~/bin/sidechat` | `OPENCODE_CONFIG` export removed | V2 ignores it; it only hid the real source |
| `Side Chat.app/Contents/MacOS/run` | same export removed, comments corrected | same |
| `Side Chat.app` | re-signed ad hoc (`codesign --force --deep --sign -`) | editing a file inside the bundle breaks the signature |
| `~/.config/opencode/opencode.jsonc` | `small_model` → `agents.title.model: opencode/big-pickle` | `small_model` is deprecated in the V2 schema |
| `~/.config/opencode/opencode.jsonc` | `compaction` block and `agents.compaction.model` added | those settings lived in the sidechat profile, which both sessions used; the move would have lost them |
| `.opencode/commands/f*.md` | `agent: build` in the frontmatter | the command names the agent it runs as, whichever window types it |
| `.opencode/commands/s*.md` | `agent: sidechat` | same |
| `~/.config/opencode/{package.json,package-lock.json,node_modules}` | deleted | pinned `@opencode-ai/plugin@1.18.31`, the V1 plugin API, which V2 does not run; nothing loaded it |

Backups of every file edited outside the repository are in
`~/.config/opencode/backups/2026-11-30-agent-fix/`.

## How to check it

```sh
opencode debug config | grep -c default_agent   # 1, and it is build
opencode debug agents                            # sidechat … high; title … big-pickle
node --test tests/test_regressions.ts            # 38 pass, 0 fail
codesign --verify --verbose=1 "$HOME/Applications/Side Chat.app"
```

A new plain `opencode` now creates a `build` session. The Side Chat icon and
`~/bin/sidechat` create a `sidechat` session by naming the agent when the
session is made. Do not pass `--continue` to resume the old window: it resumes
a session stored as sidechat.

## What the upgrade means for speed and cost

The settings that matter were already in place; the upgrade changed one thing
that does — the stray profile no longer leaks into both sessions.

- **The 200k input cap is the main brake.** `deepseek-v4.1-flash` has a 1M
  window and the config caps input at 200,000 tokens, so compaction starts
  early. The main session before the upgrade had spent **1,672,323 input
  tokens** with **58,428,544 cache-read tokens** (`opencode api get
  /api/session`, 2026-11-30).
- **Every `opencode run` pays about 17,000 input tokens before the message.**
  A throwaway run of `ok` billed 16,992 input tokens (`step_finish` in
  `--format json`). Batch questions; use a script for repeats.
- **`tool_output`** is already tight: 800 lines, 24,576 bytes per tool result.
- **The title agent** is `opencode/big-pickle` — the cheap model, doing the
  small work.
- **Compaction** keeps the last 24,000 tokens and starts at 20 % of the cap,
  with `deepseek-v4-pro` doing the summary.
- **Unverified:** running the sidechat at plain effort instead of `#high` would
  cut reasoning tokens, but the size of the saving on real work has not been
  measured. It is not claimed here.

## What is still V1 in writing, not in behaviour

- `state/HANDOFF-int.md` near line 4330 says the sidechat `default_agent` "is
  not the lever". In V2 it is the lever. DeepSeek1's file; the correction is in
  `archive/notes/side-to-deep.md`.
- `state/REGRESSIONS-int.md` row 77 and `state/ASKS-int.md` row 17 now carry a
  dated amendment at the foot saying the same.
- `state/SCmemory-int.md` line 50 said `opencode run` ignores an agent's model
  line. V2 added `--agent`; the printed line names agent and model
  (`> sidechat · deepseek-v4.1-flash`, 2026-11-30). Whether the agent file's own
  `model:` is honoured is still unverified.

## A rule for the next session

**Do not put a second config file in `~/.config/opencode/`.** V2 loads every
`.json` there for every client. A profile lives in `profiles/`, and the agent is
named on the session when it is created.
