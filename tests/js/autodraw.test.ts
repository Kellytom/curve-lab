// The autodraw set: 100 curves written by scripts/autodraw-quintics.ts, each one
// a file the lab's own Load button reads. The page draws from manifest.json, so
// the manifest and the files must not drift apart.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { quinticAt } from "../../app/src/lib/quintic-lab.ts";

const DIR = new URL("../../app/public/quintic-autodraw/", import.meta.url);

type Entry = {
  uid: string;
  name: string;
  family: string;
  fullness: string;
  file: string;
  points: [number, number][];
  gesture: { crossings: number; inflections: number; xTurns: number; yTurns: number; aspect: number };
  kind: "interesting" | "representative";
  minSpeed: number | null;
  maxCurvature: number | null;
  enclosed: number;
  formula: string;
  rating: { score: number; stars: number; why: string };
};

const manifest = JSON.parse(readFileSync(new URL("manifest.json", DIR), "utf8")) as {
  format: string;
  count: number;
  curves: Entry[];
};

test("the autodraw manifest lists the set, each curve with six points on the pad", () => {
  assert.equal(manifest.format, "curve-lab.autodraw/1");
  assert.ok(manifest.curves.length >= 100, `only ${manifest.curves.length} curves`);
  assert.equal(manifest.count, manifest.curves.length);
  for (const curve of manifest.curves) {
    assert.equal(curve.points.length, 6, `${curve.uid}: six points`);
    for (const [x, y] of curve.points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `${curve.uid}: finite point`);
    }
    // the DRAWN curve is on the pad; its handles may reach outside (a loop's do)
    const drawn = Array.from({ length: 201 }, (_, k) => quinticAt(curve.points, k / 200));
    for (const [x, y] of drawn) {
      assert.ok(x >= -1 && x <= 1025 && y >= -1 && y <= 730, `${curve.uid}: curve at (${x.toFixed(0)},${y.toFixed(0)}) off the pad`);
    }
  }
});

test("the hardest curves come first: loops, then cusps, then tight bends", () => {
  const kinds = manifest.curves.map((curve) => curve.kind);
  const firstRepresentative = kinds.indexOf("representative");
  assert.ok(firstRepresentative > 20, `only ${firstRepresentative} interesting curves lead the set`);
  assert.ok(kinds.slice(0, firstRepresentative).every((kind) => kind === "interesting"));
  // the operator: "the most loops, the most cusps, and the most tight curves"
  const leading = manifest.curves.slice(0, firstRepresentative);
  const mostCrossings = Math.max(...leading.map((curve) => curve.gesture.crossings));
  assert.ok(mostCrossings >= 2, `the front of the set reaches only ${mostCrossings} crossings`);
  const cusps = leading.filter((curve) => (curve.minSpeed ?? 1) < 0.01);
  assert.ok(cusps.length >= 5, `only ${cusps.length} cusps lead the set`);
  // a cusp has no finite curvature, and the file says null rather than 1e30
  assert.ok(cusps.every((curve) => curve.maxCurvature === null), "a cusp printed a finite curvature");
  // "the loops are too small or overlapping": the loops that lead enclose real
  // territory, and the one with the most crossings but a tangle is not first
  const loops = leading.filter((curve) => curve.gesture.crossings >= 2);
  assert.ok(loops.length >= 3, `only ${loops.length} loops lead the set`);
  assert.ok(Math.max(...loops.map((curve) => curve.enclosed)) >= 0.3,
    `the best loop encloses only ${Math.max(...loops.map((curve) => curve.enclosed))} of its box`);
  // the loop with the most crossings can still be a tangle: territory decides
  const byTerritory = [...loops].map((curve) => curve.enclosed);
  assert.deepEqual(byTerritory, [...byTerritory].sort((a, b) => b - a),
    `loops not ordered by territory: ${byTerritory.join(", ")}`);
  const curvatures = leading.map((curve) => curve.maxCurvature).filter((k): k is number => typeof k === "number");
  const median = [...curvatures].sort((a, b) => a - b)[Math.floor(curvatures.length / 2)];
  assert.ok(Math.max(...curvatures) > median, "no tight bend stands out among the leaders");
});

test("no two autodraw curves share a gesture: the set is representative, not repeated", () => {
  const seen = new Set<string>();
  for (const curve of manifest.curves) {
    const g = curve.gesture;
    // the same key the generator dedupes on: a curve and its y-mirror share the
    // counts and differ in the sign of the turn, so that sign is part of the shape
    const key = [
      g.crossings,
      (g as { negativeInflections?: number }).negativeInflections ?? 0,
      g.inflections,
      g.xTurns,
      g.yTurns,
      Math.round(g.aspect * 20),
    ].join("/");
    assert.ok(!seen.has(key), `${curve.uid} repeats gesture ${key}`);
    seen.add(key);
  }
});

test("the set carries the varieties the operator named: loops, cusps, mirrors, arches", () => {
  const families = new Set(manifest.curves.map((curve) => curve.family));
  for (const family of ["loop", "cusp", "parabola", "volute", "ogee-arch", "s-curve"]) {
    assert.ok(
      [...families].some((name) => name.startsWith(family)),
      `no ${family} in the set`,
    );
  }
  const mirrored = manifest.curves.filter((curve) => curve.family.includes("mirror"));
  assert.ok(mirrored.length > 0, "no mirrored curves");
  const crossing = manifest.curves.filter((curve) => curve.gesture.crossings > 0);
  assert.ok(crossing.length > 0, "no curve crosses itself");
});

test("every manifest entry has a save file the lab can load, with the same six points", () => {
  for (const curve of manifest.curves) {
    const path = new URL(curve.file, DIR);
    assert.ok(existsSync(path), `${curve.uid}: ${curve.file} is missing`);
    const file = JSON.parse(readFileSync(path, "utf8")) as {
      format: string;
      record: { format: string; curves: { uid: string; spans: { points: [number, number][] }[] }[] };
      formula: { text: string } | null;
    };
    assert.equal(file.format, "curve-lab.quintic-lab/1", curve.uid);
    assert.equal(file.record.format, "curve-lab.quintic/1", curve.uid);
    assert.equal(file.record.curves.length, 1, curve.uid);
    const spans = file.record.curves[0].spans;
    assert.equal(spans.length, 1, `${curve.uid}: one span`);
    assert.equal(spans[0].points.length, 6, `${curve.uid}: six points on the span`);
    // the file stores 72,900 units per pad px; the manifest keeps 3 decimals
    const stored = spans[0].points.map(([x, y]) => [x / 72_900, y / 72_900]);
    stored.forEach(([x, y], index) => {
      const [mx, my] = curve.points[index];
      assert.ok(Math.abs(x - mx) < 0.01 && Math.abs(y - my) < 0.01, `${curve.uid}: point ${index}`);
    });
    assert.ok(file.formula && file.formula.text.length > 0, `${curve.uid}: carries its formula`);
  }
});

test("every autodraw curve carries its auto rating, 1 to 10, with a reason", () => {
  for (const curve of manifest.curves) {
    assert.ok(curve.rating, `${curve.uid}: no rating`);
    assert.ok(curve.rating.score >= 1 && curve.rating.score <= 10, `${curve.uid}: score ${curve.rating.score}`);
    assert.ok(Number.isInteger(curve.rating.stars), `${curve.uid}: stars ${curve.rating.stars}`);
    assert.ok(curve.rating.why.length > 0, `${curve.uid}: no reason`);
  }
});
