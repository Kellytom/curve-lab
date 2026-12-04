// Regularize every 1200 tile: level the feet, 500 apart, on the half-cell grid.
//
//   node app/scripts/regularize-tiles.mjs
//
// The app must be up on :4321. Each new tile is saved through /api/nonic-lab, the
// same route the nonic lab uses, so the registry, the database rows and the exports
// are written by one transaction. The original ten points and the rotation are kept
// in params.nonic.original and params.nonic.regular; the old tile is untouched.
//
// The names end in -500r so /lace/ can prefer them over the unregularized tile.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { regularize } from "../src/lib/regularize.ts";

const BASE = process.env.CURVE_LAB_URL || "http://127.0.0.1:4321";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const list = JSON.parse(readFileSync(path.join(ROOT, "workbench", "lace-list.json"), "utf8"));

const tips = list.curves.filter((curve) => curve.tile);
console.log(`${tips.length} tiles to regularize`);

for (const curve of tips) {
  const tile = curve.tile;
  const response = await fetch(`${BASE}/api/nonic-points/${encodeURIComponent(tile.uid)}`);
  const body = await response.json();
  if (!response.ok || !Array.isArray(body.points) || body.points.length !== 10) {
    console.log(`skip ${tile.uid}: ${body.error || "no ten points"}`);
    continue;
  }
  const regular = regularize(body.points, 500, 50);
  const save = await fetch(`${BASE}/api/nonic-lab`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      points: regular.points,
      name: `${curve.name}-500r`,
      base: curve.uid,
      baseName: curve.name,
      original: regular.original,
      regular: {
        format: "curve-lab.regular/1",
        sourceUid: tile.uid,
        sourceName: tile.name,
        leg: regular.leg,
        grid: regular.grid,
        chord: regular.chord,
        angle: regular.angle,
        matrix: regular.matrix,
        exact: regular.exact,
        snapMove: Number(regular.snapMove.toFixed(3)),
      },
      transform: {
        degrees: Number(regular.angle.toFixed(6)),
        matrix: regular.matrix.map((row) => row.map((value) => value.toFixed(6))),
        exact: false,
      },
    }),
  });
  const saved = await save.json();
  if (!save.ok) {
    console.log(`skip ${curve.name}: ${saved.error || save.status}`);
    continue;
  }
  console.log(
    `${saved.uid} ${saved.name} · P0 ${regular.points[0].join(",")} · P9 ${regular.points[9].join(",")} · turned ${regular.angle.toFixed(2)}° · snapped ${regular.snapMove.toFixed(1)}`,
  );
}
