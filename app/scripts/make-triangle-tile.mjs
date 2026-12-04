// The first triangular-lattice tile: an arch designed in Eisenstein coordinates (a, b).
//
//   node app/scripts/make-triangle-tile.mjs
//
// The operator, 2026-12-04: the triangle display must not distort the curves. The
// distortion was reading a square tile's (x, y) as (a, b); a curve designed in (a, b)
// is exact and its projection (a - b/2, sqrt(3)/2 b) is the isometry of the triangular
// lattice. The screen control points below are a symmetric arch; the stored (a, b)
// points are the lattice points that project onto it.
//
// Saves through /api/nonic-lab, so the registry, the database and the exports are one
// transaction. Writes workbench/triangle-list.json for the rotator lab to read.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.CURVE_LAB_URL || "http://127.0.0.1:4321";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const REGISTRY = path.join(ROOT, "workbench", "curve-registry.json");
const LIST = path.join(ROOT, "workbench", "triangle-list.json");

// screen (x, b) chosen first, then a = x + b/2 so (a, b) are whole lattice points
const screen = [
  [-250, 0], [-200, 60], [-150, 120], [-100, 180], [-50, 220],
  [50, 220], [100, 180], [150, 120], [200, 60], [250, 0],
];
const points = screen.map(([x, b]) => [x + b / 2, b]);
const name = "tri-arch-500";

const post = async () => {
  const response = await fetch(`${BASE}/api/nonic-lab`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      points,
      name,
      base: "c-0001",
      baseName: "amper",
      lattice: "triangle",
    }),
  });
  return { status: response.status, body: await response.json() };
};

let result = await post();
if (result.status === 409) {
  // already made: find its uid in the registry and keep the list current
  const registry = JSON.parse(readFileSync(REGISTRY, "utf8"));
  const found = registry.curves.find((curve) => curve.name === name);
  if (!found) {
    console.error(`name ${name} is taken but no record of it exists`);
    process.exit(1);
  }
  result = { status: 200, body: { uid: found.uid, name: found.name } };
}
if (result.status !== 200 || !result.body.uid) {
  console.error(`could not make ${name}: ${result.body.error || result.status}`);
  process.exit(1);
}

const list = {
  format: "curve-lab.triangle-list/1",
  note: "curves designed on the Eisenstein lattice (a, b); project with (a - b/2, sqrt(3)/2 b)",
  count: 1,
  tiles: [{ uid: result.body.uid, name: result.body.name }],
};
writeFileSync(LIST, `${JSON.stringify(list, null, 1)}\n`);
console.log(`${result.body.uid} ${result.body.name} · ${points.length} lattice points · ${LIST}`);
