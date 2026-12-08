/**
 * scripts/export_cubic_chain.ts — a Chebyshev curve as a chain of cubics, for Inkscape.
 *
 * The pipeline the operator described (2026-12-08): keep both forms, convert the
 * Chebyshev to its exact Bézier, then divide and conquer — de Casteljau splits a
 * span exactly, a cubic matches its two ends and its two end tangents, and a span
 * whose measured error is too big is split and tried again. The exact curve is the
 * record; the cubics are the drawing; the worst error is printed.
 *
 *   node scripts/export_cubic_chain.ts
 *
 * Writes, for each curve, out/chebyshev/<name>.svg and <name>.json.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { elevate, powerToBezier, qText } from "../app/src/lib/bezier-form.ts";
import { chebRows } from "../app/src/lib/chebyshev-joins.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out", "chebyshev");
mkdirSync(out, { recursive: true });

type Qa = { n: bigint; d: bigint };
const q = (n: bigint, d = 1n): Qa => {
  if (d < 0n) [n, d] = [-n, -d];
  let a = n < 0n ? -n : n;
  let b = d;
  while (b) [a, b] = [b, a % b];
  const g = a || 1n;
  return { n: n / g, d: d / g };
};
const qadd = (a: Qa, b: Qa): Qa => q(a.n * b.d + b.n * a.d, a.d * b.d);
const qsub = (a: Qa, b: Qa): Qa => q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a: Qa, b: Qa): Qa => q(a.n * b.n, a.d * b.d);
const qdiv = (a: Qa, b: Qa): Qa => q(a.n * b.d, a.d * b.n);
const ZERO: Qa = q(0n);
const ONE: Qa = q(1n);
const num = (c: Qa): number => Number(c.n) / Number(c.d);

const polyMul = (a: Qa[], b: Qa[]): Qa[] => {
  const o = Array.from({ length: a.length + b.length - 1 }, () => ZERO);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) o[i + j] = qadd(o[i + j], qmul(a[i], b[j]));
  return o;
};
const polyAdd = (a: Qa[], b: Qa[]): Qa[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => qadd(a[i] ?? ZERO, b[i] ?? ZERO));
};
const polySub = (a: Qa[], b: Qa[]): Qa[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => qsub(a[i] ?? ZERO, b[i] ?? ZERO));
};

/** T_n(2u − 1): the Chebyshev curve on the Bézier's own interval u ∈ [0,1] */
function chebOnUnit(n: number): Qa[] {
  // build in t first, then substitute t = 2u − 1
  const t = chebRows(n).map((v) => q(BigInt(v)));
  let res: Qa[] = [ZERO];
  for (let i = t.length - 1; i >= 0; i--) {
    // res = res·(2u − 1) + t[i]
    const next = Array.from({ length: res.length + 1 }, () => ZERO);
    for (let j = 0; j < res.length; j++) {
      next[j + 1] = qadd(next[j + 1], qmul(res[j], q(2n)));
      next[j] = qadd(next[j], qmul(res[j], q(-1n)));
    }
    next[0] = qadd(next[0], t[i]);
    res = next;
  }
  return res;
}

/** the mixed pair of Fig. 14: u = 7(t−1/6)(t−1/2)(t−5/6), v = 7·U6, square rule */
function mixedOnUnit(): { x: Qa[]; y: Qa[] } {
  const U6 = [q(-1n), ZERO, q(24n), ZERO, q(-80n), ZERO, q(64n)];
  const v = U6.map((c) => qmul(c, q(7n)));
  let u: Qa[] = [ONE];
  for (const r of [q(1n, 6n), q(1n, 2n), q(5n, 6n)]) u = polyMul(u, [q(-r.n, r.d), ONE]);
  u = u.map((c) => qmul(c, q(7n)));
  const u2 = polyMul(u, u);
  const v2 = polyMul(v, v);
  const width = Math.max(u2.length, v2.length);
  const xp = Array.from({ length: width }, (_, i) => qsub(u2[i] ?? ZERO, v2[i] ?? ZERO));
  const yp = polyMul(u, v).map((c) => qmul(c, q(2n)));
  const integ = (a: Qa[]): Qa[] => [ZERO, ...a.map((c, i) => qdiv(c, q(BigInt(i + 1))))];
  return { x: integ(xp), y: integ(yp) };
}

type Pt = [number, number];
interface Span {
  controls: Pt[]; // Bernstein controls, degree n
  cubic: Pt[]; // the four-point cubic matching the ends and their tangents
  error: number;
  /** the span's parameter interval, in the curve's own t */
  u0: number;
  u1: number;
}

