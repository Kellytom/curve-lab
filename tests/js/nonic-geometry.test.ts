// The degree-9 geometry: ten points, exact splitting, and a cubic chain.
//
// The operator, 2026-12-01: "now do you have enough info to clone the quintic lab
// and make it a nonic lab please?" The lab's maths stands on this file.

import assert from "node:assert/strict";
import test from "node:test";

import {
  BINOMIAL9,
  DEGREE,
  chainError,
  nonicAt,
  splitNonic,
  subNonic,
} from "../../app/src/lib/nonic-geometry.ts";

const PTS: Array<[number, number]> = [
  [0, 0], [1, 2], [3, 3], [5, 2], [7, 0],
  [8, -2], [9, -3], [10, -2], [11, 0], [12, 2],
];

const close = (a: number, b: number, eps = 1e-12) => Math.abs(a - b) < eps;

test("a nonic is ten points and degree 9", () => {
  assert.equal(DEGREE, 9);
  assert.equal(BINOMIAL9.length, 10);
  assert.equal(PTS.length, DEGREE + 1);
});

test("t = 0 and t = 1 give the ends exactly", () => {
  assert.deepEqual(nonicAt(PTS, 0), PTS[0]);
  assert.deepEqual(nonicAt(PTS, 1), PTS[9]);
});

test("splitting at the middle is exact", () => {
  const [left, right] = splitNonic(PTS, 0.5);
  assert.equal(left.length, 10);
  assert.equal(right.length, 10);
  const oracle = nonicAt(PTS, 0.5);
  assert.ok(close(nonicAt(left, 1)[0], oracle[0]) && close(nonicAt(left, 1)[1], oracle[1]));
  assert.ok(close(nonicAt(right, 0)[0], oracle[0]) && close(nonicAt(right, 0)[1], oracle[1]));
});

test("a sub-nonic is the same curve on its own interval", () => {
  const piece = subNonic(PTS, 0.25, 0.75);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const here = nonicAt(piece, u);
    const there = nonicAt(PTS, 0.25 + 0.5 * u);
    assert.ok(close(here[0], there[0], 1e-9) && close(here[1], there[1], 1e-9), `u=${u}`);
  }
});

test("more cubic spans mean less error", () => {
  const coarse = chainError(PTS, 2);
  const fine = chainError(PTS, 8);
  assert.ok(fine < coarse, `${fine} is not below ${coarse}`);
  assert.ok(fine < 1e-3, `8 spans should be close, got ${fine}`);
});
