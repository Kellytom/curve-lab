/**
 * app/src/lib/catalogue-family.ts — the chosen curves rebuilt from their own formulae.
 *
 * Every curve in the collection is a formula, not a sampled path: the record carries the
 * formula (a speed pair, a Bernstein control set, a family definition, or the hybrid's
 * `p`, `q`, `block` and cut) and the stored path is a product of it. This module writes
 * the formula down exactly, in fractions, and offers it as an interval of a parameter
 * that runs over the whole curve or over a named cut.
 *
 * Two shapes are here:
 *
 *   - **a polynomial in t** (the septic and solved-crossing families): x and y are
 *     power-basis rows on t ∈ [−1,1], the same object the speed rows integrate to;
 *   - **an image of the rational circle** (the hybrid, its double, the walker maps and
 *     the mobiles): C = (1−t²)/(1+t²), S = 2t/(1+t²), and x, y are polynomials in C and
 *     S. The circle is exact for every rational t and the curve closes at t = ∞.
 *
 * The projective map u = t/(1+t) brings t = ∞ to u = 1, so one chart covers t ∈ [0,∞]
 * and its mirror covers t ∈ [−∞,0]; both are exact rational Béziers. The cubic chain is
 * fitted to each span with a measured error, because a rational curve is not a
 * polynomial and no cubic reproduces it exactly.
 */
import {
  type Qa,
  ZERO,
  ONE,
  q,
  qmul,
  qadd,
  qsub,
  qneg,
  rat,
  num,
  polyMul,
  polyAdd,
  polySub,
  polyScale,
  polyPow,
  polyMirrorParameter,
} from "./exact-rational.ts";

// ---------------------------------------------------------------- a rational point

/** x = xh(t)/w(t), y = yh(t)/w(t), ascending; w > 0 on every chart below */
export interface RationalCurve {
  xh: Qa[];
  yh: Qa[];
  w: Qa[];
  formula: { x: string; y: string; box: string };
  note?: string;
}

const pt = (xh: Qa[], yh: Qa[], w: Qa[]) => ({ xh, yh, w });

const ptAdd = (a: { xh: Qa[]; yh: Qa[]; w: Qa[] }, b: { xh: Qa[]; yh: Qa[]; w: Qa[] }) =>
  pt(
    polyAdd(polyMul(a.xh, b.w), polyMul(b.xh, a.w)),
    polyAdd(polyMul(a.yh, b.w), polyMul(b.yh, a.w)),
    polyMul(a.w, b.w),
  );

const ptScale = (a: { xh: Qa[]; yh: Qa[]; w: Qa[] }, k: Qa) => pt(polyScale(a.xh, k), polyScale(a.yh, k), a.w);

/** the complex product (x1x2 − y1y2, x1y2 + y1x2): the circle's own multiplication */
const ptComplex = (a: { xh: Qa[]; yh: Qa[]; w: Qa[] }, b: { xh: Qa[]; yh: Qa[]; w: Qa[] }) =>
  pt(
    polySub(polyMul(a.xh, b.xh), polyMul(a.yh, b.yh)),
    polyAdd(polyMul(a.xh, b.yh), polyMul(a.yh, b.xh)),
    polyMul(a.w, b.w),
  );

// 1 − t², 2t, 1 + t²
const A = [ONE, ZERO, q(-1n)];
const B = [ZERO, q(2n)];
const D = [ONE, ZERO, ONE];
const T2 = [ZERO, ZERO, ONE];

/** C(t) = (1 − t²)/(1 + t²), the rational cosine, as the point (C, 0) */
const circleX = () => pt(A, [ZERO], D);
/** S(t) = 2t/(1 + t²), the rational sine, as the point (0, S) */
const circleY = () => pt([ZERO], B, D);
/** R(t) = C + iS, the whole complex circle point, for a complex power */
const circleComplex = () => pt(A, B, D);

/** R(k·t), the same circle walked k times as fast: (1 − k²t², 2kt) over (1 + k²t²) */
const circleAt = (k: number) => {
  const kq = rat(k);
  const k2 = qmul(kq, kq);
  return pt(polySub([ONE], polyScale(T2, k2)), polyScale([ZERO, ONE], qmul(rat(2), kq)), polyAdd([ONE], polyScale(T2, k2)));
};

