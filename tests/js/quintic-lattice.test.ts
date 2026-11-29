// The exact lattice arithmetic: hits at rational t, C3 chaining, integer stepping.
import test from "node:test";
import assert from "node:assert/strict";
import { c3Continue, integerSteps, latticeHit } from "../../app/src/lib/quintic-lattice.ts";
import type { Point } from "../../app/src/lib/quintic-lab.ts";

// the elevation of the cubic (0,0),(4,4),(10,10) scaled by 3: hits t=1/2 at (15,15)
const S: Point[] = [[0, 0], [6, 0], [12, 6], [18, 24], [24, 30], [30, 30]];

test("a quintic hits t=1/2 at (15,15), and misses 1/3 at 590/81", () => {
  const half = latticeHit(S, 1, 2);
  assert.ok(half.exact);
  assert.deepEqual(half.fractions.map(([n, d]) => n / d), [15n, 15n]);
  assert.equal(half.index, 1024n);

  const third = latticeHit(S, 1, 3);
  assert.ok(!third.exact);
  assert.deepEqual(third.fractions, [[2430n, 243n], [1770n, 243n]]);
  assert.equal(third.index, 59049n);
});

test("multiplying the points by q^5 makes the third an exact hit", () => {
  const scaled = S.map(([x, y]) => [x * 243, y * 243] as Point);
  const third = latticeHit(scaled, 1, 3);
  assert.ok(third.exact);
  // scaling the curve by q^5 scales its point by q^5: 243 * (10, 590/81)
  assert.deepEqual(third.fractions.map(([n, d]) => n / d), [2430n, 1770n]);
});

test("a C3 join is integer arithmetic and keeps the first three derivatives", () => {
  const next = c3Continue(S, [40, 40], [50, 50]);
  const d1 = (p: Point[]): number[] => [
    5 * (p[5][0] - p[4][0]),
    5 * (p[5][1] - p[4][1]),
  ];
  const d2 = (p: Point[]): number[] => [
    20 * (p[5][0] - 2 * p[4][0] + p[3][0]),
    20 * (p[5][1] - 2 * p[4][1] + p[3][1]),
  ];
  const d3 = (p: Point[]): number[] => [
    60 * (p[5][0] - 3 * p[4][0] + 3 * p[3][0] - p[2][0]),
    60 * (p[5][1] - 3 * p[4][1] + 3 * p[3][1] - p[2][1]),
  ];
  const start2 = (p: Point[]): number[] => [
    20 * (p[2][0] - 2 * p[1][0] + p[0][0]),
    20 * (p[2][1] - 2 * p[1][1] + p[0][1]),
  ];
  const start3 = (p: Point[]): number[] => [
    60 * (p[3][0] - 3 * p[2][0] + 3 * p[1][0] - p[0][0]),
    60 * (p[3][1] - 3 * p[2][1] + 3 * p[1][1] - p[0][1]),
  ];
  const start1 = (p: Point[]): number[] => [
    5 * (p[1][0] - p[0][0]),
    5 * (p[1][1] - p[0][1]),
  ];
  assert.deepEqual(d1(S), start1(next));
  assert.deepEqual(d2(S), start2(next));
  assert.deepEqual(d3(S), start3(next));
  for (const p of next) assert.ok(p.every(Number.isInteger));
});

test("integer stepping at N=6 is pure addition once scaled by N^5", () => {
  const scale = 6 ** 5;
  const points = S.map(([x, y]) => [x * scale, y * scale] as Point);
  const walk = integerSteps(points, 6);
  assert.ok(walk.exact);
  assert.equal(walk.differences?.length, 6);
  // replay the six differences against the recorded values
  const table = walk.differences!;
  const seen: [bigint, bigint][] = [[table[0][0], table[0][1]]];
  // table[1..5] are the first to fifth differences; update from the highest down
  const d = table.slice(1).map(([dx, dy]) => [dx, dy] as [bigint, bigint]);
  let x = table[0][0];
  let y = table[0][1];
  for (let k = 1; k <= 6; k += 1) {
    // the value moves by the old first difference, then the differences update
    x += d[0][0];
    y += d[0][1];
    for (let i = 0; i <= d.length - 2; i += 1) {
      d[i] = [d[i][0] + d[i + 1][0], d[i][1] + d[i + 1][1]];
    }
    seen.push([x, y]);
  }
  const expected = walk.points.map(([a, b]) => [a / walk.denominator, b / walk.denominator]);
  assert.deepEqual(seen, expected);
});
