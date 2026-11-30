#!/usr/bin/env node
// Which of the prompt's stable inputs changed since the last run.
//
// DeepSeek's cache is a byte-level prefix match, so editing any file that is
// prepended to every request throws away the cached prefix. This records a hash of
// those files and says what moved:
//
//     node scripts/prefix_watch.mjs           # check; exits 1 when something changed
//     node scripts/prefix_watch.mjs --write   # record the current state
//
// It cannot see the date OpenCode puts in the system prompt (a miss every midnight,
// not fixable from config), and it cannot see a plugin that rewrites the prompt per
// turn. It covers the causes you control: AGENTS.md, instructions, agent and command
// files, and the OpenCode config.
//
// A miss is not a fault on its own. It is a cost: the next request re-reads the whole
// conversation at the miss price. Run this when `session_usage.mjs` reports a cache
// share below 90%.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const HOME = homedir();
const RECORD = join(ROOT, "state", "cache-prefix.json");

function expand(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((name) => name.endsWith(".md") || name.endsWith(".jsonc") || name.endsWith(".json"))
    .map((name) => join(directory, name));
}

const FILES = [
  join(ROOT, "AGENTS.md"),
  join(HOME, "AGENTS.md"),
  join(HOME, ".config", "opencode", "opencode.jsonc"),
  join(HOME, ".config", "opencode", "AGENTS.md"),
  join(ROOT, "opencode.jsonc"),
  join(ROOT, "opencode.json"),
  join(ROOT, ".opencode", "opencode.jsonc"),
  ...expand(join(ROOT, ".opencode", "commands")),
  ...expand(join(ROOT, ".opencode", "agents")),
  ...expand(join(HOME, ".config", "opencode", "commands")),
  ...expand(join(HOME, ".config", "opencode", "agents")),
  ...expand(join(HOME, ".config", "opencode", "instructions")),
];

function fingerprint() {
  const seen = {};
  for (const path of FILES) {
    if (!existsSync(path)) continue;
    const bytes = readFileSync(path);
    seen[path] = {
      hash: createHash("sha256").update(bytes).digest("hex").slice(0, 16),
      bytes: bytes.length,
    };
  }
  return seen;
}

const current = fingerprint();
const write = process.argv.includes("--write");

if (write) {
  mkdirSync(dirname(RECORD), { recursive: true });
  writeFileSync(
    RECORD,
    JSON.stringify({ recorded: new Date().toISOString(), files: current }, null, 2) + "\n",
  );
  console.log(`recorded ${Object.keys(current).length} files in ${RECORD.replace(ROOT + "/", "")}`);
  process.exit(0);
}

if (!existsSync(RECORD)) {
  console.log("no record yet: run `node scripts/prefix_watch.mjs --write`");
  process.exit(1);
}

const previous = JSON.parse(readFileSync(RECORD, "utf8"));
const before = previous.files || {};
const changes = [];

for (const [path, now] of Object.entries(current)) {
  const old = before[path];
  const name = path.replace(HOME, "~");
  if (!old) changes.push(`added   ${name}`);
  else if (old.hash !== now.hash) changes.push(`changed ${name} (${old.bytes} -> ${now.bytes} bytes)`);
}
for (const path of Object.keys(before)) {
  if (!current[path]) changes.push(`removed ${path.replace(HOME, "~")}`);
}

if (!changes.length) {
  console.log(`ok: ${Object.keys(current).length} prefix inputs unchanged since ${previous.recorded}`);
  process.exit(0);
}

console.log(`prefix changed since ${previous.recorded}:`);
for (const change of changes) console.log(`  ${change}`);
console.log("each change costs one cache miss on the next turn; run --write to accept it");
process.exit(1);