// ---------------------------------------------------------------- the hybrid

/** the middle-term blocks of scripts/make_wonkies.py — one table, read by the rebuild */
export const BLOCKS: Record<string, Array<[number, number, number]>> = {
  quadratic: [[2, 1, 1]],
  cubic: [
    [3, 2, 1],
    [3, 1, 2],
  ],
  "quintic-central": [
    [10, 3, 2],
    [10, 2, 3],
  ],
  "quintic-all-four": [
    [5, 4, 1],
    [10, 3, 2],
    [10, 2, 3],
    [5, 1, 4],
  ],
  "cubic-and-quintic": [
    [3, 2, 1],
    [3, 1, 2],
    [5, 4, 1],
    [10, 3, 2],
    [10, 2, 3],
    [5, 1, 4],
  ],
  "every-term": [
    [2, 1, 1],
    [3, 2, 1],
    [3, 1, 2],
    [5, 4, 1],
    [10, 3, 2],
    [10, 2, 3],
    [5, 1, 4],
  ],
};

/**
 * x = C^p · P, y = S^q · P with P = x² + y² + Σ c·x^a·y^b, the wonk's "radius" scale.
 *
 * A term c·x^a·y^b is c·A^(ap)·B^(bq) over D^(ap+bq), so the common denominator is
 * D^M and the numerator is built once. The curve's degree is 2·(max(p,q) + M).
 */
export function hybridCurve(p: number, qn: number, block: string): RationalCurve {
  const terms: Array<[number, number, number]> = [[1, 2, 0], [1, 0, 2], ...(BLOCKS[block] ?? [])];
  const exponent = (a: number, b: number) => a * p + b * qn;
  const M = Math.max(...terms.map(([, a, b]) => exponent(a, b)));
  const Ap = polyPow(A, p);
  const Bq = polyPow(B, qn);
  const DQ = polyPow(D, M);

  let N = [ZERO];
  for (const [c, a, b] of terms) {
    const numerator = polyScale(polyMul(polyPow(A, a * p), polyPow(B, b * qn)), rat(c));
    N = polyAdd(N, polyMul(numerator, polyPow(D, M - exponent(a, b))));
  }
  const Q = Math.max(p, qn) + M;
  const W = polyPow(D, Q);
  const X = polyMul(polyMul(Ap, N), polyPow(D, Q - (p + M)));
  const Y = polyMul(polyMul(Bq, N), polyPow(D, Q - (qn + M)));

  const middle = ["x² + y²", ...(BLOCKS[block] ?? []).map(([c, a, b]) => `${c === 1 ? "" : c}x^${a}y^${b}`)].join(" + ");
  return {
    xh: X,
    yh: Y,
    w: W,
    formula: {
      x: `x = C(t)^${p} · P`,
      y: `y = S(t)^${qn} · P`,
      box: `C = (1 − t²)/(1 + t²), S = 2t/(1 + t²), P = ${middle}; t over the whole circle`,
    },
  };
}

// ---------------------------------------------------------------- the walker maps

/** the two walker maps of scripts/character_search.py, whose screens the operator kept */
export function walkerCurve(kind: "lens" | "four-fold"): RationalCurve {
  const D3 = polyPow(D, 3);
  const xNum = polySub(polyMul(A, polyPow(D, 2)), polyMul(A, polyPow(B, 2)));
  const yNum =
    kind === "lens"
      ? polyMul(B, polyPow(D, 2))
      : polySub(polyMul(B, polyPow(D, 2)), polyMul(B, polyPow(A, 2)));
  return {
    xh: xNum,
    yh: yNum,
    w: D3,
    formula:
      kind === "lens"
        ? { x: "x = X(1 − Y²)", y: "y = Y", box: "X = (1 − t²)/(1 + t²), Y = 2t/(1 + t²); t over the whole circle" }
        : { x: "x = X(1 − Y²)", y: "y = Y(1 − X²)", box: "X = (1 − t²)/(1 + t²), Y = 2t/(1 + t²); t over the whole circle" },
  };
}

// ---------------------------------------------------------------- the mobiles

