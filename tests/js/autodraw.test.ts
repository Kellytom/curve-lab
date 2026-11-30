// The autodraw set: 100 curves written by scripts/autodraw-quintics.ts, each one
// a file the lab's own Load button reads. The page draws from manifest.json, so
// the manifest and the files must not drift apart.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const DIR = new URL("../../app/public/quintic-autodraw/", import.meta.url);

type Entry = {
  uid: string;
  name: string;
  family: string;
  fullness: string;
  file: string;
  points: [number, number][];
  gesture: { crossings: number; inflections: number; xTurns: number; yTurns: number; aspect: number };
  formula: string;
};

const manifest = JSON.parse(readFileSync(new URL("manifest.json", DIR), "utf8")) as {
  format: string;
  count: number;
  curves: Entry[];
};

test("the autodraw manifest lists 100 curves, each with six points on the pad", () => {
  assert.equal(manifest.format, "curve-lab.autodraw/1");
  assert.equal(manifest.curves.length, 100);
  assert.equal(manifest.count, manifest.curves.length);
  for (const curve of manifest.curves) {
    assert.equal(curve.points.length, 6, `${curve.uid}: six points`);
    for (const [x, y] of curve.points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `${curve.uid}: finite point`);
      assert.ok(x >= 0 && x <= 1024 && y >= 0 && y <= 729, `${curve.uid}: (${x},${y}) off the pad`);
    }
  }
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