/** de Casteljau: the point at u, and the two exact halves */
function split(controls: Pt[], u: number): { point: Pt; left: Pt[]; right: Pt[] } {
  const n = controls.length - 1;
  let work = controls.map((p) => [...p] as Pt);
  const left: Pt[] = [[...work[0]] as Pt];
  const right: Pt[] = [[...work[n]] as Pt];
  for (let level = 1; level <= n; level++) {
    for (let i = 0; i < n - level + 1; i++) {
      work[i] = [
        (1 - u) * work[i][0] + u * work[i + 1][0],
        (1 - u) * work[i][1] + u * work[i + 1][1],
      ];
    }
    left.push([...work[0]] as Pt);
    right.unshift([...work[n - level]] as Pt);
  }
  return { point: work[0], left, right };
}

function evalBezier(controls: Pt[], u: number): Pt {
  return split(controls, u).point;
}

/** the cubic that matches the span's ends and its end tangents */
function cubicOf(controls: Pt[]): Pt[] {
  const n = controls.length - 1;
  const p0 = controls[0];
  const pn = controls[n];
  const d0: Pt = [controls[1][0] - p0[0], controls[1][1] - p0[1]];
  const dn: Pt = [pn[0] - controls[n - 1][0], pn[1] - controls[n - 1][1]];
  // a Bézier's end tangent is n·(P1−P0); the Hermite cubic takes a third of it
  const k = n / 3;
  return [
    [p0[0], p0[1]],
    [p0[0] + k * d0[0], p0[1] + k * d0[1]],
    [pn[0] - k * dn[0], pn[1] - k * dn[1]],
    [pn[0], pn[1]],
  ];
}

/** the measured error of the cubic against the exact span, and where it is worst */
function cubicError(controls: Pt[], cubic: Pt[], size: number): { error: number; at: number } {
  let worst = 0;
  let at = 0.5;
  for (let i = 1; i < 16; i++) {
    const u = i / 16;
    const a = evalBezier(controls, u);
    const b = evalBezier(cubic, u);
    const e = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (e > worst) {
      worst = e;
      at = u;
    }
  }
  return { error: worst / size, at };
}

/**
 * The proven per-span bound: a Bézier lies inside the box of its control points, so
 * the distance between a span and its cubic is at most the largest distance between
 * their control points once both are the same degree (raise the cubic to the span's
 * degree — exact). That is algebra on the control net, not a sample of the curve.
 */
function controlBound(span: Pt[], cubic: Pt[], size: number): number {
  const n = span.length - 1;
  const qx = cubic.map((p) => p[0]);
  const qy = cubic.map((p) => p[1]);
  const elev = (a: number[]): number[] => {
    let r: Array<{ n: bigint; d: bigint }> = a.map((v) => q(BigInt(Math.round(v * 1e9)), 1000000000n));
    while (r.length < n + 1) r = elevate(r);
    return r.map((c) => Number(c.n) / Number(c.d));
  };
  const ex = elev(qx);
  const ey = elev(qy);
  let worst = 0;
  for (let k = 0; k <= n; k++) worst = Math.max(worst, Math.hypot(ex[k] - span[k][0], ey[k] - span[k][1]));
  return worst / size;
}

/**
 * The curvature rule: split so that each span turns by at most `maxTurn` radians.
 *
 * A cubic matched to a span's ends and end tangents errs by an amount set by the
 * span's turning, not by its size: for an arc of radius R turning Δθ the radial
 * error is c(Δθ)·R with c falling very fast as Δθ shrinks (a quarter circle, 90°,
 * is the classic 0.00027·R; 30° is three orders smaller). So a fixed Δθ gives a
 * fixed quality on every curve, with no per-curve measurement and no halving
 * search. The measured error is kept as a check, not as the rule.
 */
