// Standalone arc/disk clearance and coverage checks for app/src/lib/collision.ts.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { rat, ZERO, type Qa } from "../../app/src/lib/exact-rational.ts";
import {
  arcSamples,
  clearanceAgainst,
  clearanceBetween,
  clearanceReport,
  fieldCoverage,
  intersects,
  type ArcShape,
  type DiskShape,
  type Entity,
} from "../../app/src/lib/collision.ts";

const source = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../app/src/lib/${name}.ts`, import.meta.url)), "utf8");

const disk = (x: number, y: number, r: number): DiskShape => ({
  kind: "disk",
  center: { x: rat(x), y: rat(y) },
  radius: rat(r),
});
const quarterArc = (cx: number, cy: number, r: number, startDeg: number, endDeg: number): ArcShape => {
  const toPt = (deg: number): { x: Qa; y: Qa } => {
    const table: Record<number, [number, number]> = {
      0: [1, 0],
      90: [0, 1],
      180: [-1, 0],
      270: [0, -1],
    };
    const [ux, uy] = table[deg];
    return { x: rat(cx + r * ux), y: rat(cy + r * uy) };
  };
  return {
    kind: "arc",
    center: { x: rat(cx), y: rat(cy) },
    radius: rat(r),
    start: toPt(startDeg),
    end: toPt(endDeg),
    ccw: startDeg < endDeg ? 1 : 0,
  };
};

test("collision.ts stands alone with no vine imports", () => {
  const text = source("collision");
  assert.ok(!/from\s+["'][^"']*vine/i.test(text), "collision.ts imports no vine module");
  assert.ok(!/from\s+["'][^"']*(?:chaos|catastrophe|mobius)/i.test(text));
});

test("arcSamples walks the exact arc endpoints", () => {
  const arc = quarterArc(0, 0, 10, 0, 90);
  const pts = arcSamples(arc, 2.5);
  assert.ok(pts.length >= 8);
  const [sx, sy] = pts[0];
  const [ex, ey] = pts[pts.length - 1];
  assert.ok(Math.abs(sx - 10) < 1e-9 && Math.abs(sy) < 1e-9);
  assert.ok(Math.abs(ex) < 1e-9 && Math.abs(ey - 10) < 1e-9);
  for (const [x, y] of pts) assert.ok(Math.abs(Math.hypot(x, y) - 10) < 1e-6);
});

test("clearanceBetween and clearanceReport measure disk and arc gaps", () => {
  const a = disk(0, 0, 2);
  const b = disk(10, 0, 2);
  const gap = clearanceBetween(a, b);
  assert.ok(gap);
  assert.ok(Math.abs(gap.gap - 6) < 1e-9);
  const report = clearanceReport([a, b]);
  assert.equal(report.entities, 2);
  assert.equal(report.pairs.length, 1);
  assert.ok(Math.abs(report.minGap - 6) < 1e-9);
  assert.equal(report.collisions.length, 1, "gap 6 is below floor 8");
  assert.equal(clearanceReport([a, b], 5).collisions.length, 0);
  const arc = quarterArc(0, 0, 10, 0, 90);
  const arcGap = clearanceBetween(disk(0, 0, 8), arc);
  assert.ok(arcGap && arcGap.gap < 3);
});

test("clearanceAgainst checks one entity and honours owner seat rules", () => {
  const subject: Entity = {
    id: "leaf",
    kind: "leaf",
    shapes: [disk(0, 0, 1)],
    ports: [{ x: rat(0), y: ZERO }],
  };
  const far: Entity = { id: "far", shapes: [disk(10, 0, 1)] };
  assert.equal(clearanceAgainst(subject, [far], { floor: 8 }).clear, true);
  const near: Entity = { id: "near", shapes: [disk(5, 0, 1)] };
  assert.equal(clearanceAgainst(subject, [near], { floor: 8 }).clear, false);
  // declared shared port above the floor is excluded within the exclusion radius
  const owner: Entity = {
    id: "owner",
    kind: "stroke",
    shapes: [disk(0, 0, 1)],
    ports: [{ x: rat(0), y: ZERO }],
  };
  assert.equal(clearanceAgainst(subject, [owner], { floor: 8, exclusion: 14 }).clear, true);
});

test("intersects uses exact circle-arc and disk incidence", () => {
  const a = quarterArc(0, 0, 10, 0, 90);
  assert.equal(intersects(a, quarterArc(10, 0, 10, 90, 180)), true);
  assert.equal(intersects(a, quarterArc(100, 0, 10, 0, 90)), false);
  assert.equal(intersects(a, disk(5, 8, 2)), true);
  assert.equal(intersects(a, disk(5, 5, 1)), false);
  assert.equal(intersects(disk(0, 0, 2), disk(3, 0, 2)), true);
  assert.equal(intersects(disk(0, 0, 2), disk(5, 0, 2)), false);
});

test("fieldCoverage is sampled, states pre/post-warp and finds the largest empty pocket", () => {
  const frame = { minX: 0, maxX: 10, minY: 0, maxY: 10 };
  const centre = disk(5, 5, 2);
  const full = fieldCoverage([centre], frame, { cols: 4, rows: 4 }, { coverRadius: 6 });
  assert.equal(full.coveredFraction, 1);
  assert.equal(full.emptyCells.length, 0);
  assert.equal(full.largestEmptyPocket, null);
  assert.equal(full.fullyCovered, true);
  assert.equal(full.preWarp, true);
  assert.match(full.label, /sampled/);
  assert.match(full.label, /pre-warp/);

  const sparse = fieldCoverage(
    [centre],
    frame,
    { cols: 4, rows: 4 },
    {
      coverRadius: 1,
      tolerance: 0.8,
      preWarp: false,
    },
  );
  assert.ok(sparse.emptyCells.length > 0);
  assert.ok(sparse.coveredFraction < 1);
  assert.ok(sparse.largestEmptyPocket && sparse.largestEmptyPocket.size > 0);
  assert.equal(sparse.fullyCovered, true, "tolerance 0.8 accepts the fraction");
  assert.equal(fieldCoverage([centre], frame, { cols: 4, rows: 4 }, { coverRadius: 1 }).fullyCovered, false);
  assert.equal(sparse.preWarp, false);
  assert.match(sparse.label, /post-warp/);
  const [cx, cy] = sparse.largestEmptyPocket!.center;
  assert.ok(cx >= 0 && cx <= 10 && cy >= 0 && cy <= 10);
  assert.equal(fieldCoverage([centre], frame, 4, { coverRadius: 6 }).sampleCount, 16);
});
