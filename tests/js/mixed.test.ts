// The third display: 60°, 30° and 15° steps for the ordinary curves.
//
// A 60° step is one triangular stable matrix; a 30° step is the expand/contract pair that
// nets 60° at 1:1; a 15° step is the square 45° and triangular 30° two-layer pattern.
// Every copy is a whole-number point in its layer's basis.

import assert from "node:assert/strict";
import test from "node:test";

import { mixedOf } from "../../app/src/lib/mixed.ts";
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

test("30°: twelve copies, exact, closed, alternating size", () => {
  const mixed = mixedOf(tri, "30");
  assert.equal(mixed.layers.length, 1);
  const layer = mixed.layers[0];
  assert.equal(layer.repeats, 6);
  assert.equal(layer.copies.length, 12);
  assert.equal(layer.closed, true);
  assert.equal(layer.exact, true);
  const chords = layer.copies.map((curve) => chord(curve, project));
  assert.ok(Math.abs(chords[1] / chords[0] - Math.sqrt(3)) < 1e-9);
  assert.ok(Math.abs(chords[2] / chords[0] - 1) < 1e-9);
  for (let k = 0; k < layer.copies.length; k += 1) {
    for (const [x, y] of layer.copies[k]) {
      assert.ok(Number.isInteger(x) && Number.isInteger(y), `copy ${k} is not integer`);
    }
  }
});

test("15°: two layers, square 45° and triangle 30°, both exact and closed", () => {
  const mixed = mixedOf(tri, "15");
  assert.equal(mixed.layers.length, 2);
  const [square, triangle] = mixed.layers;
  assert.equal(square.name, "square");
  assert.equal(square.projection, "identity");
  assert.equal(square.repeats, 4);
  assert.equal(square.copies.length, 8);
  assert.equal(triangle.name, "triangle");
  assert.equal(triangle.projection, "triangle");
  assert.equal(triangle.repeats, 6);
  assert.equal(triangle.copies.length, 12);
  assert.equal(square.exact, true);
  assert.equal(triangle.exact, true);
  assert.equal(square.closed, true);
  assert.equal(triangle.closed, true);
  assert.match(mixed.note, /45° − 30°/);
});

test("an ordinary regular tile keeps every copy whole in both layers", () => {
  const regular: Array<[number, number]> = [
    [250, 0], [-60, 23], [60, -23], [25, 0], [-35, 14], [35, 14], [25, 0], [-55, -19], [60, -23], [-250, 0],
  ];
  for (const step of ["60", "30", "15"] as const) {
    const mixed = mixedOf(regular, step);
    for (const layer of mixed.layers) {
      assert.equal(layer.exact, true, `${step} ${layer.name} exact`);
      for (const curve of layer.copies) {
        for (const [x, y] of curve) assert.ok(Number.isInteger(x) && Number.isInteger(y), `${step} ${layer.name} not integer`);
      }
    }
  }
});
