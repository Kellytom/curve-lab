/**
 * Say what a quintic Bézier actually is, from its own numbers.
 *
 *   node scripts/analyze-quintic.ts "7,9 4,8 3,12 8,0 0,10 5,8"
 *
 * Prints the two polynomials, where x and y stop increasing, where the
 * curvature changes sign, whether the curve crosses itself or has a cusp,
 * and the speed at the slowest and fastest points. All roots are found by
 * sampling and bisection in [0,1]; a report of "none" is a measurement at the
 * resolution stated, not a proof.
 */
import { quinticAt } from "../scripts/lib/quintic-geometry.ts";
import type { Point } from "../scripts/lib/quintic-geometry.ts";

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

const binomial = [1, 5, 10, 10, 5, 1];

/** Coefficients of the power basis for a coordinate, a0 + a1 t + ... + a5 t^5. */
function powerBasis(values: number[]): number[] {
  const n = values.length - 1;
  const out = new Array<number>(n + 1).fill(0);
  const choose = (a: number, b: number): number => {
    let c = 1;
    for (let i = 0; i < b; i += 1) c = (c * (a - i)) / (i + 1);
    return Math.round(c);
  };
  for (let i = 0; i <= n; i += 1) {
    for (let k = 0; k <= n - i; k += 1) {
      // (1-t)^(n-i) t^i = sum_k C(n-i,k)(-1)^k t^(k+i)
      out[i + k] += values[i] * choose(n, i) * choose(n - i, k) * (k % 2 === 0 ? 1 : -1);
    }
  }
  return out;
}

const xs = points.map((p) => p[0]);
const ys = points.map((p) => p[1]);
const px = powerBasis(xs);
const py = powerBasis(ys);

function poly(c: number[], t: number): number {
  let sum = 0;
  for (let i = c.length - 1; i >= 0; i -= 1) sum = sum * t + c[i];
  return sum;
}
const derivative = (c: number[]): number[] => c.slice(1).map((v, i) => v * (i + 1));
const dpx = derivative(px);
const dpy = derivative(py);
const ddpx = derivative(dpx);
const ddpy = derivative(dpy);

const fmt = (v: number): string => (Math.abs(v) < 1e-9 ? "0" : v.toFixed(3));

function roots(c: number[]): number[] {
  const out: number[] = [];
  const n = 2000;
  let prevT = 0;
  let prev = poly(c, 0);
  for (let k = 1; k <= n; k += 1) {
    const t = k / n;
    const value = poly(c, t);
    if (prev === 0) out.push(prevT);
    else if (Math.sign(prev) !== Math.sign(value)) {
      let lo = prevT;
      let hi = t;
      for (let j = 0; j < 60; j += 1) {
        const mid = (lo + hi) / 2;
        if (Math.sign(poly(c, lo)) === Math.sign(poly(c, mid))) lo = mid;
        else hi = mid;
      }
      out.push((lo + hi) / 2);
    }
    prevT = t;
    prev = value;
  }
  return [...new Set(out.map((t) => Number(t.toFixed(6))))];
}

const speed = (t: number): number => Math.hypot(poly(dpx, t), poly(dpy, t));
const curvatureNumerator = (t: number): number =>
  poly(dpx, t) * poly(ddpy, t) - poly(dpy, t) * poly(ddpx, t);

function extrema(c: number[], label: string): void {
  const found = roots(c);
  if (found.length === 0) {
    console.log(`${label} is monotone on [0,1] (no turning point)`);
    return;
  }
  for (const t of found) {
    const p = quinticAt(points, t);
    console.log(`${label} turns at t=${t.toFixed(3)} → (${p[0].toFixed(2)}, ${p[1].toFixed(2)})`);
  }
}

console.log("curve:", points.map((p) => `(${p[0]},${p[1]})`).join(" "));
console.log(`x(t) = ${px.map((v, i) => (i ? `${fmt(v)}t^${i}` : fmt(v))).join(" + ")}`);
console.log(`y(t) = ${py.map((v, i) => (i ? `${fmt(v)}t^${i}` : fmt(v))).join(" + ")}`);
console.log("");

extrema(dpx, "x");
extrema(dpy, "y");
console.log("");

const flex: number[] = [];
{
  const n = 2000;
  let prevT = 0;
  let prev = curvatureNumerator(0);
  for (let k = 1; k <= n; k += 1) {
    const t = k / n;
    const value = curvatureNumerator(t);
    if (Math.sign(prev) !== Math.sign(value) && value !== 0 && prev !== 0) {
      let lo = prevT;
      let hi = t;
      for (let j = 0; j < 60; j += 1) {
        const mid = (lo + hi) / 2;
        if (Math.sign(curvatureNumerator(lo)) === Math.sign(curvatureNumerator(mid))) lo = mid;
        else hi = mid;
      }
      flex.push((lo + hi) / 2);
    }
    prevT = t;
    prev = value;
  }
}
console.log(flex.length
  ? `inflections at t = ${flex.map((t) => t.toFixed(3)).join(", ")}`
  : "no inflection: the curvature keeps one sign");

const speedAt = Array.from({ length: 1001 }, (_, k) => ({ t: k / 1000, s: speed(k / 1000) }));
const slow = speedAt.reduce((a, b) => (b.s < a.s ? b : a));
const fast = speedAt.reduce((a, b) => (b.s > a.s ? b : a));
console.log(`speed: slowest ${slow.s.toFixed(3)} at t=${slow.t.toFixed(3)}, ` +
  `fastest ${fast.s.toFixed(3)} at t=${fast.t.toFixed(3)}`);

// self-intersections: pairs of samples that are close but far apart in t
const samples = Array.from({ length: 401 }, (_, k) => ({ t: k / 400, p: quinticAt(points, k / 400) }));
let crossings = 0;
const crossingPoints: string[] = [];
for (let i = 0; i < samples.length; i += 1) {
  for (let j = i + 30; j < samples.length; j += 1) {
    const a = samples[i].p;
    const b = samples[j].p;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) {
      crossings += 1;
      if (crossingPoints.length < 4) {
        crossingPoints.push(`(${a[0].toFixed(2)},${a[1].toFixed(2)}) at t ${samples[i].t.toFixed(2)} and ${samples[j].t.toFixed(2)}`);
      }
    }
  }
}
console.log(crossings
  ? `self-crossing near ${crossingPoints.join("; ")}`
  : "no self-crossing found at 1/400 resolution");

const xsAll = Array.from({ length: 401 }, (_, k) => quinticAt(points, k / 400)[0]);
const ysAll = Array.from({ length: 401 }, (_, k) => quinticAt(points, k / 400)[1]);
console.log(`extent: x ${Math.min(...xsAll).toFixed(2)}..${Math.max(...xsAll).toFixed(2)}, ` +
  `y ${Math.min(...ysAll).toFixed(2)}..${Math.max(...ysAll).toFixed(2)}`);
