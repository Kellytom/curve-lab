# The cache is the bill — what we changed, and what to keep doing

DeepSeek prices three things: uncached input, cache-hit input, and output (thinking
tokens count as output). A cache hit is a small fraction of a miss, so almost every
dollar is decided by whether the conversation's prefix matched the provider's cache.
This page records what was changed on 2026-11-30 to keep it matching, the two commands
that show the numbers, and the four causes no setting can fix.

## 1. What is in place now

- **`warming` is on** in `~/.config/opencode/opencode.jsonc`: a no-op request at 90% of
  the cache TTL keeps the prefix alive through short pauses, and stops 30 minutes after
  the last real turn. It costs real requests at the hit price; it is worth it because
  `opencode-go` keeps a cache for minutes, not hours.
- **Subagents run on the cheap model.** `explore` is pinned to
  `opencode-go/deepseek-v4.1-flash#low` and `general` to
  `opencode-go/deepseek-v4.1-flash`, so a child session does not inherit `#high` from
  the build agent. A child starts uncached, so its model choice is a full-price read.
- **`/quick`** (`.opencode/commands/quick.md`) answers in a background child at
  `#low`, shared by both agents.
- **A per-turn output cap** (`tool_output`: 800 lines / 24 KiB) and a 200k input cap
  with 24k of kept tail were already in the config; they stay.

## 2. The two commands

```sh
node scripts/session_usage.mjs          # this session: hit share, context size, estimate
node scripts/session_usage.mjs --all    # the ten most expensive sessions
node scripts/prefix_watch.mjs           # what changed in the prefix since the last run
node scripts/prefix_watch.mjs --write   # accept the change
```

`session_usage.mjs` reads the local service API. It prints the cumulative tokens, the
**context size of the last turn** (the prompt actually being sent), the cache-hit share,
and an estimate at list prices — off-peak and peak. The gateway reports `cost: 0`, so
the dollars are an estimate, labelled as one.

`prefix_watch.mjs` hashes the files that head every request: both `AGENTS.md` files,
`instructions/`, `agents/`, `commands/`, and `opencode.jsonc`. It exits 1 and names the
file when one changed, because every such edit costs one miss on the next turn.

## 3. The rules, in the order that matters

1. **Do not edit `AGENTS.md`, an agent, a command, or the config mid-session** unless
   the edit is the work. If it is the work, accept the miss and record it with
   `prefix_watch.mjs --write`.
2. **Reset before compaction.** Compaction is a full-context request, and its summary
   becomes a new prefix, so the cache is rebuilt at the miss price. `/shandoff` writes
   a 120-line pointer; `/new` plus `/sfocus` costs a few thousand input tokens and
   caches immediately. The usage command warns above 150k; the config compacts at 80%
   of its 200k cap.
3. **One model per session.** Caches are per model; a variant change can miss too
   (opencode #63935). Choose the gear at `/new`, not mid-flow.
4. **Switch tools off when unused.** Every tool definition is in the prefix, and
   toggling one changes it. Three MCP servers are configured (Chrome DevTools,
   Cloudflare, context7); a session that uses none of them still pays their
   definitions.
5. **Do not resume a cold session.** A cache lives hours to days at DeepSeek, minutes
   at the gateway; a session resumed after a long gap pays a full miss.

## 4. What no setting fixes

- **The date in the system prompt.** It changes at midnight, so the first turn after
  midnight is a miss. Known upstream (opencode #29672); not configurable in V2.
- **A plugin that appends per-turn text.** #58175 measured 97.7% → 14.6% from one such
  note. We run none; keep it that way.
- **The provider's own behaviour.** Usage misses happen; the numbers, not the theory,
  say whether the setup is good.

## 5. How to read the number

Cache-hit share is the one figure worth watching. A 95% share against 98% on a session
that reads 1M tokens is the difference between paying for 50k and 20k uncached tokens.
Below 90%, run `prefix_watch.mjs` before blaming the provider.

## 6. The numbers

<!-- prices:start -->

| model | miss, off-peak | hit, off-peak | output, off-peak | miss, peak | hit, peak | output, peak |
|---|---|---|---|---|---|---|
| `flash` | 0.15 | 0.003 | 0.6 | 0.3 | 0.006 | 1.2 |
| `v4-pro` | 0.66 | 0.022 | 1.98 | 1.32 | 0.044 | 3.96 |

A cache hit on flash costs 2% of a miss, so the multiplier between them is 50x. 35 of the week's 168 hours are peak, so 79.2% of the week bills at half. `v4-pro` is 4.4x the uncached input price and 3.3x the output price of `flash`. There is no cache-write fee and no batch discount.
<!-- prices:end -->

The table is computed by `scripts/cache_practice_doc.py` from one set of list prices
and the published peak windows, and the twin `docs/cache-practice.html`
(`/cache-practice.html` when served) is rendered from this file. `--check` fails when
either is stale.
