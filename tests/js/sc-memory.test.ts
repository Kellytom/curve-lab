// The sidechat's memory guard: a pointer that goes stale must fail a command, not be
// noticed a session later.
//
// The fault (2026-11-30): `next-shandoff-int.md` was committed 2026-11-29 and still
// asked for `gesture(control)`, which had landed in c36ba7aa on 2026-11-30. Nothing
// failed, so the next session would have redone it. The fixtures below prove each rule
// can fail; the last test runs the same rules on this repository.

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { checkMemory, LIMITS } from "../../scripts/sc_memory_check.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const POINTER_TEXT = [
  "```text",
  "Read state/SC-HANDOFF-int.md, then do the row.",
  "Proves: node --test tests/js/sc-memory.test.ts",
  "```",
  "",
].join("\n");

function repo(): string {
  const dir = mkdtempSync(join(tmpdir(), "sc-memory-"));
  mkdirSync(join(dir, "state"), { recursive: true });
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Test");
  return dir;
}

function commit(dir: string, date: string): void {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
  git("add", "-A");
  execFileSync("git", ["commit", "-q", "-m", `at ${date}`], {
    cwd: dir,
    env: { ...process.env, GIT_AUTHOR_DATE: `${date}T12:00:00Z`, GIT_COMMITTER_DATE: `${date}T12:00:00Z` },
  });
}

function write(dir: string, relative: string, text: string): void {
  writeFileSync(join(dir, relative), text);
}

function handoff(verified: string): string {
  return `# SC-HANDOFF-int\n\nVerified: ${verified}\n\n## 1. Where the work stands\n\n1. Nothing yet.\n`;
}

test("a current pointer and handoff pass", () => {
  const dir = repo();
  write(dir, "state/SC-HANDOFF-int.md", handoff("2026-01-02"));
  write(dir, "next-shandoff-int.md", POINTER_TEXT);
  commit(dir, "2026-01-02");
  const result = checkMemory({ root: dir });
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  rmSync(dir, { recursive: true, force: true });
});

test("a pointer older than the handoff fails", () => {
  const dir = repo();
  write(dir, "state/SC-HANDOFF-int.md", handoff("2026-01-01"));
  write(dir, "next-shandoff-int.md", POINTER_TEXT);
  commit(dir, "2026-01-01");
  write(dir, "state/SC-HANDOFF-int.md", handoff("2026-01-02"));
  commit(dir, "2026-01-02");
  const result = checkMemory({ root: dir });
  assert.ok(!result.ok);
  assert.ok(result.problems.some((p: string) => p.includes("older than")), result.problems.join("; "));
  rmSync(dir, { recursive: true, force: true });
});

test("a file named in the pointer that changed after the handoff date fails", () => {
  const dir = repo();
  mkdirSync(join(dir, "lib"), { recursive: true });
  write(dir, "lib/thing.ts", "export const one = 1;\n");
  write(dir, "state/SC-HANDOFF-int.md", handoff("2026-01-01"));
  write(dir, "next-shandoff-int.md", POINTER_TEXT + "\nChange `lib/thing.ts`.\n");
  commit(dir, "2026-01-01");
  write(dir, "lib/thing.ts", "export const two = 2;\n");
  commit(dir, "2026-01-03");
  const result = checkMemory({ root: dir });
  assert.ok(!result.ok);
  assert.ok(result.problems.some((p: string) => p.includes("lib/thing.ts")), result.problems.join("; "));
  rmSync(dir, { recursive: true, force: true });
});

test("a commit named in the pointer that does not exist fails", () => {
  const dir = repo();
  write(dir, "state/SC-HANDOFF-int.md", handoff("2026-01-01"));
  write(dir, "next-shandoff-int.md", POINTER_TEXT + "\nLanded in `deadbeef`.\n");
  commit(dir, "2026-01-01");
  const result = checkMemory({ root: dir });
  assert.ok(!result.ok);
  assert.ok(result.problems.some((p: string) => p.includes("deadbeef")), result.problems.join("; "));
  rmSync(dir, { recursive: true, force: true });
});

test("an over-long handoff fails its own 120-line limit", () => {
  const dir = repo();
  const long = handoff("2026-01-01") + "\n" + "line\n".repeat(LIMITS.handoffLines);
  write(dir, "state/SC-HANDOFF-int.md", long);
  write(dir, "next-shandoff-int.md", POINTER_TEXT);
  commit(dir, "2026-01-01");
  const result = checkMemory({ root: dir });
  assert.ok(!result.ok);
  assert.ok(result.problems.some((p: string) => p.includes("limit is")), result.problems.join("; "));
  rmSync(dir, { recursive: true, force: true });
});

test("dirty mode refuses uncommitted work on the s paths", () => {
  const dir = repo();
  write(dir, "state/SC-HANDOFF-int.md", handoff("2026-01-01"));
  write(dir, "next-shandoff-int.md", POINTER_TEXT);
  commit(dir, "2026-01-01");
  write(dir, "next-shandoff-int.md", POINTER_TEXT + "\nuncommitted line\n");
  const result = checkMemory({ root: dir, dirty: true });
  assert.ok(!result.ok);
  assert.ok(result.problems.some((p: string) => p.includes("uncommitted")), result.problems.join("; "));
  rmSync(dir, { recursive: true, force: true });
});

test("this repository: the pointer is current and the named commits exist", () => {
  const result = checkMemory({ root: ROOT });
  assert.deepEqual(result.problems, [], "run `node scripts/sc_memory_check.mjs` and fix the pointer");
});