function turnSplits(controls: Pt[], maxTurn: number, n = 4000): number[] {
  const deriv = controls.slice(1).map((p, i) => [p[0] - controls[i][0], p[1] - controls[i][1]] as Pt);
  const at = (u: number): Pt => {
    // derivative Bézier evaluated at u, scaled by the degree
    let work = deriv.map((p) => [...p] as Pt);
    const m = work.length;
    for (let level = 1; level < m; level++) {
      for (let i = 0; i < m - level; i++) {
        work[i] = [(1 - u) * work[i][0] + u * work[i + 1][0], (1 - u) * work[i][1] + u * work[i + 1][1]];
      }
    }
    const k = controls.length - 1;
    return [k * work[0][0], k * work[0][1]];
  };
  const us = Array.from({ length: n + 1 }, (_, i) => i / n);
  const angles = us.map((u) => {
    const [dx, dy] = at(u);
    return Math.atan2(dy, dx);
  });
  // unwrap
  const un: number[] = [angles[0]];
  for (let i = 1; i < angles.length; i++) {
    let d = angles[i] - angles[i - 1];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    un.push(un[i - 1] + d);
  }
  // accumulated unsigned turn
  const acc: number[] = [0];
  for (let i = 1; i < un.length; i++) acc.push(acc[i - 1] + Math.abs(un[i] - un[i - 1]));
  const total = acc[acc.length - 1];
  const pieces = Math.max(1, Math.ceil(total / maxTurn));
  const splits: number[] = [];
  let k = 1;
  for (let i = 1; i < acc.length && k < pieces; i++) {
    while (k < pieces && acc[i] >= k * (total / pieces)) {
      splits.push(us[i]);
      k += 1;
    }
  }
  return splits;
}

/** split the Bézier at the given increasing parameters, exactly (de Casteljau) */
function partition(controls: Pt[], us: number[]): Pt[][] {
  const pieces: Pt[][] = [];
  let rest = controls;
  let prev = 0;
  for (const u of us) {
    const local = (u - prev) / (1 - prev);
    const { left, right } = split(rest, local);
    pieces.push(left);
    rest = right;
    prev = u;
  }
  pieces.push(rest);
  return pieces;
}

function chain(controls: Pt[], tol: number, size: number, u0 = 0, u1 = 1, depth = 0): Span[] {
  const cubic = cubicOf(controls);
  const bound = controlBound(controls, cubic, size);
  if (bound <= tol || depth > 30) {
    const { error } = cubicError(controls, cubic, size);
    return [{ controls, cubic, error, u0, u1 }];
  }
  const mid = (u0 + u1) / 2;
  const { left, right } = split(controls, 0.5);
  return [
    ...chain(left, tol, size, u0, mid, depth + 1),
    ...chain(right, tol, size, mid, u1, depth + 1),
  ];
}

interface Export {
  name: string;
  formula: { x: string; y: string; box: string };
  xRows: Qa[];
  yRows: Qa[];
}

const exportsUnderTest: Export[] = [
  {
    name: "t47",
    formula: { x: "x = T4(2u−1)", y: "y = T7(2u−1)", box: "u ∈ [0,1] = the Chebyshev box t ∈ [−1,1]" },
    xRows: chebOnUnit(4),
    yRows: chebOnUnit(7),
  },
  {
    name: "t35",
    formula: { x: "x = T3(2u−1)", y: "y = T5(2u−1)", box: "u ∈ [0,1] = the Chebyshev box t ∈ [−1,1]" },
    xRows: chebOnUnit(3),
    yRows: chebOnUnit(5),
  },
  {
    name: "mixed14",
    formula: {
      x: "x = ∫(u² − v²), u = 7(t−1/6)(t−1/2)(t−5/6)",
      y: "y = ∫2uv, v = 7·U6",
      box: "t ∈ [0,1]",
    },
    ...(() => {
      const m = mixedOnUnit();
      return { xRows: m.x, yRows: m.y };
    })(),
  },
];

const TOL = 0.001; // 0.1% of the curve's own size

