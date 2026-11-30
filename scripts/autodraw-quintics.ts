/**
 * Autodraw: write a representative set of quintics, by the lab's own rules.
 *
 *   node scripts/autodraw-quintics.ts [--count 100]
 *
 * The curves are not hand-picked. Every base family is drawn at four fullnesses
 * (1, 2/3, 1/3 and 4/3 of the way from the chord to its guide), and each is also
 * mirrored in x and in y, so the set carries the parabolic arch, the bowl, the S,
 * the loop, the cusp, the volute, the ogee and the rest in both hands. Two curves
 * with the same gesture AND the same normalised shape are the same curve, so the
 * second is dropped; the first 100 survivors are written.
 *
 * Output (`app/public/quintic-autodraw/`):
 *   <uid>.quintic.json   the lab's own save file, so the Load button reads it
 *   manifest.json        one entry per curve: points, gesture, formula, file name
 *
 * Nothing here is random, so a rerun writes the same 100 curves byte for byte.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { QUINTIC_BASES } from "../app/src/lib/quintic-bases.ts";
import { blendFullness, curvature, derivative, enclosedArea, gesture, plainFormula, quinticAt, rateCurve, selfCrossings, type Point } from "../app/src/lib/quintic-lab.ts";
import { buildLabFile, type LabFormula } from "../app/src/lib/quintic-save.ts";

const OUT = join(import.meta.dirname, "..", "app", "public", "quintic-autodraw");
const PAD_W = 1024;
const PAD_H = 729;
const MARGIN = 40;

const countArg = process.argv.indexOf("--count");
const LIMIT = countArg > 0 ? Number(process.argv[countArg + 1]) : 100;

type Variant = { fullness: [number, number]; label: string };
const FULLNESSES: Variant[] = [
  { fullness: [12, 12], label: "1/1" },
  { fullness: [8, 12], label: "2/3" },
  { fullness: [6, 12], label: "1/2" },
  { fullness: [4, 12], label: "1/3" },
  { fullness: [2, 12], label: "1/6" },
  { fullness: [16, 12], label: "4/3" },
  { fullness: [18, 12], label: "3/2" },
  { fullness: [24, 12], label: "2/1" },
];

const reflect = (points: Point[], pick: 0 | 1): Point[] => {
  const values = points.map((p) => p[pick]);
  const axis = (Math.min(...values) + Math.max(...values)) / 2;
  return points.map((p) => {
    const q: Point = [...p] as Point;
    q[pick] = 2 * axis - p[pick];
    return q;
  });
};

/**
 * Scale a curve to the pad, centred, so every file draws at the pad's size.
 *
 * The box is the DRAWN curve's, not its control points': a loop's six handles
 * reach far past the loop itself, so fitting the hull drew the loop small in the
 * middle of the pad (the fault of 2026-11-29, "the loops are too small").
 */
function fitToPad(points: Point[]): Point[] {
  const drawn = Array.from({ length: 401 }, (_, k) => quinticAt(points, k / 400));
  const xs = drawn.map((p) => p[0]);
  const ys = drawn.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1e-9);
  const h = Math.max(maxY - minY, 1e-9);
  const s = Math.min((PAD_W - 2 * MARGIN) / w, (PAD_H - 2 * MARGIN) / h);
  const tx = (PAD_W - w * s) / 2 - minX * s;
  const ty = (PAD_H - h * s) / 2 - minY * s;
  return points.map(([x, y]) => [x * s + tx, y * s + ty] as Point);
}

/** The same shape written small, so two identical shapes collide whichever hand they are. */
function shapeKey(points: Point[]): string {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const long = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY, 1e-9);
  return points
    .map(([x, y]) => `${Math.round(((x - minX) / long) * 1000)},${Math.round(((y - minY) / long) * 1000)}`)
    .join(" ");
}

function gestureKey(points: Point[]): string {
  const g = gesture(points);
  return [
    g.crossings,
    g.inflections,
    g.negativeInflections,
    g.xTurns,
    g.yTurns,
    Math.round(g.aspect * 20),
  ].join("/");
}

const toLabFormula = (control: Point[]): LabFormula => {
  const plain = plainFormula(control);
  return {
    of: "distilled",
    kind: plain.kind,
    degree: control.length - 1,
    text: plain.text,
    latex: plain.latex,
    points: plain.points,
    frame: plain.frame,
    error: Number.isFinite(plain.error) ? plain.error : 0,
    // the draft's twelfths line is a measurement of the pad's grid; an autodraw
    // curve is fitted to no grid yet, so the line is empty rather than invented
    twelfths: "",
  };
};

