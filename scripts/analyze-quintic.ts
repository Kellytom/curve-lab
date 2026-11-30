/**
 * Say what a quintic Bézier actually is, from its own numbers.
 *
 *   node scripts/analyze-quintic.ts "7,9 4,8 3,12 8,0 0,10 5,8"
 *
 * Prints the two polynomials, where x and y stop increasing, where the
 * curvature changes sign, whether the curve crosses itself or has a cusp,
 * and the speed at the slowest and fastest points.
 *
 * The turning points, the inflections and the crossing count are not computed
 * here: they come from `app/src/lib/quintic-lab.ts` (`quinticShape`,
 * `selfCrossings`), the same functions `gesture()` counts, so this report and
 * the family picker cannot disagree. Roots are found by sampling and bisection
 * in [0,1]; a report of "none" is a measurement at the resolution stated, not a
 * proof.
 */
import {
  polynomialAt,
  powerBasis,
  quinticAt,
  quinticShape,
  selfCrossings,
  type Point,
} from "../app/src/lib/quintic-lab.ts";

const raw = process.argv.slice(2).join(" ").trim();
const points: Point[] = raw.split(/\s+/).filter(Boolean).map((pair) => {
  const [x, y] = pair.split(",").map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    console.error(`not a point: ${pair}`);
    process.exit(1);
  }
  return [x, y];
});
if (points.length !== 6) {
  console.error('usage: node scripts/analyze-quintic.ts "7,9 4,8 3,12 8,0 0,10 5,8"');
  process.exit(1);
}

const px = powerBasis(points.map((p) => p[0]));
const py = powerBasis(points.map((p) => p[1]));
const dpx = px.slice(1).map((v, i) => v * (i + 1));
const dpy = py.slice(1).map((v, i) => v * (i + 1));

const fmt = (v: number): string => (Math.abs(v) < 1e-9 ? "0" : v.toFixed(3));

const speed = (t: number): number => Math.hypot(polynomialAt(dpx, t), polynomialAt(dpy, t));

function extrema(roots: number[], label: string): void {
  if (roots.length === 0) {
    console.log(`${label} is monotone on [0,1] (no turning point)`);
    return;
  }
  for (const t of roots) {
    const p = quinticAt(points, t);
    console.log(`${label} turns at t=${t.toFixed(3)} → (${p[0].toFixed(2)}, ${p[1].toFixed(2)})`);
  }
}

const shape = quinticShape(points);

console.log("curve:", points.map((p) => `(${p[0]},${p[1]})`).join(" "));
console.log(`x(t) = ${px.map((v, i) => (i ? `${fmt(v)}t^${i}` : fmt(v))).join(" + ")}`);
console.log(`y(t) = ${py.map((v, i) => (i ? `${fmt(v)}t^${i}` : fmt(v))).join(" + ")}`);
console.log("");

extrema(shape.xTurns, "x");
extrema(shape.yTurns, "y");
console.log("");

const flex = shape.inflections;
console.log(flex.length
  ? `inflections at t = ${flex.map((t) => t.toFixed(3)).join(", ")}`
  : "no inflection: the curvature keeps one sign");

const speedAt = Array.from({ length: 1001 }, (_, k) => ({ t: k / 1000, s: speed(k / 1000) }));
const slow = speedAt.reduce((a, b) => (b.s < a.s ? b : a));
const fast = speedAt.reduce((a, b) => (b.s > a.s ? b : a));
console.log(`speed: slowest ${slow.s.toFixed(3)} at t=${slow.t.toFixed(3)}, ` +
  `fastest ${fast.s.toFixed(3)} at t=${fast.t.toFixed(3)}`);

// The count comes from the shared intersection counter; the location is found
// here so the line can say where, at 1/400 resolution.
const crossings = selfCrossings(points);
const samples = Array.from({ length: 401 }, (_, k) => ({ t: k / 400, p: quinticAt(points, k / 400) }));
const places: string[] = [];
for (let i = 0; i < samples.length && places.length < 4; i += 1) {
  for (let j = i + 30; j < samples.length && places.length < 4; j += 1) {
    const a = samples[i].p;
    const b = samples[j].p;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) {
      places.push(`(${a[0].toFixed(2)},${a[1].toFixed(2)}) at t ${samples[i].t.toFixed(2)} and ${samples[j].t.toFixed(2)}`);
    }
  }
}
console.log(crossings
  ? `self-crossing ${places.length ? `near ${places.join("; ")}` : `× ${crossings}`}`
  : "no self-crossing found at 1/400 resolution");

const xsAll = Array.from({ length: 401 }, (_, k) => quinticAt(points, k / 400)[0]);
const ysAll = Array.from({ length: 401 }, (_, k) => quinticAt(points, k / 400)[1]);
console.log(`extent: x ${Math.min(...xsAll).toFixed(2)}..${Math.max(...xsAll).toFixed(2)}, ` +
  `y ${Math.min(...ysAll).toFixed(2)}..${Math.max(...ysAll).toFixed(2)}`);
