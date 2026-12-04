// The live mixed display: 60° stable, 30° expand/contract, 15° two layers, all end to end.
//
// The copies are placed by the chain, so each copy's end meets the next copy's start. The
// 30° and 15° half-steps expand and contract, so their copy sizes alternate; the joins are
// 150° (the 30° turn), 135° and 150° (the 45°/30° layers).

import assert from "node:assert/strict";
import test from "node:test";

import { mixedOf } from "../../app/src/lib/mixed.ts";
import { distance } from "../../app/src/lib/rotator.ts";

const tri: Array<[number, number]> = [
  [-250, 0], [-170, 60], [-90, 120], [-10, 180], [60, 220],
  [160, 220], [190, 180], [210, 120], [230, 60], [250, 0],
];

const project = (p: [number, number], layer: { projection: string }): [number, number] =>
  layer.projection === "triangle" ? [p[0] - p[1] / 2, (Math.sqrt(3) / 2) * p[1]] : p;

const chord = (curve: Array<[number, number]>, layer: { projection: string }) =>
  distance(project(curve[0], layer), project(curve[curve.length - 1], layer));

test("60°: six equal copies, end to end, joins 120°", () => {
  const mixed = mixedOf(tri, "60");
  assert.equal(mixed.layers.length, 1);
  const layer = mixed.layers[0];
  assert.equal(layer.name, "triangle");
  assert.equal(layer.repeats, 6);
  assert.equal(layer.copies.length, 6);
  assert.equal(layer.closed, true);
  assert.equal(layer.exact, true);
  for (const copy of layer.copies) assert.ok(Math.abs(chord(copy, layer) - chord(layer.copies[0], layer)) < 1e-9);
  assert.match(mixed.note, /120°/);
});

test("30°: twelve copies end to end, joins 150°, the pair’s sizes alternate", () => {
  const mixed = mixedOf(tri, "30");
  assert.equal(mixed.layers.length, 1);
  const layer = mixed.layers[0];
  assert.equal(layer.copies.length, 12);
  assert.equal(layer.closed, true);
  assert.equal(layer.exact, true);
  assert.equal(layer.step, 30);
  const chords = layer.copies.map((copy) => chord(copy, layer));
  assert.ok(Math.abs(chords[1] / chords[0] - Math.sqrt(3)) < 1e-9);
  assert.ok(Math.abs(chords[2] / chords[0] - 1) < 1e-9);
  for (let k = 0; k < layer.copies.length; k += 1) {
    for (const [x, y] of layer.copies[k]) assert.ok(Number.isInteger(x) && Number.isInteger(y));
  }
  assert.match(mixed.note, /150°/);
});

test("15°: the square 45° and triangular 30° layers, end to end", () => {
  const mixed = mixedOf(tri, "15");
  assert.equal(mixed.layers.length, 2);
  const [square, triangle] = mixed.layers;
  assert.equal(square.name, "square");
  assert.equal(square.copies.length, 8);
  assert.equal(square.repeats, 4);
  assert.equal(square.step, 45);
  assert.equal(triangle.name, "triangle");
  assert.equal(triangle.copies.length, 12);
  assert.equal(triangle.repeats, 6);
  assert.equal(triangle.step, 30);
  assert.equal(square.exact, true);
  assert.equal(triangle.exact, true);
  assert.ok(Math.abs(chord(square.copies[1], square) / chord(square.copies[0], square) - Math.SQRT2) < 1e-9);
  assert.ok(Math.abs(chord(triangle.copies[1], triangle) / chord(triangle.copies[0], triangle) - Math.sqrt(3)) < 1e-9);
  assert.match(mixed.note, /135° and 150°/);
});

test("every layer is a continuous chain: each copy’s end meets the next start", () => {
  for (const step of ["60", "30", "15"] as const) {
    const mixed = mixedOf(tri, step);
    for (const layer of mixed.layers) {
      const copies = layer.copies;
      for (let k = 0; k < copies.length; k += 1) {
        const next = copies[(k + 1) % copies.length];
        const end = project(copies[k][copies[k].length - 1], layer);
        const start = project(next[0], layer);
        assert.ok(distance(end, start) < 1e-9, `${step} ${layer.name} join ${k}`);
      }
    }
  }
});
