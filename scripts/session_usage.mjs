#!/usr/bin/env node
// What the current session actually cost, and how much of the input came from the cache.
//
//     node scripts/session_usage.mjs                 the session in $OPENCODE_SESSION_ID
//     node scripts/session_usage.mjs ses_abc         one session by id
//     node scripts/session_usage.mjs --all           the ten most expensive sessions here
//
// The gateway reports `cost: 0`, so the money is estimated from the token counts at
// DeepSeek's published list prices (2026-11-25). Off-peak is half of peak; cache hits
// on flash are 2% of a miss. The estimate is a floor for budget thinking, not an invoice.
//
// Two warnings, both about the same fault: a cache-hit share under 90% means the
// prefix changed (edit AGENTS.md, a command, the tool set, or the model), and more
// than 150k uncached input tokens means the session is in the "reset before
// compaction" zone.

import { execFileSync } from "node:child_process";

const PRICES = {
  flash: { input: 0.15, hit: 0.003, output: 0.6 },
  pro: { input: 0.66, hit: 0.022, output: 1.98 },
};

const ROUTE = (model) => (String(model).includes("pro") ? PRICES.pro : PRICES.flash);

function api(path) {
  const out = execFileSync("opencode", ["api", "get", path], { encoding: "utf8" });
  return JSON.parse(out).data;
}

function money(tokens, model) {
  const p = ROUTE(model);
  const miss = tokens.input * p.input;
  const hit = (tokens.cache?.read || 0) * p.hit;
  const out = (tokens.output + (tokens.reasoning || 0)) * p.output;
  return { miss: miss / 1e6, hit: hit / 1e6, out: out / 1e6, total: (miss + hit + out) / 1e6 };
}

function line(tokens) {
  const hitShare = (100 * (tokens.cache?.read || 0)) / Math.max(1, tokens.input + (tokens.cache?.read || 0));
  return (
    `input ${tokens.input.toLocaleString("en-US")}  cache read ${(tokens.cache?.read || 0).toLocaleString("en-US")}` +
    `  output ${tokens.output.toLocaleString("en-US")}  reasoning ${(tokens.reasoning || 0).toLocaleString("en-US")}` +
    `\n  cache hit share ${hitShare.toFixed(1)}%`
  );
}

function lastPrompt(id) {
  // The newest assistant turn's input + cache read is the prompt this session is
  // actually sending. Cumulative `tokens.input` is spend, not context size.
  const messages = api(`/api/session/${id}/message`);
  const turns = messages.filter((m) => m && m.tokens && m.type === "assistant");
  if (!turns.length) return 0;
  const t = turns[turns.length - 1].tokens;
  return t.input + (t.cache?.read || 0);
}

function report(session) {
  const model = `${session.model?.providerID}/${session.model?.id}${session.model?.variant ? "#" + session.model.variant : ""}`;
  const est = money(session.tokens, model);
  const prompt = lastPrompt(session.id);
  const lines = [
    `${session.id}  ${model}  ${session.outcome || ""}`,
    `  ${line(session.tokens)}`,
    `  context now ${prompt.toLocaleString("en-US")} tokens (last turn's prompt)`,
    `  estimate, off-peak: $${est.total.toFixed(4)}  (miss $${est.miss.toFixed(4)},` +
      ` hit $${est.hit.toFixed(4)}, output $${est.out.toFixed(4)}); peak $${(est.total * 2).toFixed(4)}`,
  ];
  const hitShare =
    (session.tokens.cache?.read || 0) / Math.max(1, session.tokens.input + (session.tokens.cache?.read || 0));
  if (hitShare < 0.9) {
    lines.push(
      "  WARN cache hit share below 90%: something changed the prefix; run `node scripts/prefix_watch.mjs`",
    );
  }
  if (prompt > 150000) {
    lines.push("  WARN the prompt is over 150k: run /shandoff and /new before compaction resets it for you");
  }
  return lines.join("\n");
}

const argv = process.argv.slice(2);
if (argv.includes("--all")) {
  const sessions = api("/api/session");
  const rows = sessions
    .map((s) => ({ s, est: money(s.tokens, `${s.model?.id}`) }))
    .sort((a, b) => b.est.total - a.est.total)
    .slice(0, 10);
  for (const { s, est } of rows) {
    const share =
      (100 * (s.tokens.cache?.read || 0)) / Math.max(1, s.tokens.input + (s.tokens.cache?.read || 0));
    console.log(
      `${est.total.toFixed(4).padStart(9)}  ${share.toFixed(1).padStart(5)}%  ${s.id}  ${s.title || ""}`,
    );
  }
  console.log("dollars are off-peak list-price estimates, not the gateway invoice");
} else {
  const id = argv[0] || process.env.OPENCODE_SESSION_ID;
  if (!id) {
    console.error("no session id: set OPENCODE_SESSION_ID or pass one");
    process.exit(2);
  }
  console.log(report(api(`/api/session/${id}`)));
}
