/**
 * scripts/redraw_double_paths.ts — draw the five doubles' stored paths from their formula.
 *
 * The operator, 2026-12-08: "for the doubles: re-draw the five paths from the formula, re-render
 * the plates." Their stored paths were 4.5–25% of the figure away from their own formula: a half
 * of the hybrid, cut between the record's two t values and mirrored in y = x. The path is a product
 * of the formula (redo.md §2), so it is regenerated here from the formula — the same construction
 * the cubic chain uses — and the plates re-render from the new path.
 *
 *     node scripts/redraw_double_paths.ts           # report the shift
 *     node scripts/redraw_double_paths.ts --write   # write the new paths into the registry seed
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hybridCurve, rationalInterval, sampleSegment } from "../app/src/lib/catalogue-family.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedPath = path.join(root, "workbench", "curve-registry.json");
const UIDS = ["c-0289", "c-0298", "c-0303", "c-0310", "c-0312"];
const SAMPLES = 220;

const seed = JSON.parse(readFileSync(seedPath, "utf8")) as { curves: Array<Record<string, any>> };
const byUid = new Map(seed.curves.map((record) => [record.uid, record]));

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const box = (points: number[][]) => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return {
    x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys),
    size: Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)),
  };
};

/** the half the record's name says, read at the sample farthest from the line y = x */
function halfArc(curve: ReturnType<typeof hybridCurve>, t0: number, t1: number, half: string): Array<[number, number]> {
  const arc = (intervals: Array<[number, number]>) =>
    intervals.flatMap(([a, b]) => rationalInterval(curve, a, b).flatMap((s) => sampleSegment(s, SAMPLES)));
  const finite = arc([[t0, t1]]);
  const wraps = arc([[t1, Infinity], [-Infinity, t0]]);
  const side = (pts: Array<[number, number]>) => {
    let best = pts[0];
    for (const p of pts) if (Math.abs(p[1] - p[0]) > Math.abs(best[1] - best[0])) best = p;
    return best;
  };
  const wantNW = half.startsWith("NW");
  return (side(finite)[1] > side(finite)[0]) === wantNW ? [[t0, t1]] : [[t1, Infinity], [-Infinity, t0]];
}

const round6 = (points: Array<[number, number]>) => points.map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))]);

const report: string[] = [];
for (const uid of UIDS) {
  const record = byUid.get(uid);
  if (!record) throw new Error(`${uid}: no seed record`);
  const params = typeof record.params === "string" ? JSON.parse(record.params) : record.params;
  const cuts = (params.cuts as Array<{ t: number }>).map((c) => Number(c.t)).sort((a, b) => a - b);
  const [t0, t1] = [cuts[0], cuts[cuts.length - 1]];
  const curve = hybridCurve(Number(params.p), Number(params.q), String(params.block));
  const half = halfArc(curve, t0, t1, String(params.half ?? ""));
  // the half as drawn, then the same half mirrored in y = x and walked back
  const arm: Array<[number, number]> = [];
  for (const [a, b] of half) {
    for (const s of rationalInterval(curve, a, b)) arm.push(...sampleSegment(s, Math.ceil(SAMPLES / half.length)));
  }
  const mirrored = [...arm].reverse().map(([x, y]) => [y, x] as [number, number]);
  const whole = [...arm, ...mirrored.slice(1)];
  // a stored path is drawn through, not printed: about 240 stations keep the plate's rail smooth
  // without turning the record into a sample dump
  const step = Math.max(1, Math.ceil(whole.length / 240));
  const drawn = round6(whole.filter((_, i) => i % step === 0 || i === whole.length - 1));

  const old = (record.path ?? []) as number[][];
  const before = old.length ? box(old) : null;
  const after = box(drawn);
  let shift = 0;
  if (old.length > 2) {
    // how far the old path was from the new one, as a share of the new curve's size
    const net = drawn.map(([x, y]) => [x, y] as number[]);
    for (const q of old) {
      let best = Infinity;
      for (const p of net) best = Math.min(best, dist(p, q));
      shift = Math.max(shift, best);
    }
  }
  report.push(
    `${uid} ${record.name}: path ${old.length} -> ${drawn.length} points, size ${after.size.toFixed(3)}` +
      (before ? `, the old path was ${((100 * shift) / after.size).toFixed(1)}% of the figure away` : ""),
  );
  if (process.argv.includes("--write")) {
    record.path = drawn;
    record.pathNote = "re-drawn from the formula: the named half of the hybrid between its two t values, mirrored in y = x (2026-12-08)";
  }
}

if (process.argv.includes("--write")) {
  writeFileSync(seedPath, `${JSON.stringify(seed, null, 1)}\n`);
  console.log(`wrote ${path.relative(root, seedPath)}`);
}
console.log(report.join("\n"));
