// The chain's save plan: a name is a key, a uid is minted, the table and the
// exact points are both kept.
//
// state/DESK-STANDARD-int.md rules 1-4. No file and no database is touched here.

import assert from "node:assert/strict";
import test from "node:test";

import { planRotator, type RotatorPlanInput } from "../../app/src/lib/rotator-record.ts";
import type { Point } from "../../app/src/lib/rotator.ts";

const ten: Point[] = [
  [250, 126], [-60, 23], [60, -23], [25, 0], [-35, 14], [35, 14], [25, 0], [-55, -19], [60, -23], [-250, 126],
];

const chain = () => [
  { uid: "c-0022k", name: "wave3-balance-1200", turn: 45, mode: "expand", reverse: false, orientation: "right" },
  { uid: "c-0001b", name: "amper-1200", turn: 45, mode: "contract", reverse: false, orientation: "right" },
];

const base = (): RotatorPlanInput => ({
  rings: [ten, ten, ten, ten],
  latticeRings: [ten, ten, ten, ten],
  chain: chain(),
  lattice: "square",
  repeats: 2,
  angle: 90,
  scale: 1,
  closed: true,
  name: "wave-chain",
  baseUid: "c-0022k",
  baseName: "wave3-balance-1200",
  taken: new Map(),
  uids: new Set(),
});

test("a free name saves, and the uid is minted beside the first curve", () => {
  const plan = planRotator(base());
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  assert.equal(plan.uid, "c-0022ka");
  assert.equal(plan.name, "wave-chain");
  const library = plan.record.library as Record<string, unknown>;
  assert.equal(library.kind, "path");
  assert.equal(library.family, "rotator");
  assert.equal((library.branches as Point[][]).length, 4);
  const params = library.params as { rotator: { chain: unknown[]; rings: Point[][]; lattice: string } };
  assert.equal(params.rotator.chain.length, 2);
  assert.equal(params.rotator.rings.length, 4);
  assert.equal(params.rotator.lattice, "square");
});

test("a taken name is refused and names its owner", () => {
  const input = base();
  input.taken = new Map([["wave-chain", { uid: "c-0002", name: "amper" }]]);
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

test("every placed curve must have ten points", () => {
  const input = base();
  input.rings = [[[0, 0], [1, 1]]];
  const plan = planRotator(input);
  assert.equal(plan.ok, false);
  if (plan.ok) return;
  assert.equal(plan.status, 400);
});

test("the placed curves must divide into the table's rows", () => {
  const input = base();
  input.rings = [ten, ten, ten];
  const plan = planRotator(input);
  assert.equal(plan.ok, false);
  if (plan.ok) return;
  assert.equal(plan.status, 400);
  assert.match(plan.error, /do not divide/);
});

test("the formula names the chain and keeps a ring's missing centre form", () => {
  const plan = planRotator(base());
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  const formula = plan.record.formula as Record<string, unknown>;
  assert.equal(formula.centred, null);
  assert.match(String(formula.plain), /chain of 2/);
  assert.match(String(formula.plain), /closed/);
  assert.match(String(formula.source), /no single polynomial/);
});

test("a triangle chain says which lattice it is on", () => {
  const input = base();
  input.lattice = "triangle";
  const plan = planRotator(input);
  assert.equal(plan.ok, true);
  if (!plan.ok) return;
  const params = (plan.record.library as Record<string, unknown>).params as { rotator: { lattice: string } };
  assert.equal(params.rotator.lattice, "triangle");
});
