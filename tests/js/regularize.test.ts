// Regularizing a tile: level feet, 500 apart, on the half-cell grid, with the
// rotation and the original kept.
//
// The operator, 2026-12-03: "some of the curves will have to be rotated to conform
// to the x axis... use best practice to keep track of the rotation and the original."

import assert from "node:assert/strict";
import test from "node:test";

import { regularize, type Point } from "../../app/src/lib/regularize.ts";

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

const tile: Point[] = [
  [250, 126], [-60, 23], [60, -23], [25, 0], [-35, 14], [35, 14], [25, 0], [-55, -19], [60, -23], [-250, 126],
];

test("the two feet land exactly on (-250, 0) and (250, 0)", () => {
  const r = regularize(tile);
  assert.deepEqual(r.points[0], [-250, 0]);
  assert.deepEqual(r.points[9], [250, 0]);
  assert.equal(r.leg, 500);
  assert.equal(r.grid, 50);
  assert.ok(close(Math.hypot(r.points[9][0] - r.points[0][0], r.points[9][1] - r.points[0][1]), 500));
});

test("every stored point is on the half-cell grid", () => {
  const r = regularize(tile);
  for (const [x, y] of r.points) {
    assert.equal(Math.abs(x % 50), 0, `x ${x}`);
    assert.equal(Math.abs(y % 50), 0, `y ${y}`);
  }
});

test("the original points are kept unchanged", () => {
  const before = tile.map(([x, y]) => [x, y] as Point);
  const r = regularize(tile);
  assert.deepEqual(r.original, before);
  assert.notDeepEqual(r.points, before);
});

test("the rotation is recorded, with the chord it came from", () => {
  const r = regularize(tile);
  assert.deepEqual(r.chord, [-500, 0]);
  assert.ok(Math.abs(r.angle) < 1e-9 || Math.abs(Math.abs(r.angle) - 180) < 1e-9);
  assert.equal(r.exact, false);
  assert.equal(r.matrix.length, 2);
  // the matrix is orthonormal to display precision
  const [[a, b], [c, d]] = r.matrix;
  assert.ok(close(a * a + c * c, 1));
  assert.ok(close(a * b + c * d, 0));
  assert.ok(close(b * b + d * d, 1));
});

test("a diagonal chord is levelled and its midpoint goes to 0 0", () => {
  const diagonal: Point[] = [
    [250, -312.5], [-100, -300], [100, -200], [0, -50], [-100, 100], [0, 200], [100, 300], [0, 350], [-100, 380], [-250, 312.5],
  ];
  const r = regularize(diagonal);
  assert.deepEqual(r.points[0], [-250, 0]);
  assert.deepEqual(r.points[9], [250, 0]);
  assert.ok(r.snapMove <= 50);
  assert.ok(Math.abs(r.angle) > 1 && Math.abs(r.angle) < 179);
});

test("a curve whose chord runs right to left is turned 180 and keeps its start", () => {
  const backward: Point[] = [
    [250, 0], [150, 20], [50, 20], [-50, 20], [-150, 20], [-250, 0], [-250, -20], [-150, -30], [-50, -30], [-250, 0],
  ];
  const r = regularize(backward);
  assert.deepEqual(r.points[0], [-250, 0]);
  assert.deepEqual(r.points[9], [250, 0]);
  assert.ok(close(Math.abs(r.angle), 180));
});
