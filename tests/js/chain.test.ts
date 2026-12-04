// The lettered chain: two lattices, exact steps, and the repeat that closes.
//
// The operator, 2026-12-03: "Each curve gets a letter... a degree of change (45, 90)
// and expand, contract or stable." A row's step is the step AFTER that curve.

import assert from "node:assert/strict";
import test from "node:test";

import {
  DISPLAYS,
  IDENTITY,
  applyMatrix,
  buildChain,
  closureOf,
  letterOf,
  mul,
  netAngleScale,
  orientationOf,
  repeatChain,
  signedArea,
  stepFor,
  allInteger,
  type ChainRow,
  type Matrix,
  type Point,
} from "../../app/src/lib/chain.ts";

const curve: Point[] = [
  [0, 0], [10, 30], [30, 50], [50, 60], [70, 60], [90, 50], [110, 30], [120, 0], [120, -20], [0, -20],
];

const row = (turn: ChainRow["turn"], mode: ChainRow["mode"], reverse = false): ChainRow => ({
  uid: "c-0022k",
  name: "wave3-balance-1200",
  points: curve,
  turn,
  mode,
  reverse,
});

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

test("letters run A..Z then AA, AB", () => {
  assert.equal(letterOf(0), "A");
  assert.equal(letterOf(25), "Z");
  assert.equal(letterOf(26), "AA");
  assert.equal(letterOf(27), "AB");
});

test("the square steps are the exact Gaussian maps", () => {
  const expand = stepFor("square", 45, "expand");
  assert.ok(expand.ok);
  if (expand.ok) {
    assert.deepEqual(expand.step.m, [1, -1, 1, 1]);
    assert.equal(expand.step.d, 1);
    assert.deepEqual(applyMatrix(expand.step.m, [3, 4]), [-1, 7]);
  }
  const contract = stepFor("square", 45, "contract");
  assert.ok(contract.ok);
  if (contract.ok) assert.equal(contract.step.d, 2);
  const quarter = stepFor("square", 90, "stable");
  assert.ok(quarter.ok);
  if (quarter.ok) assert.deepEqual(applyMatrix(quarter.step.m, [3, 4]), [-4, 3]);
});

test("the triangular steps are the exact Eisenstein maps", () => {
  const sixty = stepFor("triangle", 60, "stable");
  assert.ok(sixty.ok);
  if (sixty.ok) assert.deepEqual(applyMatrix(sixty.step.m, [3, 4]), [-1, 3]);
  const thirty = stepFor("triangle", 30, "expand");
  assert.ok(thirty.ok);
  if (thirty.ok) assert.deepEqual(applyMatrix(thirty.step.m, [3, 4]), [2, 7]);
});

test("a size-keeping 45° or 30° turn is refused, and 15° is refused for its own reason", () => {
  const stable45 = stepFor("square", 45, "stable");
  assert.equal(stable45.ok, false);
  if (!stable45.ok) assert.match(stable45.error, /expand or contract/);
  const stable30 = stepFor("triangle", 30, "stable");
  assert.equal(stable30.ok, false);
  const fifteen = stepFor("triangle", 15, "expand");
  assert.equal(fifteen.ok, false);
  if (!fifteen.ok) assert.match(fifteen.error, /not a single integer turn/);
});

test("the display menus list the turns and the modes that exist", () => {
  assert.deepEqual(DISPLAYS.square.map((entry) => entry.turn), [45, 90]);
  assert.deepEqual(DISPLAYS.triangle.map((entry) => entry.turn), [30, 60]);
});

test("A 45° expand then B 45° contract turns 90° at the same size and closes in four repeats", () => {
  const chain = buildChain("square", [row(45, "expand"), row(45, "contract")], false);
  assert.equal(chain.curves.length, 2);
  assert.ok(close(chain.angle, 90, 1e-7), `angle ${chain.angle}`);
  assert.ok(close(chain.scale, 1, 1e-7), `scale ${chain.scale}`);
  const closure = closureOf(chain);
  assert.equal(closure.closed, true);
  assert.equal(closure.repeats, 4);
  assert.equal(repeatChain(chain, 4).length, 4);
});