type Candidate = {
  uid: string;
  name: string;
  family: string;
  fullness: string;
  points: Point[];
  kind: "interesting" | "representative";
  /** For a crafted curve: the numbers it was ranked on. */
  minSpeed?: number;
  maxCurvature?: number;
};

// Interleaved on purpose: each fullness, then each family, then its two mirror
// images. Walking one family at a time to exhaustion would fill all 100 slots
// with plain blends and never reach the mirrors (it did, once).
const candidates: Candidate[] = [];

for (const variant of FULLNESSES) {
  const [n, q] = variant.fullness;
  for (const base of QUINTIC_BASES) {
    const guide = base.control as Point[];
    const blended = n === q ? guide : blendFullness(guide, n / q);
    candidates.push({
      uid: base.uid.replace("-01", ""),
      name: `${base.name} · α ${variant.label}`,
      family: base.family,
      fullness: variant.label,
      points: fitToPad(blended),
    });
    for (const [pick, hand] of [[0, "x"], [1, "y"]] as const) {
      candidates.push({
        uid: `${base.uid.replace("-01", "")}-mirror-${hand}`,
        name: `${base.name} · α ${variant.label} · mirrored in ${hand}`,
        family: `${base.family} (${hand} mirror)`,
        fullness: variant.label,
        points: fitToPad(reflect(blended, pick)),
      });
    }
  }
}

// -- the hardest curves, constructed rather than sampled -------------------
//
// The operator, 2026-11-29: "it is not random. it is just algorithmically
// choosing the points so that they make loops etc." So each family below is
// solved for its property, not searched for:
//
//   cusp   B'(t0) = 0 exactly. B'(t) = 5 sum_i C(4,i) t^i (1-t)^(4-i) D_i, one
//          vector equation in D3, so D3 = (0 - the other four) / w3. The point
//          sets are then cumsum(D).
//   tight  the same equation with a small non-zero target: the speed at t0 is
//          set to 0.05, 0.2 or 0.5 of the shape's own scale, which is a bend
//          without a cusp.
//   loop   the loop family's middle points pushed out by a factor, which is how
//          a quintic is made to cross itself more than once.

const choose4 = (i: number): number => [1, 4, 6, 4, 1][i];

/** Control points from the five differences. */
function pointsFromDifferences(D: Point[]): Point[] {
  const out: Point[] = [[0, 0]];
  D.forEach((d, i) => out.push([out[i][0] + d[0], out[i][1] + d[1]]));
  return out;
}

/** Solve B'(t0) = target for D3, with D0, D1, D2 and D4 given. */
function solveEnds(t0: number, D: Point[], target: Point): Point[] | null {
  const w = [0, 1, 2, 3, 4].map((i) => choose4(i) * t0 ** i * (1 - t0) ** (4 - i));
  if (Math.abs(w[3]) < 1e-9) return null;
  const d3: Point = [0, 0];
  for (const k of [0, 1] as const) {
    let sum = target[k] / 5;
    for (const i of [0, 1, 2, 4]) sum -= w[i] * D[i][k];
    d3[k] = sum / w[3];
  }
  return pointsFromDifferences([D[0], D[1], D[2], d3, D[4]]);
}

const SHAPES: Point[][] = [
  [[1, 0.8], [0.6, 0.9], [-0.4, 0.6], [0, 0], [-0.8, -0.7]],
  [[1, 0.2], [0.4, -0.9], [0.7, 0.4], [0, 0], [-0.9, 0.3]],
  [[0.8, 0.9], [-0.3, 0.7], [0.9, -0.2], [0, 0], [-0.6, -0.8]],
  [[1, -0.3], [0.2, 0.8], [-0.6, 0.9], [0, 0], [0.7, -0.6]],
];

// Alternating points, both coordinates, so the curve is forced back across
// itself more than once. Each is a fixed shape at a few scales; the crossings
// are then measured, not assumed.
const LOOP_PATTERNS: Point[][] = [
  [[0, 0], [1.3, 0.9], [-0.7, 1.2], [0.8, -1.1], [-1.2, -0.8], [0.2, 0.1]],
  [[0, 0], [1.5, 0.2], [-0.4, 1.4], [0.3, -1.3], [-1.4, 0.5], [0.1, 0]],
  [[0, 0], [1.1, 1.3], [-1.0, 0.4], [1.0, -0.9], [-0.8, -1.3], [0.3, 0.2]],
  [[0, 0], [0.4, 1.6], [1.4, -0.5], [-1.2, -0.7], [0.6, 1.1], [0.1, 0]],
  [[0, 0], [1.6, -0.4], [-0.2, 1.5], [-0.9, -1.2], [1.2, 0.7], [0.2, 0.1]],
];

type Crafted = {
  name: string;
  family: string;
  points: Point[];
  crossings: number;
  maxCurvature: number;
  minSpeed: number;
  enclosed: number;
};