for (const spec of exportsUnderTest) {
  // both coordinates need one degree for a Bézier: elevate the shorter
  const bx = powerToBezier(spec.xRows);
  let by = powerToBezier(spec.yRows);
  while (by.length < bx.length) {
    by = (() => {
      const n = by.length - 1;
      const res = [by[0]];
      for (let k = 1; k <= n; k++) {
        const w = q(BigInt(k), BigInt(n + 1));
        res.push(qadd(qmul(w, by[k - 1]), qmul(qsub(ONE, w), by[k])));
      }
      res.push(by[n]);
      return res;
    })();
  }
  while (bx.length < by.length) {
    // the same elevation for x
    const n = bx.length - 1;
    const res = [bx[0]];
    for (let k = 1; k <= n; k++) {
      const w = q(BigInt(k), BigInt(n + 1));
      res.push(qadd(qmul(w, bx[k - 1]), qmul(qsub(ONE, w), bx[k])));
    }
    res.push(bx[n]);
    bx.push(...[]);
    bx.splice(0, bx.length, ...res);
  }
  const controls: Pt[] = bx.map((c, i) => [num(c), num(by[i])]);
  // the curve's size, for the relative tolerance
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i <= 800; i++) {
    const p = evalBezier(controls, i / 800);
    x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
  }
  const size = Math.max(x1 - x0, y1 - y0) || 1;

  // the turn comparison, at the angle the operator remembers (30° by default)
  const MAX_TURN = (Number(process.env.MAX_TURN ?? 30) * Math.PI) / 180;
  const turnUs = turnSplits(controls, MAX_TURN);
  const turnSpans = partition(controls, turnUs).map((p) => {
    const cubic = cubicOf(p);
    const { error } = cubicError(p, cubic, size);
    return { controls: p, cubic, error, u0: 0, u1: 0 };
  });

  // the exported chain: first cut evenly in θ (the Chebyshev clock), then halve on
  // the control bound inside each piece, recording every span's parameter interval
  const N0 = 8;
  const us = Array.from({ length: N0 - 1 }, (_, i) => (1 + Math.cos((Math.PI * (N0 - 1 - i)) / N0)) / 2);
  const seeds = partition(controls, us);
  const bounds = [...us, 1];
  const spans: Span[] = [];
  let prev = 0;
  for (let i = 0; i < seeds.length; i++) {
    const a = prev;
    const b = bounds[i];
    spans.push(...chain(seeds[i], TOL, size, a, b));
    prev = b;
  }
  const turnWorst = Math.max(...turnSpans.map((s) => s.error));
  const boundWorst = Math.max(...spans.map((s) => s.error));
  console.log(
    `  ${process.env.MAX_TURN ?? 30}° by turn: ${turnSpans.length} spans, worst ${(100 * turnWorst).toFixed(4)}% · ` +
      `θ first cut + control bound: ${spans.length} spans, worst ${(100 * boundWorst).toFixed(4)}%`,
  );
  const worst = Math.max(...spans.map((s) => s.error));

  const f = (v: number): string => Number(v.toFixed(6)).toString();
  const pad = size * 0.02;
  const vb = [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
  const MM = 100;
  const kMM = MM / Math.max(vb[2], vb[3]);
  let d = `M ${f(spans[0].cubic[0][0])} ${f(spans[0].cubic[0][1])}`;
  for (const s of spans) {
    d += ` C ${f(s.cubic[1][0])} ${f(s.cubic[1][1])}, ${f(s.cubic[2][0])} ${f(s.cubic[2][1])}, ${f(s.cubic[3][0])} ${f(s.cubic[3][1])}`;
  }
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1"
     width="${f(vb[2] * kMM)}mm" height="${f(vb[3] * kMM)}mm"
     viewBox="${f(vb[0])} ${f(vb[1])} ${f(vb[2])} ${f(vb[3])}">
  <!-- ${spec.name}: ${spec.formula.x}; ${spec.formula.y} (${spec.formula.box}).
       ${spans.length} cubic spans, worst error ${(100 * worst).toFixed(4)}% of the size.
       +y is up in the model; the flip happens once, in the group below. -->
  <g transform="translate(0 ${f(2 * vb[1] + vb[3])}) scale(1 -1)">
    <path d="${d}" fill="none" stroke="#000000" stroke-width="${f(Math.max(vb[2], vb[3]) * 0.0025)}"
          stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
`;
  const json = {
    format: "curve-lab.cubic-chain/1",
    name: spec.name,
    formula: spec.formula,
    pipeline: [
      "the exact rows are the record",
      "converted to the Bernstein basis exactly (app/src/lib/bezier-form.ts)",
      "split by de Casteljau; each span matched by the cubic through its ends and end tangents",
      "spans halved until the measured error is at most the tolerance",
    ],
    tolerance: TOL,
    bezierControls: { x: bx.map(qText), y: by.map(qText) },
    chain: {
      spans: spans.length,
      worstError: Number(worst.toFixed(8)),
      worstPercentOfSize: Number((100 * worst).toFixed(5)),
      controls: spans.map((s) => s.cubic.map((p) => [Number(p[0].toFixed(6)), Number(p[1].toFixed(6))])),
      splits: spans.map((s) => Number(s.u0.toFixed(6))),
    },
  };
  writeFileSync(path.join(out, `${spec.name}.svg`), svg);
  writeFileSync(path.join(out, `${spec.name}.json`), `${JSON.stringify(json, null, 2)}\n`);
  console.log(
    `${spec.name}: ${spans.length} cubic spans, worst error ${worst.toExponential(2)} ` +
      `(${(100 * worst).toFixed(4)}% of the size)`,
  );
}
