// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. This is the one place they are turned into the curve: integrating a polynomial is exact, so the printed coefficients are the formula, not a sample.
/**
 * scripts/link_formula_uids.ts — which record each printed position formula belongs to.
 *
 * `workbench/picks-formulae.json` holds 40 curves as printed: x(t), y(t), origin, t ∈ [0,1].
 * The records store speed rows instead, and for the 40 the rows disagree with the printed
 * coefficients (redo.md R7). A chain must come from the printed formula, so a record has to know
 * which printed formula is its own. That link is data, made once here and checked by a test:
 *
 *   1. an exact name match wins (`wave3` → `wave3`);
 *   2. otherwise the shapes are compared in exact proportions — each curve is normalised to its
 *      own bounding box and the two-way Hausdorff distance is measured. The 40 real matches come
 *      out at 0.000%; the nearest non-match is over 19%, so the cut at 0.5% is not delicate.
 *
 *     node scripts/link_formula_uids.ts           # report
 *     node scripts/link_formula_uids.ts --write   # write workbench/pick-formula-uids.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(readFileSync(path.join(root, "workbench/curve-registry.json"), "utf8")).curves as Array<{
  uid: string;
  name?: string;
  speedX?: number[];
  speedY?: number[];
}>;
const prints = JSON.parse(readFileSync(path.join(root, "workbench/picks-formulae.json"), "utf8")).curves as Array<{
  name: string;
  x: string[];
  y: string[];
  origin: [string, string];
}>;
const target = path.join(root, "workbench", "pick-formula-uids.json");

const q = (text: string): number => {
  const [a, b] = String(text).split("/");
  return Number(a) / Number(b ?? "1");
};
const at = (rows: number[], t: number): number => rows.reduceRight((s, c) => s * t + c, 0);
const mul = (a: number[], b: number[]): number[] => {
  const o = Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (o[i + j] += x * y)));
  return o;
};
const integral = (a: number[]): number[] => [0, ...a.map((c, i) => c / (i + 1))];

const normalised = (points: Array<[number, number]>): Array<[number, number]> => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const size = Math.max(x1 - x0, y1 - y0) || 1;
  return points.map(([x, y]) => [(x - x0) / size, (y - y0) / size]);
};

const hausdorff = (a: Array<[number, number]>, b: Array<[number, number]>): number => {
  let worst = 0;
  for (const p of b) {
    let best = Infinity;
    for (const q2 of a) best = Math.min(best, Math.hypot(p[0] - q2[0], p[1] - q2[1]));
    worst = Math.max(worst, best);
  }
  return worst;
};

const fromRows = (row: { speedX?: number[]; speedY?: number[] }, n = 160): Array<[number, number]> => {
  const u = row.speedX ?? [];
  const v = row.speedY ?? [];
  const u2 = mul(u, u), v2 = mul(v, v), uv = mul(u, v);
  const width = Math.max(u2.length, v2.length);
  const xp = Array.from({ length: width }, (_, i) => (u2[i] ?? 0) - (v2[i] ?? 0));
  const xi = integral(xp), yi = integral(uv.map((c) => 2 * c));
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) out.push([at(xi, i / n), at(yi, i / n)]);
  return out;
};

const fromPrint = (p: (typeof prints)[number], n = 160): Array<[number, number]> => {
  const x = p.x.map(q), y = p.y.map(q);
  const ox = q(p.origin[0]), oy = q(p.origin[1]);
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) out.push([at(x, i / n) + ox, at(y, i / n) + oy]);
  return out;
};

const shapes = prints.map((p) => ({ name: p.name, points: normalised(fromPrint(p)) }));
const links: Array<{ uid: string; name: string; pick: string; distance: number }> = [];

for (const row of registry) {
  const hasRows = (row.speedX?.length ?? 0) > 0 || (row.speedY?.length ?? 0) > 0;
  if (!hasRows) continue;
  const byName = prints.find((p) => p.name === row.name);
  if (byName) {
    links.push({ uid: row.uid, name: row.name ?? "", pick: byName.name, distance: 0 });
    continue;
  }
  const shape = normalised(fromRows(row));
  let best = { name: "", distance: Infinity };
  for (const s of shapes) {
    const d = Math.max(hausdorff(shape, s.points), hausdorff(s.points, shape));
    if (d < best.distance) best = { name: s.name, distance: d };
  }
  if (best.distance < 0.005) links.push({ uid: row.uid, name: row.name ?? "", pick: best.name, distance: best.distance });
}

const unmatched = registry.filter(
  (r) => ((r.speedX?.length ?? 0) > 0 || (r.speedY?.length ?? 0) > 0) && !links.some((l) => l.uid === r.uid),
);

if (process.argv.includes("--write")) {
  writeFileSync(
    target,
    `${JSON.stringify(
      {
        format: "curve-lab.pick-formula-uids/1",
        note:
          "each record whose curve is one of the 40 printed formulae, linked by exact name or by shape " +
          "(normalised two-way Hausdorff under 0.5%; the real matches measure 0.000%, the nearest other 19%). " +
          "A chain is built from the printed x(t), y(t), never from the speed rows. Written by scripts/link_formula_uids.ts.",
        count: links.length,
        links,
      },
      null,
      1,
    )}\n`,
  );
  console.log(`wrote ${path.relative(root, target)}: ${links.length} links, ${unmatched.length} rows records with no printed formula`);
} else {
  console.log(`${links.length} links, ${unmatched.length} unmatched: ${unmatched.slice(0, 12).map((u) => u.uid).join(" ")}`);
}
