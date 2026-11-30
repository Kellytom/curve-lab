#!/usr/bin/env node
// The sidechat's memory has to be as new as the work, and the pointer has to be current.
//
//     node scripts/sc_memory_check.mjs            # the memory, as a person would read it
//     node scripts/sc_memory_check.mjs --dirty    # also refuse uncommitted work on the s paths
//
// Exit 0 prints `ok` and the numbers it read. Exit 1 prints one `FAIL` line per fault.
//
// The five rules, each of which can fail:
//
// 1. The pointer exists, is not empty, carries a `Proves:` line, and is at most 24 lines.
// 2. The handoff is at most 120 lines (its own spec: "keep it under 120 lines").
// 3. The pointer is not older than the handoff. A handoff that moves and a pointer that
//    does not is how a session starts work that is already done.
// 4. Every file named in the pointer was last changed no later than the handoff's
//    `Verified:` (or `Written`) date. That is the rule that catches "gesture() is next"
//    after gesture() landed.
// 5. Every short commit hash written in either file names a real commit.
//
// `--dirty` adds rule 6: `git status` is clean on the pointer's files and the s files.
//
// The day it first ran, 2026-11-30, rules 3 and 4 failed: the pointer said 2026-11-29 and
// asked for `gesture(control)`, which had landed in c36ba7aa the next day.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const POINTER = 'next-shandoff-int.md';
export const HANDOFF = 'state/SC-HANDOFF-int.md';
export const S_FILES = [
  POINTER,
  HANDOFF,
  'state/SCToDo-int.md',
  'state/SCmemory-int.md',
  'state/SC-READING-int.md',
];
export const LIMITS = { pointerLines: 24, handoffLines: 120 };

const FILE_TOKEN = /(?:^|[\s`"'(=])((?:\.{0,2}\/)?[\w.-]+\/[\w./-]+\.(?:ts|tsx|mjs|js|md|json|py|html))(?=[\s`"'),.;:]|$)/g;
const HASH_TOKEN = /`([0-9a-f]{7,40})`|\b(?:commit|commits)\s+([0-9a-f]{7,40})\b/g;

function git(root, args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function hasCommit(root, hash) {
  try {
    execFileSync('git', ['cat-file', '-e', `${hash}^{commit}`], { cwd: root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function read(root, relative) {
  const path = resolve(root, relative);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

export function namedFiles(text, root) {
  const found = new Set();
  for (const match of text.matchAll(FILE_TOKEN)) {
    const relative = match[1].replace(/^\.\//, '');
    if (existsSync(resolve(root, relative))) found.add(relative);
  }
  return [...found].sort();
}

export function namedHashes(text) {
  const found = new Set();
  for (const match of text.matchAll(HASH_TOKEN)) {
    found.add(match[1] || match[2]);
  }
  return [...found].sort();
}

export function handoffDate(text) {
  const verified = text.match(/^Verified: (\d{4}-\d{2}-\d{2})/m);
  if (verified) return verified[1];
  const written = text.match(/Written (\d{4}-\d{2}-\d{2})/);
  return written ? written[1] : '';
}

function lastChanged(root, relative) {
  return git(root, ['log', '-1', '--format=%cs', '--', relative]);
}

export function checkMemory({ root, dirty = false }) {
  const problems = [];
  const info = [];
  const pointer = read(root, POINTER);
  const handoff = read(root, HANDOFF);

  if (!pointer.trim()) {
    problems.push(`${POINTER} is missing or empty`);
  } else {
    const lines = pointer.trimEnd().split('\n').length;
    info.push(`pointer ${lines} lines, last commit ${lastChanged(root, POINTER) || 'none'}`);
    if (lines > LIMITS.pointerLines) {
      problems.push(`${POINTER} is ${lines} lines; the limit is ${LIMITS.pointerLines}`);
    }
    if (!/^Proves:/m.test(pointer)) {
      problems.push(`${POINTER} has no Proves: line, so its row cannot be closed`);
    }
  }

  if (!handoff.trim()) {
    problems.push(`${HANDOFF} is missing or empty`);
  } else {
    const lines = handoff.trimEnd().split('\n').length;
    info.push(`handoff ${lines} lines, last commit ${lastChanged(root, HANDOFF) || 'none'}`);
    if (lines > LIMITS.handoffLines) {
      problems.push(`${HANDOFF} is ${lines} lines; the limit is ${LIMITS.handoffLines}`);
    }
  }

  const pointerCommit = lastChanged(root, POINTER);
  const handoffCommit = lastChanged(root, HANDOFF);
  if (pointerCommit && handoffCommit && pointerCommit < handoffCommit) {
    problems.push(
      `${POINTER} (${pointerCommit}) is older than ${HANDOFF} (${handoffCommit}): rewrite the pointer`,
    );
  }

  const verified = handoffDate(handoff);
  if (!verified) {
    problems.push(`${HANDOFF} has no 'Verified: YYYY-MM-DD' or 'Written YYYY-MM-DD' date`);
  } else {
    info.push(`handoff verified ${verified}`);
    for (const relative of namedFiles(pointer, root)) {
      if (S_FILES.includes(relative)) continue;
      const changed = lastChanged(root, relative);
      if (changed && changed > verified) {
        problems.push(`${relative} changed ${changed}, after the handoff's ${verified}: the row may be done`);
      }
    }
  }

  const hashes = [...new Set([...namedHashes(pointer), ...namedHashes(handoff)])];
  const missing = hashes.filter((hash) => !hasCommit(root, hash));
  const exists = hashes.length - missing.length;
  info.push(`commits named: ${hashes.length}, of which ${exists} exist`);
  for (const hash of missing) {
    problems.push(`commit ${hash} is named but does not exist`);
  }

  if (dirty) {
    const paths = [...new Set([...S_FILES, ...namedFiles(pointer, root)])];
    const status = git(root, ['status', '--porcelain', '--', ...paths]);
    info.push(`clean check: ${paths.length} paths`);
    if (status) {
      const files = status.split('\n').map((line) => line.trim()).join(', ');
      problems.push(`uncommitted work on the s paths: ${files}`);
    }
  }

  return { ok: problems.length === 0, problems, info };
}

function main(argv) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const result = checkMemory({ root, dirty: argv.includes('--dirty') });
  for (const line of result.info) console.log(`  ${line}`);
  if (result.ok) {
    console.log('ok: the sidechat memory is current');
    return 0;
  }
  for (const line of result.problems) console.log(`FAIL ${line}`);
  console.log('fix the pointer and handoff, then run this again');
  return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