test("one 45° expand is open: its size changes and it never returns", () => {
  const chain = buildChain("square", [row(45, "expand")], false);
  assert.ok(close(chain.angle, 45, 1e-7));
  assert.ok(close(chain.scale, Math.SQRT2, 1e-7));
  const closure = closureOf(chain);
  assert.equal(closure.closed, false);
  assert.match(closure.note, /size changes/);
});

test("two 90° stable steps are a half turn and close in two repeats", () => {
  const chain = buildChain("square", [row(90, "stable"), row(90, "stable")], false);
  assert.ok(close(chain.angle, 180, 1e-7));
  assert.equal(closureOf(chain).repeats, 2);
});

test("the chain joins each curve's start to the previous curve's end", () => {
  const chain = buildChain("square", [row(90, "stable"), row(90, "stable")], false);
  const firstEnd = chain.curves[0][chain.curves[0].length - 1];
  const secondStart = chain.curves[1][0];
  assert.ok(close(firstEnd[0], secondStart[0]));
  assert.ok(close(firstEnd[1], secondStart[1]));
});

test("reversing a curve swaps its start and end", () => {
  const forward = buildChain("square", [row(90, "stable", false)], false);
  const backward = buildChain("square", [row(90, "stable", true)], false);
  assert.deepEqual(forward.curves[0][0], [0, 0]);
  assert.deepEqual(backward.curves[0][0], [0, 0]);
  // both are translated to start at the origin, so the ends are mirrored
  const f = forward.curves[0][forward.curves[0].length - 1];
  const b = backward.curves[0][backward.curves[0].length - 1];
  assert.ok(f[0] !== b[0] || f[1] !== b[1]);
});

test("orientation is measured from the bulge: up is left, down is right", () => {
  const up = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    return [t, t * (1 - t)] as Point;
  });
  const down = up.map(([x, y]) => [x, -y] as Point);
  assert.ok(signedArea(up) < 0); // the closing chord makes the loop clockwise
  assert.equal(orientationOf(up), "left");
  assert.equal(orientationOf(down), "right");
});

test("a square matrix product agrees with the angle and scale it reports", () => {
  const a = stepFor("square", 45, "expand");
  const b = stepFor("square", 45, "contract");
  assert.ok(a.ok && b.ok);
  if (!a.ok || !b.ok) return;
  const m = mul(b.step.m, a.step.m);
  const net = netAngleScale("square", m, a.step.d * b.step.d);
  assert.ok(close(net.angle, 90, 1e-7));
  assert.ok(close(net.scale, 1, 1e-7));
  assert.deepEqual(mul(IDENTITY, m), m);
});

test("the −30 pair is a −60 triangular step; +90 then −60 is a shear", () => {
  const minus30: Matrix = [1, 1, -1, 2];
  const pair = mul(minus30, minus30);
  const stable = pair.map((value) => value / 3) as Matrix;
  assert.deepEqual(applyMatrix(stable, [1, 0]), [0, -1]); // a −60 turn, integer
  const quarter: Matrix = [0, -1, 1, 0];
  const shear = mul(stable, quarter);
  assert.deepEqual(shear, [1, 0, 1, 1]);
  assert.deepEqual(applyMatrix(shear, [1, 0]), [1, 1]);
  assert.deepEqual(applyMatrix(shear, [0, 1]), [0, 1]);
  const a = applyMatrix(shear, [1, 0]);
  const b = applyMatrix(shear, [0, 1]);
  const cosine = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b));
  assert.ok(Math.abs((Math.acos(cosine) * 180) / Math.PI - 45) < 1e-9);
});

test("allInteger separates a whole step from a standalone contract", () => {
  assert.equal(allInteger([[1, 2], [3, 4]]), true);
  assert.equal(allInteger([[0.5, 2]]), false);
  assert.equal(allInteger([[-250 / 3, -125 / 3]]), false);
});
