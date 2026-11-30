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
import { blendFullness, gesture, plainFormula, type Point } from "../app/src/lib/quintic-lab.ts";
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

/** Scale a curve to the pad, centred, so every file draws at the pad's size. */
function fitToPad(points: Point[]): Point[] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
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

type Candidate = { uid: string; name: string; family: string; fullness: string; points: Point[] };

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

const kept: Candidate[] = [];
const seenGesture = new Set<string>();
const seenShape = new Set<string>();
for (const candidate of candidates) {
  if (kept.length >= LIMIT) break;
  const shape = shapeKey(candidate.points);
  const sign = gestureKey(candidate.points);
  if (seenShape.has(shape) || seenGesture.has(sign)) continue;
  seenShape.add(shape);
  seenGesture.add(sign);
  kept.push(candidate);
}

if (kept.length < LIMIT) {
  // say so rather than pretend the set is full; the operator asked for ~100
  console.warn(`only ${kept.length} distinct curves found out of ${candidates.length}`);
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
    formula: formula.text.split("\n")[0],
  });
});

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const families = new Set(manifest.curves.map((c) => c.family));
const crossing = manifest.curves.filter((c) => c.gesture.crossings > 0).length;
const inflecting = manifest.curves.filter((c) => c.gesture.inflections > 0).length;
console.log(`${manifest.curves.length} curves, ${families.size} families, ` +
  `${crossing} cross themselves, ${inflecting} inflect · ${OUT}`);
