/**
 * scripts/export_chebyshev_fig14.ts — Fig. 14 of /chebyshev-search/, ready for Inkscape.
 *
 * The curve: u = a station cubic (7·(t−1/6)(t−1/2)(t−5/6)), v = 7·U6 (T7's speed),
 * integrated with the square rule x = ∫(u² − v²), y = ∫2uv. Degree 13 in x, 10 in y.
 *
 * Inkscape has cubic paths only, so the exact curve is written as a chain of
 * four-point cubic spans through exact stations, with the analytic tangent at each
 * station. The chain is the drawing; the measured deviation from the exact curve is
 * printed in the JSON beside it, and the station rows remain the record.
 *
 * Output:
 *   out/chebyshev/fig14.svg   the path, +y up (one flip group), 100 mm long side
 *   out/chebyshev/fig14.json  the spans, the deviation, the formula
 *
 * Run: node scripts/export_chebyshev_fig14.ts
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chebU } from "../app/src/lib/chebyshev-joins.ts";
import { elevate, powerToBezier, q, qText } from "../app/src/lib/bezier-form.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out", "chebyshev");
mkdirSync(out, { recursive: true });

// the rows, exactly: u = 7(t−1/6)(t−1/2)(t−5/6), v = 7·U6
type Qa = { n: bigint; d: bigint };
const qadd = (a: Qa, b: Qa): Qa => q(a.n * b.d + b.n * a.d, a.d * b.d);
const qsub = (a: Qa, b: Qa): Qa => q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a: Qa, b: Qa): Qa => q(a.n * b.n, a.d * b.d);
const qdiv = (a: Qa, b: Qa): Qa => q(a.n * b.d, a.d * b.n);
const ZERO: Qa = q(0n);
const ONE: Qa = q(1n);
const polyMulQ = (a: Qa[], b: Qa[]): Qa[] => {
  const out = new Array<Qa>(a.length + b.length - 1).fill(ZERO);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] = qadd(out[i + j], qmul(a[i], b[j]));
  return out;
};
const polyAddQ = (a: Qa[], b: Qa[]): Qa[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => qadd(a[i] ?? ZERO, b[i] ?? ZERO));
};
let uExact: Qa[] = [ONE];
for (const r of [q(1n, 6n), q(1n, 2n), q(5n, 6n)]) {
  const f: Qa[] = [q(-r.n, r.d), ONE];
  uExact = polyMulQ(uExact, f);
}
uExact = uExact.map((c) => qmul(c, q(7n)));
const vExact: Qa[] = chebU(6).map((c) => q(BigInt(c * 7)));
const u2 = polyMulQ(uExact, uExact);
const v2 = polyMulQ(vExact, vExact);
const width = Math.max(u2.length, v2.length);
const xp = Array.from({ length: width }, (_, i) => qsub(u2[i] ?? ZERO, v2[i] ?? ZERO));
const yp = polyMulQ(uExact, vExact).map((c) => qmul(c, q(2n)));
const integrateQ = (a: Qa[]): Qa[] => [ZERO, ...a.map((c, i) => qdiv(c, q(BigInt(i + 1))))];
const xExact = integrateQ(xp);
const yExact = integrateQ(yp);
const num = (c: Qa): number => Number(c.n) / Number(c.d);
const u = uExact.map(num);
const v = vExact.map(num);
const curve = { name: "Fig. 14", x: xExact.map(num), y: yExact.map(num) };

const ev = (rows: number[], t: number): number => rows.reduceRight((s, c) => s * t + c, 0);
const d1 = (rows: number[]): number[] => rows.slice(1).map((c, i) => c * (i + 1));
const dx = d1(curve.x);
const dy = d1(curve.y);
const point = (t: number): [number, number] => [ev(curve.x, t), ev(curve.y, t)];
const velocity = (t: number): [number, number] => [ev(dx, t), ev(dy, t)];

// stations evenly in θ, t = −cos(π i / N): −1 → 1, so the legs get the stations
const SPANS = 48;
const ts = Array.from({ length: SPANS + 1 }, (_, i) => -Math.cos((Math.PI * i) / SPANS));

const spans: Array<{ t0: number; t1: number; p: Array<[number, number]> }> = [];
for (let i = 0; i < SPANS; i++) {
  const t0 = ts[i];
  const t1 = ts[i + 1];
  const dt = t1 - t0;
  const p0 = point(t0);
  const p3 = point(t1);
  const v0 = velocity(t0);
  const v1 = velocity(t1);
  spans.push({
    t0,
    t1,
    p: [
      p0,
      [p0[0] + (v0[0] * dt) / 3, p0[1] + (v0[1] * dt) / 3],
      [p3[0] - (v1[0] * dt) / 3, p3[1] - (v1[1] * dt) / 3],
      p3,
    ],
  });
}

// the measured deviation: the chain at 3 interior fractions against the exact curve
let worst = 0;
let worstAt = 0;
for (const s of spans) {
  const [p0, p1, p2, p3] = s.p;
  for (const w of [0.25, 0.5, 0.75]) {
    const q = bezier(s.p, w);
    const t = s.t0 + (s.t1 - s.t0) * w;
    const exact = point(t);
    const d = Math.hypot(q[0] - exact[0], q[1] - exact[1]);
    if (d > worst) {
      worst = d;
      worstAt = t;
    }
  }
}

function bezier(p: Array<[number, number]>, w: number): [number, number] {
  const m = 1 - w;
  const a = m * m * m;
  const b = 3 * m * m * w;
  const c = 3 * m * w * w;
  const d = w * w * w;
  return [
    a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0],
    a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1],
  ];
}

// the curve's box, sampled finer than the stations
let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
for (let i = 0; i <= 2000; i++) {
  const t = -1 + (2 * i) / 2000;
  const [x, y] = point(t);
  x0 = Math.min(x0, x); x1 = Math.max(x1, x);
  y0 = Math.min(y0, y); y1 = Math.max(y1, y);
}
const w = x1 - x0;
const h = y1 - y0;
const size = Math.max(w, h);
const pad = size * 0.02;
const vb = [x0 - pad, y0 - pad, w + 2 * pad, h + 2 * pad];
const MM = 100; // the long side, in millimetres, for the page
const scaleMM = MM / (size + 2 * pad);

const f = (n: number): string => Number(n.toFixed(6)).toString();
let d = `M ${f(spans[0].p[0][0])} ${f(spans[0].p[0][1])}`;
for (const s of spans) {
  d += ` C ${f(s.p[1][0])} ${f(s.p[1][1])}, ${f(s.p[2][0])} ${f(s.p[2][1])}, ${f(s.p[3][0])} ${f(s.p[3][1])}`;
}

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1"
     width="${f(vb[2] * scaleMM)}mm" height="${f(vb[3] * scaleMM)}mm"
     viewBox="${f(vb[0])} ${f(vb[1])} ${f(vb[2])} ${f(vb[3])}">
  <!-- Fig. 14: u = 7(t−1/6)(t−1/2)(t−5/6), v = 7·U6, x = ∫(u²−v²), y = ∫2uv.
       ${SPANS} cubic spans; the measured deviation is in fig14.json.
       +y is up in the model; the flip to SVG's y-down happens once, in the group below. -->
  <g transform="translate(0 ${f(2 * vb[1] + vb[3])}) scale(1 -1)">
    <path d="${d}" fill="none" stroke="#000000" stroke-width="${f((size + 2 * pad) * 0.0025)}"
          stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
`;

const json = {
  format: "curve-lab.chebyshev-export/1",
  derivedFrom: "formula",
  formulaKind: "polynomial",
  figure: "Fig. 14 of /chebyshev-search/",
  formula: {
    u: "7·(t−1/6)(t−1/2)(t−5/6)",
    v: "7·U6(t) = 448t⁶ − 560t⁴ + 168t² − 7",
    rule: "square: x = ∫(u²−v²), y = ∫2uv",
    degree: { x: curve.x.length - 1, y: curve.y.length - 1 },
  },
  bezier: {
    note: "the curve IS a Bézier of its own degree: these are its exact control points on t ∈ [0,1]",
    x: powerToBezier(xExact).map(qText),
    y: powerToBezier(yExact).map(qText),
    // a 2-D Bézier needs one degree for both coordinates: y rises from 10 to 13 exactly
    yAtDegree13: (() => {
      let c = powerToBezier(yExact);
      while (c.length < powerToBezier(xExact).length) c = elevate(c);
      return c.map(qText);
    })(),
  },
  units: {
    model: "the curve's own coordinates; +y up in this file and in the path",
    svg: "100 mm on the long side; stroke 0.25% of the box",
    yFlip: "one group: translate(0, y0+y1) scale(1, -1); nothing else flips",
  },
  chain: {
    spans: SPANS,
    stations: "even in θ, t = −cos(π i / N): the legs get the stations",
    tangents: "analytic at every station; each span is a Hermite cubic (P1 = P0 + v0·Δt/3, P2 = P3 − v1·Δt/3)",
    controls: spans.map((s) => ({ t0: s.t0, t1: s.t1, points: s.p.map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))]) })),
  },
  deviation: {
    sampled: "three interior fractions per span against the exact curve",
    max: Number(worst.toFixed(6)),
    maxRelativeToSize: Number((worst / size).toFixed(6)),
    at: Number(worstAt.toFixed(6)),
    note: "the chain is the drawing; the station rows are the record",
  },
  files: { svg: "out/chebyshev/fig14.svg", json: "out/chebyshev/fig14.json" },
};

writeFileSync(path.join(out, "fig14.svg"), svg);
writeFileSync(path.join(out, "fig14.json"), `${JSON.stringify(json, null, 2)}\n`);
console.log(
  `wrote out/chebyshev/fig14.svg and fig14.json — ${SPANS} spans, deviation ${worst.toExponential(2)} ` +
    `(${(100 * worst / size).toFixed(3)}% of the size), size ${size.toFixed(1)}`,
);
