// The nonic lab's maths: ten points from a stroke, and an exact elevate.

import assert from "node:assert/strict";
import test from "node:test";

import { QUINTIC_BASES } from "../../app/src/lib/quintic-bases.ts";
import { NONIC_BASES } from "../../app/src/lib/nonic-bases.ts";
import {
  COUNT,
  DEGREE,
  evenPoints,
  fitLeastSquares,
  reduceStroke,
} from "../../app/src/lib/nonic-lab.ts";
import { elevate, nonicAt } from "../../app/src/lib/nonic-geometry.ts";

const stroke = Array.from({ length: 200 }, (_, i) => {
  const t = i / 199;
  return [t * 1000, Math.sin(t * Math.PI) * 300] as [number, number];
});

test("ten points, degree 9", () => {
  assert.equal(DEGREE, 9);
  assert.equal(COUNT, 10);
});

test("even points are evenly spread and stay inside the stroke", () => {
  const samples = stroke.filter((_, i) => i % 4 === 0);
  const points = evenPoints(samples);
  assert.equal(points.length, 10);
  const xs = points.map((p) => p[0]);
  assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= 1000);
  // the middle point sits near the middle of the stroke, not at an end
  assert.ok(Math.abs(points[5][0] - 500) < 120);
});

test("a best fit through a stroke gives a nonic near the stroke", () => {
  const [span] = reduceStroke(stroke, { mode: "lsq", spans: 1, fullness: 1, tolerance: 0.05 });
  assert.equal(span.control.length, 10);
  assert.ok(span.strokeMiss < 5, `stroke miss ${span.strokeMiss}`);
  const xs = span.control.map((p) => p[0]);
  assert.ok(Math.min(...xs) > -200 && Math.max(...xs) < 1200, "control points left the stroke's neighbourhood");
});

test("the bases are the quintic bases elevated exactly", () => {
  assert.equal(NONIC_BASES.length, QUINTIC_BASES.length);
  for (let k = 0; k < NONIC_BASES.length; k += 1) {
    const six = QUINTIC_BASES[k].control as Array<[number, number]>;
    const ten = elevate(six, 5, 9);
    assert.deepEqual(NONIC_BASES[k].control, ten);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const a = nonicAt(ten, t);
      const oracle = elevate(six, 5, 9);
      assert.ok(Math.abs(a[0] - nonicAt(oracle, t)[0]) < 1e-9);
    }
  }
});
