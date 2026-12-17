// Reusable exact-sampling checks for app/src/lib/exact-sampling.ts.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { qadd, qmul, ONE } from "../../app/src/lib/exact-rational.ts";
import {
  compareByAngle,
  haltonDistinct,
  haltonStream,
  nearestEvenRationalDirections,
  primeBases,
  radicalInverse,
  rationalCircleDirections,
  seededFractionStream,
  splitmix64,
} from "../../app/src/lib/exact-sampling.ts";

const source = readFileSync(
  fileURLToPath(new URL("../../app/src/lib/exact-sampling.ts", import.meta.url)),
  "utf8",
);

test("exact-sampling.ts stands alone with no vine imports", () => {
  assert.ok(!/from\s+["'][^"']*vine/i.test(source), "imports no vine module");
  assert.ok(!/from\s+["'][^"']*(?:chaos|catastrophe|mobius|collision)/i.test(source));
});

test("rational circle directions are exact unit vectors from coprime pairs", () => {
  const points = rationalCircleDirections({ maxHypotenuse: 200 });
  assert.ok(points.length > 200, `dense table (${points.length} points)`);
  assert.ok(
    rationalCircleDirections({ maxHypotenuse: 1000 }).length > 1000,
    "c ≤ 1000 gives a thousand or more directions",
  );
  for (const point of points) {
    const norm = qadd(qmul(point.x, point.x), qmul(point.y, point.y));
    assert.equal(norm.n, norm.d, "x² + y² = 1 exactly");
    const [a, b, c] = point.triple;
    assert.equal(a * a + b * b, c * c, "Pythagorean triple");
    if (point.p > 1n) assert.equal(point.p * point.p + point.q * point.q, c, "c = p² + q²");
  }
  const degrees = points.map((point) => point.degrees);
  for (let i = 1; i < degrees.length; i++) {
    assert.ok(degrees[i] >= degrees[i - 1], "sorted by angle");
  }
  assert.equal(compareByAngle(points[0], points[points.length - 1]) < 0, true);
  const table = rationalCircleDirections({ maxHypotenuse: 30 });
  for (let i = 1; i < table.length; i++) {
    assert.ok(compareByAngle(table[i - 1], table[i]) < 0, "exact comparator orders the table");
  }
});

test("nearestEvenRationalDirections approximates equal spacing with exact points", () => {
  const dirs = nearestEvenRationalDirections(24, { maxHypotenuse: 500 });
  assert.equal(dirs.length, 24);
  for (let k = 0; k < 24; k++) {
    const target = (k * 360) / 24;
    const delta = Math.abs(dirs[k].degrees - target) % 360;
    const diff = delta > 180 ? 360 - delta : delta;
    assert.ok(diff < 2, `direction ${k} is near ${target}° (${dirs[k].degrees}°)`);
    const norm = qadd(qmul(dirs[k].x, dirs[k].x), qmul(dirs[k].y, dirs[k].y));
    assert.equal(norm.n, norm.d, "chosen point is still exact");
  }
});

test("Halton uses a distinct prime per decision dimension", () => {
  assert.deepEqual(primeBases(8), [2, 3, 5, 7, 11, 13, 17, 19]);
  assert.equal(radicalInverse(1, 2), 0.5);
  assert.equal(radicalInverse(2, 2), 0.25);
  const point = haltonDistinct(3, 6);
  assert.equal(point.length, 6);
  assert.ok(point.every((value) => value >= 0 && value < 1));
  const stream = haltonStream(16, 8);
  assert.equal(stream.length, 16);
  assert.ok(stream.every((row) => row.length === 8));
  const firsts = stream.map((row) => row[0]);
  assert.equal(new Set(firsts).size, 16, "first dimension spreads the 16 samples");
});

test("SplitMix64 is deterministic, integer-only and fills [0, 1)", () => {
  const a = splitmix64(12345);
  const b = splitmix64(12345);
  const values = Array.from({ length: 8 }, () => a());
  assert.deepEqual(
    values,
    Array.from({ length: 8 }, () => b()),
  );
  assert.ok(values.every((value) => value >= 0n && value < 1n << 64n));
  assert.equal(new Set(values).size, 8);
  const fractions = seededFractionStream(7, 500);
  assert.ok(fractions.every((value) => value >= 0 && value < 1));
  const mean = fractions.reduce((sum, value) => sum + value, 0) / fractions.length;
  assert.ok(mean > 0.4 && mean < 0.6, `mean ${mean} near 1/2`);
  assert.ok(!/Math\.(?:random|cos|sin|tan)\b/.test(source), "no trig or random in the sampler");
});