/** "3/4" → an exact fraction; a plain number is read as itself */
export const parseQ = (text: string | number): Qa => {
  if (typeof text === "number") return Number.isInteger(text) ? q(BigInt(text)) : rat(Math.round(text * 1e9), 1e9);
  const [a, b] = String(text).split("/");
  return q(BigInt(a), BigInt(b ?? "1"));
};

const TILTS: Record<string, [Qa, Qa]> = {
  "3-4-5": [rat(4, 5), rat(3, 5)],
  "5-12-13": [rat(12, 13), rat(5, 13)],
  "8-15-17": [rat(15, 17), rat(8, 17)],
  flat: [ONE, ZERO],
};

/** Σ amplitude · tilt · R(t)^rate, the mobile of scripts/mobile_exact.py */
export function vaneCurve(vanes: Array<{ amplitude: string; rate: number; tilt: string }>): RationalCurve {
  let sum = pt([ZERO], [ZERO], [ONE]);
  for (const v of vanes) {
    const rho = TILTS[v.tilt];
    if (!rho) throw new Error(`unknown tilt ${v.tilt}`);
    let vane = circleComplex();
    for (let i = 1; i < v.rate; i++) vane = ptComplex(vane, circleComplex());
    const amp = parseQ(v.amplitude);
    const xh = polyScale(polyAdd(polyScale(vane.xh, rho[0]), polyScale(vane.yh, qneg(rho[1]))), amp);
    const yh = polyScale(polyAdd(polyScale(vane.xh, rho[1]), polyScale(vane.yh, rho[0])), amp);
    sum = ptAdd(sum, pt(xh, yh, vane.w));
  }
  const middle = vanes.map((v) => `${v.amplitude}·${v.tilt}·R^${v.rate}`).join(" + ");
  return {
    xh: sum.xh,
    yh: sum.yh,
    w: sum.w,
    formula: {
      x: `x = Re(${middle})`,
      y: `y = Im(${middle})`,
      box: "R(t) = ((1 − t²) + 2it)/(1 + t²); every vane is a rational rotation, no cos or sin",
    },
  };
}

/** r1·R(p·t) + r2·R(q·t), the two-vane mobile of workbench/mobile-curves.json */
export function twoVaneCurve(p: number, qn: number, r1 = 1, r2 = 1): RationalCurve {
  const sum = ptAdd(ptScale(circleAt(p), rat(r1)), ptScale(circleAt(qn), rat(r2)));
  return {
    xh: sum.xh,
    yh: sum.yh,
    w: sum.w,
    formula: {
      x: `x = ${r1}·Re(R(${p}t)) + ${r2}·Re(R(${qn}t))`,
      y: `y = ${r1}·Im(R(${p}t)) + ${r2}·Im(R(${qn}t))`,
      box: "R(kt) = ((1 − k²t²) + 2ikt)/(1 + k²t²); one lap closes the curve",
    },
    note: `a two-vane mobile at ${p} and ${qn} turns`,
  };
}

// ---------------------------------------------------------------- the polynomial families

/** the septic family of scripts/finder_rebuild.py: x = Q − P, y = Q + P on t ∈ [−1, 1] */
export function septicRows(spec: Record<string, string | number | undefined>) {
  const f = (key: string, fallback = 0) => parseQ((spec[key] as string | number | undefined) ?? fallback);
  const P = [ZERO, f("k", 1), ZERO, f("d"), ZERO, f("b"), ZERO, ONE];
  const Qr = [f("f"), ZERO, f("e"), ZERO, f("c"), ZERO, f("a"), ZERO];
  return { xRows: polySub(Qr, P), yRows: polyAdd(Qr, P) };
}

/** the solved-crossing family: the same two rows, built from the crossing's own coefficients */
export function solvedRows(definition: { coefficients: Record<string, string> }) {
  const c = definition.coefficients;
  const P = [ZERO, ONE, ZERO, parseQ(c.d), ZERO, ZERO, ZERO, ONE];
  const Qr = [ONE, ZERO, parseQ(c.e), ZERO, parseQ(c.c ?? "1")];
  const n = Math.max(P.length, Qr.length);
  const pad = (row: Qa[]) => [...row, ...Array.from({ length: n - row.length }, () => ZERO)];
  const Pp = pad(P);
  const Qp = pad(Qr);
  return { xRows: polySub(Qp, Pp), yRows: polyAdd(Qp, Pp) };
}

