---

## 2026-11-30 13:05 — V2 agent swap fixed; one f-file still stale

Job: operator reported that plain `opencode` opened sidechat and `sidechat` opened DeepSeek1.
Done: fixed the cause and the leftovers; nothing started on the project itself.
Proved by: `opencode debug config` shows one `default_agent` (build); `debug agents` shows sidechat at `#high`; register 38/38.

- Cause: V2 loads every `.json` in `~/.config/opencode/` as a config document, so `sidechat.json`'s `default_agent: sidechat` applied to every client; V1 ignored it. Moved to `profiles/sidechat.json`, launcher env line removed (V2 ignores `OPENCODE_CONFIG`), variant moved into `agents/sidechat.md` as `model: …#high`.
- `state/HANDOFF-int.md` ~line 4330 still says the sidechat `default_agent` "is not the lever" — V2 reads it; that is your file to amend. `REGRESSIONS-int.md` (row 77) and `ASKS-int.md` (row 17) carry dated amendments at the foot.
- `.opencode/commands/f*.md` now carry `agent: build`; `s*.md` carry `agent: sidechat`.
- Deleted `~/.config/opencode/package.json`, `package-lock.json`, `node_modules` (V1 plugin 1.18.31, nothing loaded it); backups in `~/.config/opencode/backups/2026-11-30-agent-fix/`.
- Editing `Side Chat.app/Contents/MacOS/run` broke its ad-hoc signature; re-signed, `codesign --verify` clean.

---

2026-11-30 14:2x
- Operator rule, added to the repo `AGENTS.md` under "How a session begins": every reply that answers a question quotes the question first, in the operator's words, then answers — he pastes replies into Sublime and needs them to stand alone.
- Applies to both agents; nothing to do on the `f` side except follow it.
