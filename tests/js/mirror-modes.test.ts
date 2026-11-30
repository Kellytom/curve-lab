import assert from "node:assert/strict";
import { test } from "node:test";

import {
  mirrorCopy,
  mirrorIsVertical,
  mirrorPoint,
  type MirrorKind,
  type Point,
} from "../../app/src/lib/quintic-lab.ts";

/**
 * The operator's own description, 2026-11-30, turned into a check:
 * "a typical x axis mirror will put Quadrant 1 mirrored in Quadrant 2, and Quad 4
 * mirrored in Quad 3. The Z button would flip quad 1 to quad 3, and quad 4 to quad 2."
 *
 * Model coordinates: +x right, +y up. Quadrant 1 is (+, +).
 */
const ORIGIN: Point = [0, 0];
const Q1: Point = [1, 1];
const Q4: Point = [1, -1];

const quadrant = ([x, y]: Point): number => (x >= 0 ? (y >= 0 ? 1 : 4) : y >= 0 ? 2 : 3);

test("the plain x mirror sends quadrant 1 to 2 and quadrant 4 to 3", () => {
  assert.equal(quadrant(mirrorPoint(Q1, ORIGIN, "right")), 2);
  assert.equal(quadrant(mirrorPoint(Q4, ORIGIN, "right")), 3);
  assert.equal(mirrorIsVertical("right"), true);
  assert.equal(mirrorIsVertical("left"), true);
});

test("the z mirror sends quadrant 1 to 3 and quadrant 4 to 2", () => {
  assert.equal(quadrant(mirrorPoint(Q1, ORIGIN, "z")), 3);
  assert.equal(quadrant(mirrorPoint(Q4, ORIGIN, "z")), 2);
  assert.deepEqual(mirrorPoint(Q1, ORIGIN, "z"), [-1, -1]);
});

test("z is a half turn: it negates both coordinates and is its own inverse", () => {
  const p: Point = [2.5, -7.25];
  const once = mirrorPoint(p, ORIGIN, "z");
  assert.deepEqual(once, [-2.5, 7.25]);
  assert.deepEqual(mirrorPoint(once, ORIGIN, "z"), p);
  // a half turn keeps the point on the far side of the axis point, not just the axis
  const axis: Point = [3, 4];
  const about = mirrorPoint(p, axis, "z");
  assert.deepEqual(about, [3.5, 15.25]);
  assert.deepEqual(mirrorPoint(about, axis, "z"), p);
});

test("the edge modes leave one coordinate exactly alone", () => {
  assert.deepEqual(mirrorPoint([2, 5], [0, 0], "right"), [-2, 5]);
  assert.deepEqual(mirrorPoint([2, 5], [0, 0], "top"), [2, -5]);
  assert.equal(mirrorIsVertical("z"), false);
});

test("a copy keeps the stroke length and the axis point maps to itself", () => {
  const stroke: Point[] = [
    [0, 0],
    [2, 1],
    [4, -1],
    [5, 3],
  ];
  for (const kind of ["right", "left", "top", "bottom", "z"] as MirrorKind[]) {
    const copy = mirrorCopy(stroke, stroke[0], kind);
    assert.equal(copy.length, stroke.length);
    assert.deepEqual(copy[0], stroke[0], `${kind}: the mirror point is fixed`);
  }
});