// ---------------------------------------------------------------- the projective charts

/** a homogeneous Bézier: the curve is (hx/w, hy/w) as u runs over [0,1] */
export interface HomogCurve {
  hx: Qa[];
  hy: Qa[];
  w: Qa[];
}

/** t = ±u/(1−u): the chart's control points are a_k / C(n,k), exact */
const projectiveControls = (a: Qa[]): Qa[] => {
  const n = a.length - 1;
  const binom = (k: number): bigint => {
    let r = 1n;
    for (let i = 0n; i < BigInt(k); i++) r = (r * (BigInt(n) - i)) / (i + 1n);
    return r;
  };
  return a.map((c, k) => (k === 0 || k === n ? c : qmul(c, q(1n, binom(k)))));
};

type FH = { hx: number[]; hy: number[]; w: number[] };

const toFloat = (c: HomogCurve): FH => ({ hx: c.hx.map(num), hy: c.hy.map(num), w: c.w.map(num) });

/** the chart's exact controls, made doubles once: the split arithmetic from here is drawing */
const chartOf = (curve: RationalCurve, sign: 1 | -1): FH => {
  const fix = (a: Qa[]) => (sign === 1 ? a : polyMirrorParameter(a));
  const n = Math.max(curve.xh.length, curve.yh.length, curve.w.length);
  const pad = (a: Qa[]) => [...a, ...Array.from({ length: n - a.length }, () => ZERO)];
  return toFloat({
    hx: projectiveControls(pad(fix(curve.xh))),
    hy: projectiveControls(pad(fix(curve.yh))),
    w: projectiveControls(pad(fix(curve.w))),
  });
};

/** the piece of a chart from u0 to u1, u0 < u1, in the drawing's own doubles */
const subCurve = (c: FH, u0: number, u1: number): FH => {
  let part = c;
  if (u0 > 0) part = splitF(c, u0).right;
  const local = u1 >= 1 ? 1 : (u1 - u0) / (1 - u0);
  return splitF(part, local).left;
};

const reversed = (c: FH): FH => ({
  hx: [...c.hx].reverse(),
  hy: [...c.hy].reverse(),
  w: [...c.w].reverse(),
});

export interface ChartSegment {
  curve: FH;
  sign: 1 | -1;
  ua: number;
  ub: number;
}

/** t from a chart's u: u = |t|/(1+|t|), so |t| = u/(1−u) */
export const parameterAt = (sign: 1 | -1, u: number): number => {
  if (u >= 1) return sign === 1 ? Infinity : -Infinity;
  const s = u / (1 - u);
  return sign === 1 ? s : -s;
};

/**
 * The piece of the curve between two parameter values, in t order. Either end may be
 * ±Infinity. At most two charts are used, one per side of t = 0, and each is exact.
 */
export function rationalInterval(curve: RationalCurve, t0: number, t1: number): ChartSegment[] {
  const lo = Math.min(t0, t1);
  const hi = Math.max(t0, t1);
  const uOf = (s: number): number => (Number.isFinite(s) ? s / (1 + s) : 1);
  const parts: Array<{ sign: 1 | -1; a: number; b: number }> = [];
  if (lo < 0) parts.push({ sign: -1, a: lo, b: Math.min(hi, 0) });
  if (hi > 0) parts.push({ sign: 1, a: Math.max(lo, 0), b: hi });

  const out: ChartSegment[] = [];
  for (const part of parts) {
    const uA = uOf(Math.abs(part.a));
    const uB = uOf(Math.abs(part.b));
    const down = uA > uB;
    const uLo = down ? uB : uA;
    const uHi = down ? uA : uB;
    const seg = subCurve(chartOf(curve, part.sign), uLo, uHi);
    out.push({ curve: down ? reversed(seg) : seg, sign: part.sign, ua: down ? uHi : uLo, ub: down ? uLo : uHi });
  }
  if (t0 > t1) return out.reverse().map((s) => ({ ...s, curve: reversed(s.curve), ua: s.ub, ub: s.ua }));
  return out;
}

// ---------------------------------------------------------------- the fitted cubics