/** The three numbers a crafted curve is judged on, measured on the pad's fit. */
function statsOf(points: Point[]): { crossings: number; maxCurvature: number; minSpeed: number; enclosed: number } {
  const fitted = fitToPad(points);
  let maxCurvature = 0;
  let minSpeed = Number.POSITIVE_INFINITY;
  let maxSpeed = 0;
  for (let k = 0; k <= 200; k += 1) {
    const t = k / 200;
    maxCurvature = Math.max(maxCurvature, Math.abs(curvature(fitted, t)));
    const [dx, dy] = derivative(fitted, t);
    const speed = Math.hypot(dx, dy);
    minSpeed = Math.min(minSpeed, speed);
    maxSpeed = Math.max(maxSpeed, speed);
  }
  // relative to the curve's own scale, so "a cusp" means the same after the fit
  const scale = Math.max(maxSpeed, 1e-9);
  const relative = minSpeed / scale;
  // a cusp has no finite curvature; say so rather than print 1e30
  return {
    crossings: selfCrossings(fitted),
    maxCurvature: relative < 1e-6 ? Number.POSITIVE_INFINITY : maxCurvature,
    minSpeed: relative,
    // territory as a fraction of the bounding box, so a big loose loop beats a
    // tangle of small ones — the operator, 2026-11-29: "the loops are too small
    // or overlapping"
    enclosed: enclosedArea(fitted, 128, 400).fraction,
  };
}

const crafted: Crafted[] = [];

// cusps and tight bends, by solving the derivative
for (const t0 of [0.3, 0.4, 0.5, 0.6, 0.7]) {
  for (const shape of SHAPES) {
    for (const [target, label] of [[[0, 0], "cusp"], [[0.05, 0.05], "tight"], [[0.2, -0.1], "bend"]] as const) {
      const solved = solveEnds(t0, shape, [target[0], target[1]] as Point);
      if (!solved) continue;
      const stats = statsOf(solved);
      if (!Number.isFinite(stats.maxCurvature) && stats.minSpeed >= 1e-6) continue;
      crafted.push({
        name: `${label} at t ${t0} · shape ${SHAPES.indexOf(shape) + 1}`,
        family: label === "cusp" ? "cusp (solved)" : "tight bend (solved)",
        points: fitToPad(solved),
        ...stats,
      });
    }
  }
}

// loops, by pattern: alternating points, measured for crossings
for (const pattern of LOOP_PATTERNS) {
  for (const scale of [1, 1.4, 2]) {
    const scaled = pattern.map(([x, y]) => [x * scale, y * scale] as Point);
    const stats = statsOf(scaled);
    if (stats.crossings >= 1) {
      crafted.push({
        name: `loop pattern ${LOOP_PATTERNS.indexOf(pattern) + 1} ×${scale}`,
        family: "loop (pattern)",
        points: fitToPad(scaled),
        ...stats,
      });
    }
  }
}

// loops, by pushing the loop family's middle points out
const loopBase = QUINTIC_BASES.find((b) => b.family === "loop")!.control as Point[];
for (const factor of [1, 1.6, 2.2, 3, 4]) {
  const centre: Point = [
    loopBase.reduce((sum, p) => sum + p[0], 0) / loopBase.length,
    loopBase.reduce((sum, p) => sum + p[1], 0) / loopBase.length,
  ];
  const pushed = loopBase.map(([x, y], i) => (
    i === 0 || i === loopBase.length - 1
      ? [x, y] as Point
      : [centre[0] + (x - centre[0]) * factor, centre[1] + (y - centre[1]) * factor] as Point
  ));
  const stats = statsOf(pushed);
  if (stats.crossings > 0) {
    crafted.push({
      name: `loop family, pulled out ×${factor}`,
      family: "loop (pulled out)",
      points: fitToPad(pushed),
      ...stats,
    });
  }
}

// -- selection: the hard curves first, then the representative families -----
//
// Pass 1 drops duplicates by shape and by gesture, over everything: the crafted
// curves first, then the families. Pass 2 measures each survivor — the rate is
// what makes this affordable — and fills three buckets in the operator's order:
// the most loops (crossings), then cusps (no speed at a point), then the
// tightest bends (the largest curvature).

const seenShape = new Set<string>();
const seenGesture = new Set<string>();
const pool: Candidate[] = [];
for (const candidate of [...crafted.map((curve) => ({
  uid: "crafted",
  name: curve.name,
  family: curve.family,
  fullness: "1/1",
  points: curve.points,
  kind: "interesting" as const,
})), ...candidates]) {
  const shape = shapeKey(candidate.points);
  if (seenShape.has(shape)) continue;
  seenShape.add(shape);
  pool.push(candidate);
}

