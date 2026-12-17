import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("the repo status registry passes its check", () => {
  const result = spawnSync(process.execPath, ["scripts/check_repo_status.mjs"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /repo-status: ok \(\d+ active, \d+ dormant, \d+ rejected/);
});

test("active, dormant and rejected areas are all declared with coupling rules", () => {
  const registry = JSON.parse(readFileSync(path.join(ROOT, "state/repo-status.json"), "utf8"));
  assert.equal(registry.format, "curve-lab.repo-status/1");
  const statuses = new Set(registry.areas.map((area) => area.status));
  for (const status of ["active", "dormant", "rejected"]) {
    assert.ok(statuses.has(status), `registry names ${status} areas`);
  }
  for (const area of registry.areas) {
    assert.ok(area.title && area.coupling, `${area.id} has a title and coupling rule`);
  }
  const rejected = registry.areas.filter((area) => area.status === "rejected");
  assert.ok(
    rejected.some((area) => area.formerId === "method-shapes"),
    "the illustrative shape family is rejected",
  );
});