/** de Casteljau on all three arrays at once: the curve in doubles */
const splitF = (c: FH, u: number): { left: FH; right: FH } => {
  const one = (arr: number[]) => {
    let work = [...arr];
    const n = work.length - 1;
    const left = [work[0]];
    const right = [work[n]];
    for (let level = 1; level <= n; level++) {
      for (let i = 0; i < n - level + 1; i++) work[i] = (1 - u) * work[i] + u * work[i + 1];
      left.push(work[0]);
      right.unshift(work[n - level]);
    }
    return { left, right };
  };
  const x = one(c.hx);
  const y = one(c.hy);
  const w = one(c.w);
  return { left: { hx: x.left, hy: y.left, w: w.left }, right: { hx: x.right, hy: y.right, w: w.right } };
};

const evalF = (c: FH, u: number): [number, number] => {
  const s = splitF(c, u);
  const n = s.left.hx.length - 1;
  return [s.left.hx[n] / s.left.w[n], s.left.hy[n] / s.left.w[n]];
};

/** the cubic through a rational span's ends and end tangents; handle lengths from the weights */
const cubicOf = (c: FH): Array<[number, number]> => {
  const n = c.hx.length - 1;
  const px = c.hx.map((v, i) => v / c.w[i]);
  const py = c.hy.map((v, i) => v / c.w[i]);
  const p0: [number, number] = [px[0], py[0]];
  const pn: [number, number] = [px[n], py[n]];
  const s0 = (n * c.w[1]) / c.w[0];
  const s1 = (n * c.w[n - 1]) / c.w[n];
  return [
    p0,
    [p0[0] + (s0 * (px[1] - px[0])) / 3, p0[1] + (s0 * (py[1] - py[0])) / 3],
    [pn[0] - (s1 * (px[n] - px[n - 1])) / 3, pn[1] - (s1 * (py[n] - py[n - 1])) / 3],
    pn,
  ];
};

const cubicPoint = (c: Array<[number, number]>, u: number): [number, number] => {
  const s = 1 - u;
  const b = [s * s * s, 3 * s * s * u, 3 * s * u * u, u * u * u];
  return [
    b[0] * c[0][0] + b[1] * c[1][0] + b[2] * c[2][0] + b[3] * c[3][0],
    b[0] * c[0][1] + b[1] * c[1][1] + b[2] * c[2][1] + b[3] * c[3][1],
  ];
};

/** the measured error of the cubic against the exact rational span, at 65 points */
const measureError = (c: FH, cubic: Array<[number, number]>, reference: number): number => {
  let worst = 0;
  for (let i = 1; i < 65; i++) {
    const u = i / 65;
    const a = evalF(c, u);
    const b = cubicPoint(cubic, u);
    worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  return worst / reference;
};

export interface FittedSpan {
  cubic: Array<[number, number]>;
  error: number;
  u0: number;
  u1: number;
  tStart: number;
  tEnd: number;
}

/**
 * Fit cubic spans to an exact rational Bézier. The split rule is the measured error at
 * 65 points against half the tolerance, so the reported maximum has room on both sides
 * of a sample. A rational curve is not a polynomial, so there is no control-net bound to
 * quote; the exported file says the number is measured, not proved.
 */
export function fitRational(seg: ChartSegment, tol: number, reference: number): FittedSpan[] {
  return fitBody(seg.curve, seg.sign, seg.ua, seg.ub, tol, reference, 0);
}

function fitBody(body: FH, sign: 1 | -1, ua: number, ub: number, tol: number, reference: number, depth: number): FittedSpan[] {
  const cubic = cubicOf(body);
  const error = measureError(body, cubic, reference);
  if (error <= tol / 2 || depth > 26) {
    return [{ cubic, error, u0: ua, u1: ub, tStart: parameterAt(sign, ua), tEnd: parameterAt(sign, ub) }];
  }
  const mid = (ua + ub) / 2;
  const halves = splitF(body, 0.5);
  return [
    ...fitBody(halves.left, sign, ua, mid, tol, reference, depth + 1),
    ...fitBody(halves.right, sign, mid, ub, tol, reference, depth + 1),
  ];
}

/** sample a chart segment for the figure's own box */
export function sampleSegment(seg: ChartSegment, count = 400): Array<[number, number]> {
  const body = seg.curve;
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= count; i++) out.push(evalF(body, i / count));
  return out;
}

export { evalF, splitF };