const scored: (Candidate & { gesture: ReturnType<typeof gesture>; minSpeed: number; maxCurvature: number })[] = [];
for (const candidate of pool) {
  const sign = gestureKey(candidate.points);
  if (seenGesture.has(sign)) continue;
  seenGesture.add(sign);
  const stats = statsOf(candidate.points);
  scored.push({ ...candidate, gesture: gesture(candidate.points), ...stats });
}

const used = new Set<string>();
const pick = (
  want: (curve: typeof scored[number]) => boolean,
  order: (a: typeof scored[number], b: typeof scored[number]) => number,
  limit: number,
): Candidate[] => scored
  .filter((curve) => !used.has(curve.uid + curve.name) && want(curve))
  .sort(order)
  .slice(0, limit)
  .map((curve) => {
    used.add(curve.uid + curve.name);
    return { ...curve, kind: "interesting" as const };
  });

const loops = pick(
  (curve) => curve.gesture.crossings >= 2,
  (a, b) => b.enclosed - a.enclosed || b.gesture.crossings - a.gesture.crossings,
  10,
);
const cusps = pick(
  (curve) => curve.gesture.crossings < 2 && curve.minSpeed < 0.01,
  (a, b) => b.maxCurvature - a.maxCurvature,
  12,
);
const tight = pick(
  (curve) => curve.gesture.crossings < 2 && curve.minSpeed >= 0.01,
  (a, b) => b.maxCurvature - a.maxCurvature,
  20,
);
const kept: Candidate[] = [...loops, ...cusps, ...tight];

// then the representative families, in the interleaved order built above
for (const curve of scored) {
  if (used.has(curve.uid + curve.name)) continue;
  used.add(curve.uid + curve.name);
  kept.push({ ...curve, kind: "representative" });
  if (kept.length >= 40 + LIMIT) break;
}

if (kept.length < 40 + LIMIT) {
  // say so rather than pretend the set is full; the operator asked for ~100 families
  console.warn(`only ${kept.length} distinct curves found, wanted ${40 + LIMIT}`);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const manifest: {
  format: "curve-lab.autodraw/1";
  count: number;
  note: string;
  curves: {
    uid: string;
    name: string;
    family: string;
    fullness: string;
    file: string;
    points: [number, number][];
    gesture: ReturnType<typeof gesture>;
    kind: "interesting" | "representative";
    minSpeed: number | null;
    maxCurvature: number | null;
    enclosed: number;
    rating: ReturnType<typeof rateCurve>;
    formula: string;
  }[];
} = {
  format: "curve-lab.autodraw/1",
  count: kept.length,
  note: "Written by scripts/autodraw-quintics.ts; each file is the lab's own save format.",
  curves: [],
};

kept.forEach((candidate, index) => {
  const uid = `q6-auto-${String(index + 1).padStart(4, "0")}`;
  const file = `${uid}.quintic.json`;
  const formula = toLabFormula(candidate.points);
  const view = {
    width: { ends: 1, middle: 14, peak: 0.5, peakName: "middle", power: 1 },
    fullness: "1/1",
    join: "g1" as const,
    base: null,
  };
  writeFileSync(
    join(OUT, file),
    JSON.stringify(buildLabFile([candidate.points], view, {
      uid,
      name: candidate.name,
      family: candidate.family,
      formula,
    }), null, 2) + "\n",
  );
  manifest.curves.push({
    uid,
    name: candidate.name,
    family: candidate.family,
    fullness: candidate.fullness,
    file,
    points: candidate.points.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]),
    gesture: gesture(candidate.points),
    kind: candidate.kind,
    minSpeed: candidate.minSpeed ?? null,
    maxCurvature: Number.isFinite(candidate.maxCurvature ?? 0) ? (candidate.maxCurvature ?? null) : null,
    enclosed: Math.round(enclosedArea(candidate.points, 128, 400).fraction * 1000) / 1000,
    rating: (({ score, stars, why }) => ({ score, stars, why }))(rateCurve(candidate.points)),
    formula: formula.text.split("\n")[0],
  });
});

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const families = new Set(manifest.curves.map((c) => c.family));
const crossing = manifest.curves.filter((c) => c.gesture.crossings > 0).length;
const inflecting = manifest.curves.filter((c) => c.gesture.inflections > 0).length;
const hard = manifest.curves.filter((c) => c.kind === "interesting");
const cusped = hard.filter((c) => (c.minSpeed ?? 1) < 0.01).length;
console.log(`${manifest.curves.length} curves (${hard.length} interesting first), ${families.size} families, ` +
  `${crossing} cross themselves, ${cusped} are cusps, ${inflecting} inflect · ${OUT}`);
