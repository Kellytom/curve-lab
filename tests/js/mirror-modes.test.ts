import assert from "node:assert/strict";
import { test } from "node:test";

import {
  mirrorAxis,
  mirrorCopy,
  mirrorIsDiagonal,
  mirrorIsEdge,
  mirrorIsTurn,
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

test("the diagonal flip pairs quadrant 1 with quadrant 3 and leaves 2 and 4 alone", () => {
  const q2: Point = [-1, 1];
  assert.deepEqual(mirrorPoint(Q1, ORIGIN, "diagonal"), [-1, -1]);
  assert.deepEqual(mirrorPoint(q2, ORIGIN, "diagonal"), q2);
  assert.deepEqual(mirrorPoint(Q4, ORIGIN, "diagonal"), Q4);
  assert.equal(mirrorIsDiagonal("diagonal"), true);
});

test("the diagonal flip is a reflection: its own inverse, and it keeps distances", () => {
  const axis: Point = [3, -2];
  const points: Point[] = [
    [0, 0],
    [7, 5],
    [-4, 9],
    [3.5, -6.25],
  ];
  for (const p of points) {
    const once = mirrorPoint(p, axis, "diagonal");
    assert.deepEqual(mirrorPoint(once, axis, "diagonal"), p, `inverse at ${p}`);
  }
  const [a, b] = [points[0], points[1]];
  const near = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const [ma, mb] = [mirrorPoint(a, axis, "diagonal"), mirrorPoint(b, axis, "diagonal")];
  const far = Math.hypot(ma[0] - mb[0], ma[1] - mb[1]);
  assert.ok(Math.abs(near - far) < 1e-12, `length ${near} vs ${far}`);
});

test("z and s are the same half turn at opposite ends of the stroke", () => {
  const stroke: Point[] = [
    [1, 0],
    [3, 2],
    [5, -1],
  ];
  assert.deepEqual(mirrorAxis("z", stroke, "middle"), stroke[0]);
  assert.deepEqual(mirrorAxis("s", stroke, "middle"), stroke[2]);
  assert.deepEqual(mirrorAxis("z", stroke, "end"), stroke[2]);
  assert.deepEqual(mirrorAxis("s", stroke, "end"), stroke[0]);
  assert.equal(mirrorIsTurn("z"), true);
  assert.equal(mirrorIsTurn("s"), true);
});

test("only the four edge names count as edge mirrors", () => {
  const edges: MirrorKind[] = ["right", "left", "top", "bottom"];
  for (const kind of edges) assert.equal(mirrorIsEdge(kind), true, kind);
  for (const kind of ["none", "z", "s", "diagonal"] as MirrorKind[]) {
    assert.equal(mirrorIsEdge(kind), false, kind);
  }
});
