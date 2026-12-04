// The rotator lab's maths: exact turns, the placement, and the two-curve chain.
//
// The operator, 2026-12-03: "we are going to start rotating and chaining curves
// together... make it a separate lab 'Rotator Lab'." The proofs here are the
// handoff's: every copy is the exact turn of the one before, compared point by
// point, and four quarter turns close.

import assert from "node:assert/strict";
import test from "node:test";

import {
  TURN_COPIES,
  chainPair,
  fiveGrid,
  legsOf,
  placeEndOnTurn,
  ringOf,
  turnPoint,
  turnPoints,
  type Point,
  type Turn,
} from "../../app/src/lib/rotator.ts";

const tile: Point[] = [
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

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

test("the quarter turn is (-y, x) and the half turn is (x - y, x + y)", () => {
  assert.deepEqual(turnPoint([3, 4], "quarter"), [-4, 3]);
  assert.deepEqual(turnPoint([3, 4], "half"), [-1, 7]);
});

test("four quarter turns return every point exactly", () => {
  for (const p of tile) {
    let q: Point = p;
    for (let k = 0; k < 4; k += 1) q = turnPoint(q, "quarter");
    assert.deepEqual(q, p);
  }
});

test("the 45° walk is open: eight copies end at 8√2, and eight turns would be 16", () => {
  const ring = ringOf(tile, "half", TURN_COPIES.half, true);
  const ratio = ring.chords[ring.chords.length - 1] / ring.chords[0];
  assert.ok(close(ratio, 8 * Math.SQRT2, 1e-6), `ratio ${ratio}`);
  const nine = ringOf(tile, "half", 9, true);
  assert.ok(close(nine.chords[8] / nine.chords[0], 16, 1e-6));
  assert.equal(ring.closed, false);
});

test("the placement puts the last point on the turn of the first", () => {
  const placed = placeEndOnTurn(tile, "quarter");
  const start = placed.points[0];
  const end = placed.points[placed.points.length - 1];
  const target = turnPoint(start, "quarter");
  assert.ok(close(end[0], target[0]));
  assert.ok(close(end[1], target[1]));
  assert.equal(placed.exact, true);
  assert.deepEqual(placed.translation, [0, 124]);
});

test("a placement with an odd difference needs a half cell, and says so", () => {
  const odd = placeEndOnTurn([[0, 0], [1, 0]], "quarter");
  assert.equal(odd.exact, false);
  assert.ok(!Number.isInteger(odd.translation[0]) || !Number.isInteger(odd.translation[1]));
});

test("with the legs together every join is closed; without, the gap is measured", () => {
  const placed = ringOf(tile, "quarter", 4, true);
  assert.ok(placed.joins.every((gap) => gap < 1e-9), `joins ${placed.joins}`);
  assert.equal(placed.closed, true);

  const free = ringOf(tile, "quarter", 4, false);
  assert.ok(Math.max(...free.joins) > 1, `free joins ${free.joins}`);
  assert.equal(free.closed, false);
});

test("every copy is the turn of the one before, point by point", () => {
  for (const turn of ["quarter", "half"] as Turn[]) {
    const ring = ringOf(tile, turn, TURN_COPIES[turn], true);
    assert.ok(ring.turnError < 1e-9, `${turn} turn error ${ring.turnError}`);
    for (let k = 0; k + 1 < ring.copies.length; k += 1) {
      assert.deepEqual(turnPoints(ring.copies[k], turn), ring.copies[k + 1]);
    }
  }
});

test("two curves join end to start; the sum and the outer span are different numbers", () => {
  // a second curve whose chord is square to the first: the pair bends
  const other: Point[] = tile.map(([x, y]) => [-y, x] as Point);
  const chain = chainPair(tile, other);
  assert.equal(chain.splitAt, 10);
  assert.deepEqual(chain.points[9], chain.points[10]);
  const sum = legsOf(tile) + legsOf(other);
  assert.ok(close(sum, 1000), `sum ${sum}`);
  const outer = legsOf(chain.points);
  assert.ok(close(outer, Math.hypot(500, 500)), `outer ${outer}`);

  const ring = ringOf(chain.points, "quarter", 4, true);
  assert.equal(ring.copies[0].length, 20);
  assert.ok(ring.closed);
});

test("a leg is read against the 5 grid, with the remainder kept", () => {
  assert.deepEqual(fiveGrid(500), { steps: 100, multiple: true, remainder: 0 });
  const off = fiveGrid(623.8);
  assert.equal(off.multiple, false);
  assert.ok(close(off.remainder, -1.2, 1e-9));
});
