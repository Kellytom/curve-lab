import assert from "node:assert/strict";
import { test } from "node:test";

import {
  MATRIX,
  MULTIPLIER,
  TRIANGLE,
  apply,
  applyAll,
  determinant,
  distanceSquared,
  modulus,
  modulusSquared,
  turn,
  unmultiplyScaled,
  type Point,
} from "../../app/src/lib/matrix-rotate.ts";

/**
 * The operator, 2026-12-04: "draw a triangle (6,0), (12,0), (9,4) . Now rotate and
 * expand by matrix multiplication to a second triangle using the pythagorean triple
 * 3,4,5 as the multiplier. put the matrix and the multiplier in i form below."
 *
 * The multiplier is the Gaussian integer 3 + 4i. Its length is 5, a whole number,
 * which is the only reason every image point is still on the integer grid.
 */

test("the three vertices map to the three whole points", () => {
  assert.deepEqual(applyAll(TRIANGLE), [
    [18, 24],
    [36, 48],
    [11, 48],
  ]);
});

test("the multiplier is 3 + 4i and the matrix is the same map", () => {
  assert.deepEqual(MULTIPLIER, { re: 3, im: 4 });
  assert.deepEqual(MATRIX, [
    [3, -4],
    [4, 3],
  ]);
  assert.deepEqual(apply([1, 0]), [3, 4]);
  assert.deepEqual(apply([0, 1]), [-4, 3]);
});

test("the origin is fixed, and one point is enough to read the matrix", () => {
  assert.deepEqual(apply([0, 0]), [0, 0]);
  assert.deepEqual(apply([9, 4]), [3 * 9 - 4 * 4, 4 * 9 + 3 * 4]);
});

test("areas grow by 25 and lengths by 5", () => {
  assert.equal(determinant(), 25);
  assert.equal(modulusSquared(), 25);
  assert.equal(modulus(), 5);
});

test("the turn is written as exact ratios, not a rounded angle", () => {
  assert.deepEqual(turn(), {
    cos: { n: 3, d: 5 },
    sin: { n: 4, d: 5 },
    tan: { n: 4, d: 3 },
  });
});

test("the round trip divides by 25 exactly for these three points", () => {
  for (const point of TRIANGLE) {
    const image = apply(point);
    const [scaledX, scaledY] = unmultiplyScaled(image);
    assert.equal(scaledX % 25, 0, `${point} round-trip x must divide by 25`);
    assert.equal(scaledY % 25, 0, `${point} round-trip y must divide by 25`);
    assert.deepEqual([scaledX / 25, scaledY / 25], [...point]);
  }
});

test("two applications are multiplication by (3 + 4i) squared, -7 + 24i", () => {
  for (const point of TRIANGLE) {
    const squared: Point = apply(apply(point));
    const [x, y] = point;
    // (-7 + 24i)(x + iy)
    assert.deepEqual(squared, [-7 * x - 24 * y, 24 * x - 7 * y]);
  }
});

test("the image's base is 30, five times the base 6, measured exactly", () => {
  const [a, b] = TRIANGLE;
  const [a2, b2] = applyAll(TRIANGLE);
  assert.equal(distanceSquared(a, b), 36);
  assert.equal(distanceSquared(a2, b2), 900);
  assert.equal(Math.sqrt(distanceSquared(a2, b2)), 5 * Math.sqrt(distanceSquared(a, b)));
});
