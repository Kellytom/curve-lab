// The rotator lab's save plan: a name is a key, a uid is minted, the drawing and
// the exact points are both kept.
//
// state/DESK-STANDARD-int.md rules 1-4. No file and no database is touched here.

import assert from "node:assert/strict";
import test from "node:test";

import { planRotator, type RotatorPlanInput } from "../../app/src/lib/rotator-record.ts";
import type { Point } from "../../app/src/lib/rotator.ts";

const ten: Point[] = [
  [250, 126],
  [-60, 23],
  [60, -23],
  [25, 0],
  [-35, 14],
  [35, 14],
  [25, 0],
  [-55, -19],
  [60, -23],
  [-250, 126],
];

const base = (): RotatorPlanInput => ({
  rings: [ten, ten.map(([x, y]) => [-y, x] as Point), ten.map(([x, y]) => [-x, -y] as Point), ten.map(([x, y]) => [y, -x] as Point)],
  splitAt: 10,
  name: "wave-ring",
  baseUid: "c-0022k",
  baseName: "wave3-balance-1200",
  turn: "quarter",
  place: true,
  translation: [0, 124],
  exactPlacement: true,
  taken: new Map(),
  uids: new Set(),
});

test("a free name saves, and the uid is minted beside the tile", () => {
  const plan = planRotator(base());
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  assert.equal(plan.uid, "c-0022ka");
  assert.equal(plan.name, "wave-ring");
  const library = plan.record.library as Record<string, unknown>;
  assert.equal(library.kind, "path");
  assert.equal(library.family, "rotator");
  assert.equal((library.branches as Point[][]).length, 4);
  const params = library.params as { rotator: { rings: Point[][]; copies: number } };
  assert.equal(params.rotator.copies, 4);
  assert.equal(params.rotator.rings.length, 4);
  assert.deepEqual(params.rotator.rings[0], ten.map(([x, y]) => [Math.round(x * 72_900), Math.round(y * 72_900)]));
});

test("a taken name is refused and names its owner", () => {
  const input = base();
  input.taken = new Map([["wave-ring", { uid: "c-0002", name: "amper" }]]);
  const plan = planRotator(input);
  assert.equal(plan.ok, false);
  if (plan.ok) return;
  assert.equal(plan.status, 409);
  assert.match(plan.error, /c-0002 \(amper\)/);
});

test("a name that is a uid is refused", () => {
  const input = base();
  input.name = "c-0022ka";
  input.uids = new Set(["c-0022ka"]);
  const plan = planRotator(input);
  assert.equal(plan.ok, false);
  if (plan.ok) return;
  assert.equal(plan.status, 409);
});

test("ten points are required per copy", () => {
  const input = base();
  input.rings = [[[0, 0], [1, 1]]];
  const plan = planRotator(input);
  assert.equal(plan.ok, false);
  if (plan.ok) return;
  assert.equal(plan.status, 400);
});

test("a pair keeps both curves as separate branches", () => {
  const input = base();
  const pair: Point[] = [...ten, ...ten.map(([x, y]) => [x + 350, y] as Point)];
  input.rings = [pair, pair, pair, pair];
  input.splitAt = 10;
  const plan = planRotator(input);
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  const library = plan.record.library as Record<string, unknown>;
  assert.equal((library.branches as Point[][]).length, 8);
  const formula = plan.record.formula as Record<string, unknown>;
  assert.match(String(formula.plain), /ring of 4/);
});

test("the formula says a ring has no single polynomial", () => {
  const plan = planRotator(base());
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  const formula = plan.record.formula as Record<string, unknown>;
  assert.equal(formula.centred, null);
  assert.match(String(formula.source), /no single polynomial/);
  assert.match(String(formula.plain), /-y, x/);
});
