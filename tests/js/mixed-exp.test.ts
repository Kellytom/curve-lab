// The third display: 60°, 30° and 15° steps for the ordinary curves.
//
// A 60° step is one triangular stable matrix; a 30° step is the expand/contract pair that
// nets 60° at 1:1; a 15° step is the square 45° and triangular 30° two-layer pattern.
// Every copy is a whole-number point in its layer's basis.

import assert from "node:assert/strict";
import test from "node:test";

import { mixedOf } from "../../app/src/lib/mixed-exp.ts";
import { distance } from "../../app/src/lib/rotator.ts";

const tri: Array<[number, number]> = [
  [-250, 0], [-170, 60], [-90, 120], [-10, 180], [60, 220],
  [160, 220], [190, 180], [210, 120], [230, 60], [250, 0],
];

// the triangular layer's drawing uses (a, b) -> (a - b/2, sqrt(3)/2 b); the square layer is the identity
const project = ([a, b]: [number, number]): [number, number] => [a - b / 2, (Math.sqrt(3) / 2) * b];
const chord = (curve: Array<[number, number]>, projection: (p: [number, number]) => [number, number]) =>
  distance(projection(curve[0]), projection(curve[curve.length - 1]));

test("60°: six equal copies, exact, closed", () => {
  const mixed = mixedOf(tri, "60");
  assert.equal(mixed.layers.length, 1);
  const layer = mixed.layers[0];
  assert.equal(layer.name, "triangle");
  assert.equal(layer.repeats, 6);
  assert.equal(layer.copies.length, 6);
  assert.equal(layer.closed, true);
  assert.equal(layer.exact, true);
  const chords = layer.copies.map((curve) => chord(curve, project));
  for (const value of chords) assert.ok(Math.abs(value - chords[0]) < 1e-9);
});

test("30° = 90° − 30E − 30C: the sheared base at 1:1, twelve equal copies", () => {
  const mixed = mixedOf(tri, "30");
  assert.equal(mixed.layers.length, 0);
  assert.ok(mixed.sheared);
  const sheared = mixed.sheared;
  assert.deepEqual(sheared.matrix, [1, 0, 1, 1]);
  assert.equal(sheared.copies, 12);
  assert.ok(sheared.base.flat().every(Number.isInteger));
  const projected = sheared.base.map(project);
  const rotated = (k: number) => {
    const angle = (k * Math.PI) / 6;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return projected.map(([x, y]) => [x * c - y * s, x * s + y * c] as [number, number]);
  };
  const chords = Array.from({ length: 12 }, (_, k) => {
    const copy = rotated(k);
    return distance(copy[0], copy[copy.length - 1]);
  });
  for (const value of chords) assert.ok(Math.abs(value - chords[0]) < 1e-9);
  assert.match(mixed.note, /same size/);
  // the base is sheared: it is not the original points, though this chord happens to keep 500
  assert.notDeepEqual(sheared.base, tri);
  assert.notDeepEqual(sheared.base[4], tri[4]);
});

test("15° = 90° − 45° − 30°: the sheared base at ×√6, twenty equal copies", () => {
  const mixed = mixedOf(tri, "15");
  assert.equal(mixed.layers.length, 0);
  assert.ok(mixed.sheared);
  const sheared = mixed.sheared;
  assert.equal(sheared.copies, 20);
  assert.equal(sheared.degrees, 15);
  assert.ok(sheared.base.flat().every(Number.isInteger));
  const projected = sheared.base.map(project);
  const rotated = (k: number) => {
    const angle = (k * 15 * Math.PI) / 180;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return projected.map(([x, y]) => [x * c - y * s, x * s + y * c] as [number, number]);
  };
  const chords = Array.from({ length: 20 }, (_, k) => {
    const copy = rotated(k);
    return distance(copy[0], copy[copy.length - 1]);
  });
  for (const value of chords) assert.ok(Math.abs(value - chords[0]) < 1e-9);
  assert.notDeepEqual(sheared.base, tri);
  assert.match(mixed.note, /twenty 15° copies/);
});

test("an ordinary regular tile keeps every copy whole in both layers", () => {
  const regular: Array<[number, number]> = [
    [250, 0], [-60, 23], [60, -23], [25, 0], [-35, 14], [35, 14], [25, 0], [-55, -19], [60, -23], [-250, 0],
  ];
  for (const step of ["60", "30", "15"] as const) {
    const mixed = mixedOf(regular, step);
    if (mixed.sheared) {
      for (const [x, y] of mixed.sheared.base) {
        assert.ok(Number.isInteger(x) && Number.isInteger(y), `${step} sheared base not integer`);
      }
      continue;
    }
    for (const layer of mixed.layers) {
      assert.equal(layer.exact, true, `${step} ${layer.name} exact`);
      for (const curve of layer.copies) {
        for (const [x, y] of curve) assert.ok(Number.isInteger(x) && Number.isInteger(y), `${step} ${layer.name} not integer`);
      }
    }
  }
});
