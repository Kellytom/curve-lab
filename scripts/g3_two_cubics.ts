/**
 * What G3 at a two-cubic join costs the curve.
 *
 *   node scripts/g3_two_cubics.ts
 *
 * Two cubics that meet at a point can be made to agree in curvature and in the
 * *rate* of curvature (G2 and G3) by moving the two handles at the join. This
 * script does that solve for every base quintic on the sheet, then measures how
 * far the resulting pair is from the quintic it was made from.
 *
 * The answer is the reason the sandbox draws a G1 chain and prints its Δκ and
 * Δκ′ instead of claiming G3: the G3 pair leaves the curve (see the last
 * column). The one case that is exact is a quintic that is degree-elevated from
 * a cubic, where the pair is a single cubic.
 */
import {
  QUINTIC_BASES,
  type QuinticBase,
} from "../app/src/lib/quintic-bases.ts";
import {
  cubicCurvature,
  cubicCurvatureRate,
  quinticAt,
  quinticDerivative,
  type Point,
} from "../scripts/lib/quintic-geometry.ts";

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
const len = (a: Point): number => Math.hypot(a[0], a[1]);
const unit = (a: Point): Point => mul(a, 1 / len(a));

/** Worst distance between a two-piece cubic pair and its quintic. */
function pairError(pair: Point[][], points: Point[], samples = 400): number {
  let worst = 0;
  for (let k = 0; k <= samples; k += 1) {
    const t = k / samples;
    const truth = quinticAt(points, t);
    const s = t < 0.5 ? 0 : 1;
    const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const c = pair[s];
    const v = 1 - u;
    const x = [1, 3, 3, 1].reduce((sum, w, i) => sum + w * v ** (3 - i) * u ** i * c[i][0], 0);
    const y = [1, 3, 3, 1].reduce((sum, w, i) => sum + w * v ** (3 - i) * u ** i * c[i][1], 0);
    worst = Math.max(worst, Math.hypot(x - truth[0], y - truth[1]));
  }
  return worst;
}

/** A G1 pair: each half is the Hermite cubic with the quintic's end tangents. */
function g1Pair(points: Point[]): Point[][] {
  const half = (a: Point, b: Point, da: Point, db: Point): Point[] => [
    a,
    add(a, mul(da, 1 / 6)),
    add(b, mul(db, -1 / 6)),
    b,
  ];
  const a = points;
  const mid = quinticAt(a, 0.5);
  return [
    half(a[0], mid, quinticDerivative(a, 0), quinticDerivative(a, 0.5)),
    half(mid, a[5], quinticDerivative(a, 0.5), quinticDerivative(a, 1)),
  ];
}

function solve2(m: number[][], r: number[]): [number, number] {
  const a = m.map((row) => row.slice());
  const b = r.slice();
  for (let col = 0; col < 2; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < 2; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const d = a[col][col];
    for (let j = col; j < 2; j += 1) a[col][j] /= d;
    b[col] /= d;
    for (let row = 0; row < 2; row += 1) {
      if (row === col) continue;
      const f = a[row][col];
      for (let j = col; j < 2; j += 1) a[row][j] -= f * a[col][j];
      b[row] -= f * b[col];
    }
  }
  return [b[0], b[1]];
}

type Solved = { pair: Point[][]; residual: number };

/** Newton on the two join handles until Δκ and Δκ′ vanish. */
function g3Pair(points: Point[]): Solved {
  const mid = quinticAt(points, 0.5);
  const t0 = unit(quinticDerivative(points, 0));
  const t5 = unit(quinticDerivative(points, 1));
  const tj = unit(quinticDerivative(points, 0.5));
  // Each cubic's parameter runs over half the quintic's interval, so the
  // handle for the global derivative d is d / 2 / 3.
  const h0 = len(quinticDerivative(points, 0)) / 6;
  const h5 = len(quinticDerivative(points, 1)) / 6;
  const left = (hL: number): Point[] => [
    points[0],
    add(points[0], mul(t0, h0)),
    add(mid, mul(tj, -hL)),
    mid,
  ];
  const right = (hR: number): Point[] => [
    mid,
    add(mid, mul(tj, hR)),
    add(points[5], mul(t5, -h5)),
    points[5],
  ];
  const f = (hL: number, hR: number): [number, number] => [
    cubicCurvature(left(hL), 1) - cubicCurvature(right(hR), 0),
    cubicCurvatureRate(left(hL), 1) - cubicCurvatureRate(right(hR), 0),
  ];

  let hL = len(quinticDerivative(points, 0.5)) / 6;
  let hR = hL;
  let best = { hL, hR, norm: Number.POSITIVE_INFINITY };
  for (let step = 0; step < 40; step += 1) {
    const here = f(hL, hR);
    const norm = Math.abs(here[0]) + Math.abs(here[1]);
    if (norm < best.norm) best = { hL, hR, norm };
    if (norm < 1e-12) break;
    const e1 = hL * 1e-4 + 1e-9;
    const e2 = hR * 1e-4 + 1e-9;
    const fl = f(hL + e1, hR);
    const fr = f(hL, hR + e2);
    const jac = [
      [(fl[0] - here[0]) / e1, (fr[0] - here[0]) / e2],
      [(fl[1] - here[1]) / e1, (fr[1] - here[1]) / e2],
    ];
    const [dl, dr] = solve2(jac, [-here[0], -here[1]]);
    const scale = Math.max(Math.abs(dl) / (hL || 1), Math.abs(dr) / (hR || 1));
    const damp = scale > 0.5 ? 0.5 / scale : 1;
    hL = Math.max(1e-6, hL + dl * damp);
    hR = Math.max(1e-6, hR + dr * damp);
    if (!Number.isFinite(hL) || !Number.isFinite(hR)) break;
  }
  return { pair: [left(best.hL), right(best.hR)], residual: best.norm };
}

const num = (value: number): string =>
  value === 0 ? "0" : value >= 1 ? value.toFixed(1) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");

console.log("G3 at the middle join of a two-cubic chain, per base curve (sheet units, px)");
console.log("base                | residual (Δκ + Δκ′) | G1 pair error | G3 pair error");
for (const base of QUINTIC_BASES as QuinticBase[]) {
  const solved = g3Pair(base.control);
  const g1 = pairError(g1Pair(base.control), base.control);
  const g3 = pairError(solved.pair, base.control);
  console.log(
    `${base.uid.padEnd(19)} | ${solved.residual.toExponential(2).padStart(19)} | ` +
    `${num(g1).padStart(13)} | ${num(g3)}`,
  );
}
