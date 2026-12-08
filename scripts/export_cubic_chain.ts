/**
 * scripts/export_cubic_chain.ts — chosen figures as chains of cubics, for Inkscape.
 *
 * The pipeline the operator described (2026-12-08): keep both forms, convert the
 * curve to its exact Bézier, then divide and conquer — de Casteljau splits a span
 * exactly, a cubic matches its two ends and its two end tangents, and a span
 * whose proven error is too big is split and tried again. The exact curve is the
 * record; the cubics are the drawing; the worst error is printed.
 *
 * A figure is picked by the id it carries on /chebyshev-search/:
 *
 *   id        the figure                                     error reference
 *   t47       T4, T7                                          long side
 *   t35       T3, T5                                          long side
 *   mixed14   Fig. 14: station cubic × 7·U6                    long side
 *   14b       Fig. 14b: station quartic × 7·U6                 short side
 *   14c       Fig. 14c: asymmetric station cubic × 7·U6        short side
 *   14d       Fig. 14d: station cubic × 5·U4                   short side
 *   g3pair    T4,T7 joined to T6,T7 at the G3 station          short side, per curve
 *
 * The reference is declared per figure, because it changes the answer. On an
 * elongated curve a tolerance against the long side can pass while the short
 * side shows a visible wiggle: Fig. 14 is 43:1, so 0.010% of its long side is
 * 0.44% of its short side. The three earlier experiments keep the long-side
 * measure they were reported with; the figures the operator chose are judged
 * against the short side (their local feature).
 *
 * Usage:
 *
 *   node scripts/export_cubic_chain.ts                      # the chosen figures
 *   node scripts/export_cubic_chain.ts 14b 14c              # named figures
 *   node scripts/export_cubic_chain.ts --all                # every figure above
 *   node scripts/export_cubic_chain.ts --tol 14b=0.0005     # one figure's tolerance
 *   node scripts/export_cubic_chain.ts --tol 0.002          # this run's default
 *   node scripts/export_cubic_chain.ts --max-spans 40       # the cap, per chain
 *
 * Every figure writes out/chebyshev/<id>.svg and <id>.json, and the run refuses
 * to write anything when a chain is over the span cap or over its tolerance.
 * The SVG's long side is 100 mm; +y is up in the model and the flip happens once,
 * in the one group that holds every path.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bezierToPower, elevate, powerToBezier, qText } from "../app/src/lib/bezier-form.ts";
import { chebRows, solveG3 } from "../app/src/lib/chebyshev-joins.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out", "chebyshev");

// ---------------------------------------------------------------- exact rationals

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
const qneg = (a: Qa): Qa => q(-a.n, a.d);
const ZERO: Qa = q(0n);
const ONE: Qa = q(1n);
const num = (c: Qa): number => Number(c.n) / Number(c.d);
/** a rational literal, kept exact: rat(1, 6) is 1/6, not the nearest double */
const rat = (n: number, d = 1): Qa => q(BigInt(n), BigInt(d));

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
const polyDeriv = (a: Qa[]): Qa[] => a.slice(1).map((c, i) => qmul(c, q(BigInt(i + 1))));
const polyIntegral = (a: Qa[]): Qa[] => [ZERO, ...a.map((c, i) => qdiv(c, q(BigInt(i + 1))))];
const evalQ = (a: Qa[], t: number): number => a.reduceRight((s, c) => s * t + num(c), 0);

/** T_n(t), exact, ascending */
const chebQ = (n: number): Qa[] => chebRows(n).map((v) => q(BigInt(v)));

/** ∏(t − r)·lead, ascending: the station form of a speed row */
const stationSpeed = (roots: Qa[], lead: Qa): Qa[] =>
  roots.reduce((p, r) => polyMul(p, [qneg(r), ONE]), [ONE]).map((c) => qmul(c, lead));

/** the PH curve of a speed pair: x = ∫(u² − v²), y = ∫2uv, constants zero */
const speedCurve = (u: Qa[], v: Qa[]): { xRows: Qa[]; yRows: Qa[] } => {
  const u2 = polyMul(u, u);
  const v2 = polyMul(v, v);
  const width = Math.max(u2.length, v2.length);
  const xp = Array.from({ length: width }, (_, i) => qsub(u2[i] ?? ZERO, v2[i] ?? ZERO));
  const yp = polyMul(u, v).map((c) => qmul(c, q(2n)));
  return { xRows: polyIntegral(xp), yRows: polyIntegral(yp) };
};

/** substitute t = 2u − 1: the curve on the Bézier's own interval u ∈ [0,1] */
const onUnit = (rows: Qa[]): Qa[] => {
  let res: Qa[] = [ZERO];
  for (let i = rows.length - 1; i >= 0; i--) {
    res = polyAdd(polyMul(res, [q(-1n), q(2n)]), [rows[i]]);
  }
  return res;
};

// ---------------------------------------------------------------- the figures

type Pt = [number, number];

interface Placement {
  /** a rigid map: p′ = matrix·p + shift (rotation or reflection, never a scale) */
  matrix: [number, number, number, number];
  shift: Pt;
}

interface PieceSpec {
  name: string;
  xRows: Qa[];
  yRows: Qa[];
  formula: string;
  placement?: Placement;
}

interface FigureSpec {
  id: string;
  /** the span cap for this figure; 40 unless the curve needs a few more for 0.1% */
  maxSpans?: number;
  /** draw a square window of the curve, in model units, instead of the whole box */
  view?: { x: number; y: number; side: number };
  /** the rows' own interval: the Chebyshev box t ∈ [−1,1], or a record's unit t ∈ [0,1] */
  domain?: "unit";
  formula: { x: string; y: string; box: string };
  pieces: PieceSpec[];
  ref: "long" | "short";
  note?: string;
}

const CHOSEN = ["14b", "14c", "14d", "g3pair"];

const U6 = [q(-1n), ZERO, q(24n), ZERO, q(-80n), ZERO, q(64n)]; // U6(t)
const U4 = [q(1n), ZERO, q(-12n), ZERO, q(16n)]; // U4(t)
const times = (rows: Qa[], k: number): Qa[] => rows.map((c) => qmul(c, q(BigInt(k))));

const stationCubic = stationSpeed([rat(1, 6), rat(1, 2), rat(5, 6)], q(7n));

/** the two pieces of the G3 figure, placed as the page places them */
function g3Pair(): { pieces: PieceSpec[]; join: ReturnType<typeof solveG3> } {
  const join = solveG3(4, 7, 6, 7);
  if (!join) throw new Error("g3pair: no G3 solution for T4,T7 with T6,T7");
  const place = (name: string, a: number, b: number, t: number): PieceSpec => {
    const xRows = chebQ(a);
    const yRows = chebQ(b);
    const station: Pt = [evalQ(xRows, t), evalQ(yRows, t)];
    const dx = evalQ(polyDeriv(xRows), t);
    const dy = evalQ(polyDeriv(yRows), t);
    const rotation = -Math.atan2(dy, dx);
    const c = Math.cos(rotation);
    const s = Math.sin(rotation);
    // p′ = R·(p − station) = R·p + (−R·station)
    return {
      name,
      xRows,
      yRows,
      formula: `x = T${a}(t), y = T${b}(t)`,
      placement: {
        matrix: [c, -s, s, c],
        shift: [-(c * station[0] - s * station[1]), -(s * station[0] + c * station[1])],
      },
    };
  };
  return {
    pieces: [place("T4, T7", 4, 7, join.t1), place("T6, T7", 6, 7, join.t2)],
    join,
  };
}

// a catalogue record's own speed rows, integrated exactly on its unit t ∈ [0,1]
const REGISTRY: Array<{ uid: string; name?: string; speedX?: number[]; speedY?: number[] }> = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "workbench/curve-registry.json"), "utf8")).curves ?? [];
  } catch {
    return [];
  }
})();
const exact = (v: number): Qa =>
  Number.isInteger(v) ? q(BigInt(v)) : q(BigInt(Math.round(v * 1e12)), 1000000000000n);

/** the record's own events: roots of x', y', x−y, x+y, in its unit t */
function eventCuts(xRows: Qa[], yRows: Qa[]): number[] {
  const rootsOf = (rows: Qa[]): number[] => {
    const f = (t: number): number => rows.reduceRight((s, c) => s * t + num(c), 0);
    const out: number[] = [];
    let prev = f(1e-6);
    for (let i = 1; i <= 3000; i++) {
      const t = 1e-6 + (1 - 2e-6) * (i / 3000);
      const now = f(t);
      if (Number.isFinite(prev) && Number.isFinite(now) && prev * now < 0) {
        let a = t - 1 / 3000;
        let b = t;
        for (let k = 0; k < 44; k++) {
          const m = (a + b) / 2;
          if (f(a) * f(m) <= 0) b = m;
          else a = m;
        }
        out.push((a + b) / 2);
      }
      prev = now;
    }
    return out;
  };
  const raw = [
    ...rootsOf(polyDeriv(xRows)),
    ...rootsOf(polyDeriv(yRows)),
    ...rootsOf(polySub(xRows, yRows)),
    ...rootsOf(polyAdd(xRows, yRows)),
  ]
    .filter((t) => t > 0.002 && t < 0.998)
    .sort((a, b) => a - b);
  return raw.filter((t, i) => i === 0 || t - raw[i - 1] > 0.003);
}

/** a record that holds its exact control points: the formula in the Bernstein basis */
function controlPointSpec(
  uid: string,
  row: { name?: string } & Record<string, unknown>,
): FigureSpec | null {
  const stored = (row as { params?: unknown }).params;
  if (!stored) return null;
  try {
    const params = typeof stored === "string" ? JSON.parse(stored) : stored;
    const set =
      (params as Record<string, { points?: number[][] }>)?.nonic?.points ??
      (params as Record<string, { points?: number[][] }>)?.quintic?.points ??
      (params as { points?: number[][] })?.points;
    const pts = set as number[][] | undefined;
    if (!Array.isArray(pts) || pts.length < 2 || !Array.isArray(pts[0])) return null;
    const bx = pts.map((pt) => exact(pt[0]));
    const by = pts.map((pt) => exact(pt[1]));
    const xRows = bezierToPower(bx);
    const yRows = bezierToPower(by);
    return {
      id: uid,
      cuts: eventCuts(xRows, yRows),
      formula: {
        x: `x = the record's ${pts.length}-point Bezier x-controls, exact`,
        y: `y = the record's ${pts.length}-point Bezier y-controls, exact`,
        box: "the stored Bernstein control points; t ∈ [0,1]",
      },
      pieces: [
        { name: row.name ?? uid, xRows, yRows, formula: "the stored control points, subdivided to cubics" },
      ],
      ref: "short",
      domain: "unit",
    };
  } catch {
    return null;
  }
}

function registrySpec(uid: string): FigureSpec | null {
  const row = REGISTRY.find((r) => r.uid === uid);
  if (!row) return null;
  if (!Array.isArray(row.speedX) || !Array.isArray(row.speedY) || row.speedX.every((v) => !v)) {
    return controlPointSpec(uid, row as unknown as { name?: string } & Record<string, unknown>);
  }
  const u = row.speedX.map(exact);
  const v = row.speedY.map(exact);
  const c = speedCurve(u, v);
  // the cut rule: the curve's own events, all roots in its unit t
  const rootsOf = (rows: Qa[]): number[] => {
    const f = (t: number): number => rows.reduceRight((s, c) => s * t + num(c), 0);
    const out: number[] = [];
    const N = 3000;
    let prev = f(1e-6);
    for (let i = 1; i <= N; i++) {
      const t = 1e-6 + (1 - 2e-6) * (i / N);
      const now = f(t);
      if (Number.isFinite(prev) && Number.isFinite(now) && prev * now < 0) {
        let a = t - 1 / N;
        let b = t;
        for (let k = 0; k < 44; k++) {
          const m = (a + b) / 2;
          if (f(a) * f(m) <= 0) b = m;
          else a = m;
        }
        out.push((a + b) / 2);
      }
      prev = now;
    }
    return out;
  };
  const xRows = c.xRows;
  const yRows = c.yRows;
  const raw = [
    ...rootsOf(polyDeriv(xRows)),
    ...rootsOf(polyDeriv(yRows)),
    ...rootsOf(u),
    ...rootsOf(v),
    ...rootsOf(polySub(xRows, yRows)),
    ...rootsOf(polyAdd(xRows, yRows)),
  ].filter((t) => t > 0.002 && t < 0.998).sort((a, b) => a - b);
  // two events that land within 0.3% of t are one cut
  const cuts = raw.filter((t, i) => i === 0 || t - raw[i - 1] > 0.003);

  return {
    id: uid,
    cuts,
    formula: {
      x: `x = ∫(u² − v²)dt, u = ${row.speedX.map((n) => String(n)).join(", ")}`,
      y: `y = ∫2uv dt, v = ${row.speedY.map((n) => String(n)).join(", ")}`,
      box: "the record's speed rows; t ∈ [0,1]",
    },
    pieces: [
      {
        name: row.name ?? uid,
        xRows: c.xRows,
        yRows: c.yRows,
        formula: "x′ and y′ as the record stores them",
      },
    ],
    ref: "short",
    domain: "unit",
  };
}

const g3 = g3Pair();

const FIGURES: FigureSpec[] = [
  {
    id: "t47",
    formula: { x: "x = T4(2u−1)", y: "y = T7(2u−1)", box: "u ∈ [0,1] = the Chebyshev box t ∈ [−1,1]" },
    pieces: [{ name: "T4, T7", xRows: chebQ(4), yRows: chebQ(7), formula: "x = T4(t), y = T7(t)" }],
    ref: "long",
  },
  {
    id: "t35",
    formula: { x: "x = T3(2u−1)", y: "y = T5(2u−1)", box: "u ∈ [0,1] = the Chebyshev box t ∈ [−1,1]" },
    pieces: [{ name: "T3, T5", xRows: chebQ(3), yRows: chebQ(5), formula: "x = T3(t), y = T5(t)" }],
    ref: "long",
  },
  {
    id: "mixed14",
    formula: {
      x: "x = ∫(u² − v²), u = 7(t−1/6)(t−1/2)(t−5/6)",
      y: "y = ∫2uv, v = 7·U6(t)",
      box: "t ∈ [0,1]",
    },
    pieces: [{ name: "Fig. 14", ...speedCurve(stationCubic, times(U6, 7)), formula: "the mixed pair of Fig. 14" }],
    ref: "long",
  },
  {
    id: "14b",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 5(t−1/8)(t−3/8)(t−5/8)(t−7/8)",
      y: "y = ∫2uv dt, v = 7·U6(t)",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 14b",
        ...speedCurve(
          stationSpeed([rat(1, 8), rat(3, 8), rat(5, 8), rat(7, 8)], q(5n)),
          times(U6, 7),
        ),
        formula: "the station quartic with 7·U6",
      },
    ],
    ref: "short",
  },
  {
    id: "14c",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 7(t−1/8)(t−1/3)(t−3/4)",
      y: "y = ∫2uv dt, v = 7·U6(t)",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 14c",
        ...speedCurve(stationSpeed([rat(1, 8), rat(1, 3), rat(3, 4)], q(7n)), times(U6, 7)),
        formula: "the asymmetric station cubic with 7·U6",
      },
    ],
    ref: "short",
  },
  {
    id: "14d",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 7(t−1/6)(t−1/2)(t−5/6)",
      y: "y = ∫2uv dt, v = 5·U4(t)",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 14d",
        ...speedCurve(stationCubic, times(U4, 5)),
        formula: "the station cubic with 5·U4",
      },
    ],
    ref: "short",
  },
  {
    id: "g3pair",
    formula: {
      x: "x = T4(t) and x = T6(t), each placed at its G3 station",
      y: "y = T7(t) and y = T7(t)",
      box: "t ∈ [−1,1] for each curve; the placement is a rotation and a translation",
    },
    pieces: g3.pieces,
    ref: "short",
    note: `the join is at t = ${g3.join!.t1.toFixed(4)} and t = ${g3.join!.t2.toFixed(4)}; Δκ ${g3.join!.dKappa.toExponential(1)}, Δ(dκ/ds) ${g3.join!.dRate.toExponential(1)}`,
  },
];

// ---------------------------------------------------------------- the operator's next set

/** scale every coefficient of a polynomial by a rational */
const polyScale = (a: Qa[], k: Qa): Qa[] => a.map((c) => qmul(c, k));

/** the exact rule maps of app/src/lib/chebyshev-joins.ts, as polynomial arithmetic */
const RULE_EXACT: Record<string, (u: Qa[], v: Qa[]) => { xp: Qa[]; yp: Qa[] }> = {
  square: (u, v) => ({ xp: polySub(polyMul(u, u), polyMul(v, v)), yp: polyScale(polyMul(u, v), q(2n)) }),
  conjugate: (u, v) => ({ xp: polySub(polyMul(u, u), polyMul(v, v)), yp: polyScale(polyMul(u, v), q(-2n)) }),
  cube: (u, v) => ({
    xp: polySub(polyMul(polyMul(u, u), u), polyScale(polyMul(u, polyMul(v, v)), q(3n))),
    yp: polySub(polyScale(polyMul(polyMul(u, u), v), q(3n)), polyMul(polyMul(v, v), v)),
  }),
  fourth: (u, v) => {
    const u2 = polyMul(u, u);
    const v2 = polyMul(v, v);
    return {
      xp: polyAdd(polySub(polyMul(u2, u2), polyScale(polyMul(u2, v2), q(6n))), polyMul(v2, v2)),
      yp: polySub(polyScale(polyMul(polyMul(u2, u), v), q(4n)), polyScale(polyMul(u, polyMul(v2, v)), q(4n))),
    };
  },
  // the y term the /chebyshev/ page uses: 4u³v − 4uv², which is not the fourth power
  fourthPage: (u, v) => {
    const u2 = polyMul(u, u);
    const v2 = polyMul(v, v);
    return {
      xp: polyAdd(polySub(polyMul(u2, u2), polyScale(polyMul(u2, v2), q(6n))), polyMul(v2, v2)),
      yp: polySub(polyScale(polyMul(polyMul(u2, u), v), q(4n)), polyScale(polyMul(u, v2), q(4n))),
    };
  },
  coordinate: (u, v) => ({ xp: polyMul(u, u), yp: polyMul(v, v) }),
  quarter: (u, v) => ({ xp: polyScale(polyMul(u, v), q(2n)), yp: polySub(polyMul(u, u), polyMul(v, v)) }),
  hyperbolic: (u, v) => ({ xp: polyAdd(polyMul(u, u), polyMul(v, v)), yp: polyScale(polyMul(u, v), q(2n)) }),
  linear: (u, v) => ({
    xp: polyAdd(polySub(polyMul(u, u), polyMul(v, v)), u),
    yp: polyScale(polyMul(u, v), q(2n)),
  }),
  difference: (u, v) => ({ xp: polySub(polyMul(u, u), polyMul(v, v)), yp: polyMul(u, v) }),
};

/** T4, T7's own speeds: u = 4·U3, v = 7·U6, exact */
/** g(t) = (t + t³)/2, the c = 1 bend of the exp notes */
const bendG = [ZERO, rat(1, 2), ZERO, rat(1, 2)];

/** T6(g(t)): the composed x row, degree 18 */
const t6gRows = (): Qa[] => {
  const g = bendG;
  const g2 = polyMul(g, g);
  const g4 = polyMul(g2, g2);
  const g6 = polyMul(g4, g2);
  return polyAdd(
    polyAdd(polyScale(g6, q(32n)), polyScale(g4, q(-48n))),
    polyAdd(polyScale(g2, q(18n)), [q(-1n)]),
  );
};

const speed47u = polyDeriv(chebQ(4));
const speed47v = polyDeriv(chebQ(7));

const ruleFigure = (id: string, ruleId: string, ruleText: string): FigureSpec => {
  const { xp, yp } = RULE_EXACT[ruleId](speed47u, speed47v);
  return {
    id,
    formula: {
      x: `x = ∫(${ruleText.split(";")[0]})dt`,
      y: `y = ∫(${ruleText.split(";")[1]})dt`,
      box: "u = 4·U3(t), v = 7·U6(t); t ∈ [−1,1]",
    },
    pieces: [
      {
        name: id,
        xRows: polyIntegral(xp),
        yRows: polyIntegral(yp),
        formula: ruleText,
      },
    ],
    ref: "short",
  };
};

const eye23 = (): PieceSpec[] => {
  // a = 2 is even: the chord is on the y-axis after a shift of (−1, 0); the second
  // copy is that curve reflected in x. Both maps are rigid, so the chains stay exact.
  const base = { xRows: chebQ(2), yRows: chebQ(3), formula: "x = T2(t), y = T3(t)" };
  return [
    { name: "legs up", ...base, placement: { matrix: [1, 0, 0, 1], shift: [-1, 0] } },
    { name: "legs down", ...base, placement: { matrix: [-1, 0, 0, 1], shift: [1, 0] } },
  ];
};

const EXTRA: FigureSpec[] = [
  {
    id: "fig4",
    formula: { x: "x = T2(t) = 2t² − 1", y: "y = T3(t) = 4t³ − 3t", box: "t ∈ [−1,1]" },
    pieces: [{ name: "T2, T3", xRows: chebQ(2), yRows: chebQ(3), formula: "x = T2(t), y = T3(t)" }],
    ref: "short",
  },
  {
    id: "fig6",
    formula: { x: "x = T3(t) = 4t³ − 3t", y: "y = T4(t) = 8t⁴ − 8t² + 1", box: "t ∈ [−1,1]" },
    pieces: [{ name: "T3, T4", xRows: chebQ(3), yRows: chebQ(4), formula: "x = T3(t), y = T4(t)" }],
    ref: "short",
  },
  {
    id: "fig8",
    formula: {
      x: "x = T4(t) = 8t⁴ − 8t² + 1",
      y: "y = T5(t) = 16t⁵ − 20t³ + 5t",
      box: "t ∈ [−1,1]",
    },
    pieces: [{ name: "T4, T5", xRows: chebQ(4), yRows: chebQ(5), formula: "x = T4(t), y = T5(t)" }],
    ref: "short",
  },
  {
    id: "fig9",
    formula: {
      x: "x = T2(t) = 2t² − 1",
      y: "y = T3(t) = 4t³ − 3t",
      box: "one copy shifted to put the chord on the y-axis, the second reflected in x; t ∈ [−1,1]",
    },
    pieces: eye23(),
    ref: "short",
  },
  {
    id: "fig21",
    formula: {
      x: "x = T2(t) and x = T4(t)",
      y: "y = T3(t) and y = T5(t)",
      box: "two curves sharing the corner (1, 1); t ∈ [−1,1] for each",
    },
    pieces: [
      { name: "T2, T3", xRows: chebQ(2), yRows: chebQ(3), formula: "x = T2(t), y = T3(t)" },
      { name: "T4, T5", xRows: chebQ(4), yRows: chebQ(5), formula: "x = T4(t), y = T5(t)" },
    ],
    ref: "short",
  },
  {
    id: "fig13",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 4·U3(t) = 32t³ − 16t",
      y: "y = ∫2uv dt, v = 14/3·t + 7/3·t³",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 13",
        ...speedCurve(polyDeriv(chebQ(4)), [ZERO, rat(14, 3), ZERO, rat(7, 3)]),
        formula: "u = 4·U3, v = a bent station cubic (c = 1)",
      },
    ],
    ref: "short",
  },
  ruleFigure("fig47", "square", "x = u² − v²; y = 2uv"),
  ruleFigure("fig48", "conjugate", "x = u² − v²; y = −2uv"),
  ruleFigure("fig49", "cube", "x = u³ − 3uv²; y = 3u²v − v³"),
  {
    id: "t6g",
    formula: {
      x: "x = T6(g(t)), g = (t + t³)/2",
      y: "y = T7(t)",
      box: "t ∈ [−1,1]; the exp notes' seventeen-crossing curve, degree 18",
    },
    pieces: [
      {
        name: "x = T6(g), y = T7",
        xRows: t6gRows(),
        yRows: chebQ(7),
        formula: "x = T6((t + t³)/2), y = T7(t)",
      },
    ],
    ref: "short",
  },
  {
    ...ruleFigure("fig50b", "fourthPage", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv²"),
    maxSpans: 48,
  },
  {
    ...ruleFigure("fig50c", "fourthPage", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv²"),
    maxSpans: 48,
    // the knot is the small loop at the bottom tip, crossing at (−438, −288)
    view: { x: -400, y: -700, side: 1600 },
  },
  {
    ...ruleFigure("fig50", "fourth", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv³"),
    maxSpans: 48,
    // the whole curve is a fish 15,500 wide and 103,744 tall; the middle (t = 0) sits at
    // the top of that display, so the square is centred there at the curve's own width
    view: { x: 0, y: 0, side: 15500 },
  },
  ruleFigure("fig51", "coordinate", "x = u²; y = v²"),
  ruleFigure("fig52", "quarter", "x = 2uv; y = u² − v²"),
  ruleFigure("fig53", "hyperbolic", "x = u² + v²; y = 2uv"),
  ruleFigure("fig54", "linear", "x = u² − v² + u; y = 2uv"),
  ruleFigure("fig55", "difference", "x = u² − v²; y = uv"),
  {
    id: "fig57",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 4·U3(t)",
      y: "y = ∫2uv dt, v = 7·U6(t)",
      box: "the PH curve of T4, T7's own speed pair; t ∈ [−1,1] (the same curve as Fig. 47)",
    },
    pieces: [
      {
        name: "Fig. 57",
        ...speedCurve(speed47u, speed47v),
        formula: "the square rule on T4, T7's own speeds",
      },
    ],
    ref: "short",
  },
];

FIGURES.push(...EXTRA);

// ---------------------------------------------------------------- the chain

interface Span {
  controls: Pt[]; // Bernstein controls of the exact span, degree n
  cubic: Pt[]; // the four-point cubic matching the ends and their tangents
  error: number; // sampled, as a share of the reference
  u0: number;
  u1: number;
}

/** de Casteljau: the point at u, and the two exact halves */
function split(controls: Pt[], u: number): { point: Pt; left: Pt[]; right: Pt[] } {
  const n = controls.length - 1;
  const work = controls.map((p) => [...p] as Pt);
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

const evalBezier = (controls: Pt[], u: number): Pt => split(controls, u).point;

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

/** the measured error of the cubic against the exact span, as a share of the reference */
function cubicError(controls: Pt[], cubic: Pt[], reference: number): { error: number; at: number } {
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
  return { error: worst / reference, at };
}

/**
 * The proven per-span bound: a Bézier lies inside the box of its control points, so
 * the distance between a span and its cubic is at most the largest distance between
 * their control points once both are the same degree (raise the cubic to the span's
 * degree — exact). That is algebra on the control net, not a sample of the curve.
 */
function controlBound(span: Pt[], cubic: Pt[], reference: number): number {
  const n = span.length - 1;
  const elev = (a: number[]): number[] => {
    // degree elevation in floats: exact arithmetic, no 1e-9 reconstruction floor
    let r = [...a];
    while (r.length < n + 1) {
      const m = r.length - 1;
      const out = [r[0]];
      for (let k = 1; k <= m; k++) out.push((k / (m + 1)) * r[k - 1] + (1 - k / (m + 1)) * r[k]);
      out.push(r[m]);
      r = out;
    }
    return r;
  };
  const ex = elev(cubic.map((p) => p[0]));
  const ey = elev(cubic.map((p) => p[1]));
  let worst = 0;
  for (let k = 0; k <= n; k++) worst = Math.max(worst, Math.hypot(ex[k] - span[k][0], ey[k] - span[k][1]));
  return worst / reference;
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

function chain(controls: Pt[], tol: number, reference: number, u0 = 0, u1 = 1, depth = 0): Span[] {
  const cubic = cubicOf(controls);
  const bound = controlBound(controls, cubic, reference);
  if (bound <= tol || depth > 30) {
    const { error } = cubicError(controls, cubic, reference);
    return [{ controls, cubic, error, u0, u1 }];
  }
  const mid = (u0 + u1) / 2;
  const { left, right } = split(controls, 0.5);
  return [
    ...chain(left, tol, reference, u0, mid, depth + 1),
    ...chain(right, tol, reference, mid, u1, depth + 1),
  ];
}

// ---------------------------------------------------------------- one piece

interface PieceExport {
  name: string;
  box: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
  reference: number;
  referenceKind: "long side" | "short side";
  bezier: { x: Qa[]; y: Qa[] };
  spans: Span[];
  worst: number;
  placement?: Placement;
}

function prepare(spec: PieceSpec, ref: "long" | "short", tol: number, domain?: "unit"): PieceExport {
  const xRows = domain === "unit" ? spec.xRows : onUnit(spec.xRows);
  const yRows = domain === "unit" ? spec.yRows : onUnit(spec.yRows);
  let bx = powerToBezier(xRows);
  let by = powerToBezier(yRows);
  while (by.length < bx.length) by = elevate(by);
  while (bx.length < by.length) bx = elevate(bx);
  // a line or a quadratic is a degenerate cubic; raise both together to at least four
  while (bx.length < 4) {
    bx = elevate(bx);
    by = elevate(by);
  }

  const controls: Pt[] = bx.map((c, i) => [num(c), num(by[i])]);

  // the drawn curve's own box, sampled evenly in u
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i <= 800; i++) {
    const p = evalBezier(controls, i / 800);
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  const width = x1 - x0;
  const height = y1 - y0;
  if (!Number.isFinite(width) || !Number.isFinite(height) || !(width > 1e-9) || !(height > 1e-9)) {
    throw new Error("degenerate curve: the sampled box is not finite");
  }
  const reference = (ref === "short" ? Math.min(width, height) : Math.max(width, height)) || 1;

  // the exported chain: first cut evenly in the Chebyshev clock (u = (1 + cos θ)/2),
  // then halve on the control bound inside each piece, recording every span's start
  const N0 = 8;
  const us = Array.from({ length: N0 - 1 }, (_, i) => (1 + Math.cos((Math.PI * (N0 - 1 - i)) / N0)) / 2);
  // scale-invariant: divide by a power of two so no intermediate leaves the double range
  let scale = 1;
  const maxAbs = Math.max(...controls.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])]));
  if (Number.isFinite(maxAbs) && maxAbs > 0) scale = 2 ** Math.max(0, Math.ceil(Math.log2(maxAbs)));
  const scaled: Pt[] = controls.map(([x, y]) => [x / scale, y / scale]);
  const seeds = partition(scaled, us);
  const bounds = [...us, 1];
  const spans: Span[] = [];
  let prev = 0;
  for (let i = 0; i < seeds.length; i++) {
    const a = prev;
    const b = bounds[i];
    spans.push(...chain(seeds[i], tol, reference / scale, a, b));
    prev = b;
  }
  for (const span of spans) span.cubic = span.cubic.map(([x, y]) => [x * scale, y * scale] as Pt);

  return {
    name: spec.name,
    box: { x0, y0, x1, y1, width, height },
    reference,
    referenceKind: ref === "short" ? "short side" : "long side",
    bezier: { x: bx, y: by },
    spans,
    worst: Math.max(...spans.map((s) => s.error)),
    placement: spec.placement,
  };
}

// ---------------------------------------------------------------- the command line

const argv = process.argv.slice(2);
const ids: string[] = [];
const tols = new Map<string, number>();
let globalTol = 0.001;
let maxSpans = 40;
let all = false;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--all") all = true;
  else if (a === "--chosen") ids.push("--chosen");
  else if (a === "--tol") {
    const v = argv[++i];
    if (v.includes("=")) {
      const [id, value] = v.split("=");
      tols.set(id, Number(value));
    } else {
      globalTol = Number(v);
    }
  } else if (a === "--max-spans") {
    maxSpans = Number(argv[++i]);
  } else if (a.startsWith("--")) {
    throw new Error(`unknown option ${a}`);
  } else {
    ids.push(a);
  }
}
let wanted = all ? FIGURES.map((f) => f.id) : ids.length ? ids : CHOSEN;
if (wanted.includes("--chosen")) {
  // every curve marked ** on /plates/, in the mirror's order; rows records only for now
  const mirror = JSON.parse(readFileSync(path.join(root, "workbench/curve-notes.json"), "utf8")) as {
    curves: Array<{ uid: string; chosen?: boolean }>;
  };
  wanted = mirror.curves.filter((c) => c.chosen).map((c) => c.uid).filter((uid) => Boolean(registrySpec(uid)));
  console.log(`--chosen: ${wanted.length} records with speed rows; paths are reported at the end`);
}
for (const id of wanted) {
  if (!FIGURES.some((f) => f.id === id) && !registrySpec(id)) console.log(`skip ${id}: no exact rows`);
}

// ---------------------------------------------------------------- build, check, write

interface FigureExport {
  spec: FigureSpec;
  tol: number;
  pieces: PieceExport[];
  spansTotal: number;
  worst: number;
  box: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
}

let built: FigureExport[] = wanted
  .map((id): FigureExport | null => {
  const spec = FIGURES.find((f) => f.id === id) ?? registrySpec(id);
  if (!spec) throw new Error(`no figure or exact rows for ${id}`);
  const tol = tols.get(id) ?? globalTol;
  try {
  const pieces = spec.pieces.map((p) => prepare(p, spec.ref, tol, spec.domain));
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const piece of pieces) {
    for (const span of piece.spans) {
      for (const [x, y] of span.cubic) {
        const placed = placePoint([x, y], piece.placement);
        x0 = Math.min(x0, placed[0]);
        x1 = Math.max(x1, placed[0]);
        y0 = Math.min(y0, placed[1]);
        y1 = Math.max(y1, placed[1]);
      }
    }
  }
  return {
    spec,
    tol,
    pieces,
    spansTotal: pieces.reduce((s, p) => s + p.spans.length, 0),
    worst: Math.max(...pieces.map((p) => p.worst)),
    box: { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0 },
  };
  } catch (error) {
    console.error(`skip ${id}: ${(error as Error).message}`);
    return null;
  }
  })
  .filter((f): f is FigureExport => {
    if (f) return true;
    return false;
  });

const bad = built.flatMap((f) => {
  const cap = f.spec.maxSpans ?? maxSpans;
  return f.pieces
    .filter((p) => p.spans.length > cap || p.worst >= f.tol)
    .map(
      (p) =>
        `${f.spec.id} · ${p.name}: ${p.spans.length} spans (cap ${cap}), error ${(100 * p.worst).toFixed(4)}% of the ${p.referenceKind} (tolerance ${(100 * f.tol).toFixed(3)}%)`,
    );
});
if (bad.length) {
  if (built.length === 1) {
    console.error("refusing to write: a chain is over its cap or its tolerance\n  " + bad.join("\n  "));
    process.exit(1);
  }
  // a batch writes every figure that passes and names the ones that do not
  const failed = new Set(bad.map((line) => line.split(" · ")[0]));
  console.error(`${bad.length} figure(s) skipped:\n  ` + bad.join("\n  "));
  built = built.filter((f) => !failed.has(f.spec.id));
}

mkdirSync(out, { recursive: true });

function placePoint(p: Pt, placement?: Placement): Pt {
  if (!placement) return p;
  const [a, b, c, d] = placement.matrix;
  const [x, y] = placement.shift;
  return [a * p[0] + b * p[1] + x, c * p[0] + d * p[1] + y];
}

const f6 = (v: number): string => Number(v.toFixed(6)).toString();

for (const f of built) {
  let vb = [f.box.x0, f.box.y0, f.box.width, f.box.height];
  if (f.spec.view) {
    const { x, y, side } = f.spec.view;
    vb = [x - side / 2, y - side / 2, side, side];
  }
  const pad = Math.max(vb[2], vb[3]) * 0.02;
  vb[0] -= pad;
  vb[1] -= pad;
  vb[2] += 2 * pad;
  vb[3] += 2 * pad;
  const MM = 100;
  const kMM = MM / Math.max(vb[2], vb[3]);

  // every path in one group: +y up in the model, the flip happens once
  const paths = f.pieces
    .map((piece) => {
      const placed = piece.spans.map((s) => s.cubic.map((p) => placePoint(p, piece.placement)));
      let d = `M ${f6(placed[0][0][0])} ${f6(placed[0][0][1])}`;
      for (const c of placed) d += ` C ${f6(c[1][0])} ${f6(c[1][1])}, ${f6(c[2][0])} ${f6(c[2][1])}, ${f6(c[3][0])} ${f6(c[3][1])}`;
      return `    <path d="${d}" fill="none" stroke="#000000" stroke-width="${f6(Math.max(vb[2], vb[3]) * 0.0025)}"\n          stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join("\n");

  const note = f.spec.note ? `\n     ${f.spec.note}.` : "";
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1"
     width="${f6(vb[2] * kMM)}mm" height="${f6(vb[3] * kMM)}mm"
     viewBox="${f6(vb[0])} ${f6(vb[1])} ${f6(vb[2])} ${f6(vb[3])}">
  <!-- ${f.spec.id}: ${f.spec.formula.x}; ${f.spec.formula.y} (${f.spec.formula.box}).${note}
       ${f.pieces.length === 1 ? `${f.pieces[0].spans.length} cubic spans` : `${f.pieces.map((p) => `${p.name}: ${p.spans.length} spans`).join("; ")}`},
       worst error ${(100 * f.worst).toFixed(4)}% of the ${f.pieces[0].referenceKind}; long side 100 mm.
       +y is up in the model; the flip happens once, in the group below. -->
  <g transform="translate(0 ${f6(2 * vb[1] + vb[3])}) scale(1 -1)">
${paths}
  </g>
</svg>
`;

  const pieceJson = f.pieces.map((p) => ({
    name: p.name,
    box: p.box,
    errorReference: p.referenceKind,
    referenceSize: Number(p.reference.toFixed(6)),
    bezierControls: { x: p.bezier.x.map(qText), y: p.bezier.y.map(qText) },
    ...(p.placement
      ? {
          placement: {
            matrix: p.placement.matrix.map((v) => Number(v.toFixed(10))),
            shift: [Number(p.placement.shift[0].toFixed(10)), Number(p.placement.shift[1].toFixed(10))],
            note: "a rigid placement: p′ = matrix·p + shift (rotation, or reflection, never a scale); the chain's error is unchanged by it",
          },
        }
      : {}),
    chain: {
      spans: p.spans.length,
      worstError: Number(p.worst.toFixed(8)),
      worstPercentOfReference: Number((100 * p.worst).toFixed(5)),
      controls: p.spans.map((s) => s.cubic.map((q) => [Number(q[0].toFixed(6)), Number(q[1].toFixed(6))])),
      splits: p.spans.map((s) => Number(s.u0.toFixed(6))),
    },
  }));

  const json =
    f.pieces.length === 1
      ? {
          format: "curve-lab.cubic-chain/1",
          name: f.spec.id,
          formula: f.spec.formula,
          pipeline: [
            "the exact rows are the record",
            "converted to the Bernstein basis exactly (app/src/lib/bezier-form.ts)",
            "split by de Casteljau; each span matched by the cubic through its ends and end tangents",
            "spans halved until the proven control-net bound is at most the tolerance",
          ],
          tolerance: f.tol,
          maxSpans: f.spec.maxSpans ?? maxSpans,
          errorReference: f.pieces[0].referenceKind,
          referenceSize: Number(f.pieces[0].reference.toFixed(6)),
          box: f.pieces[0].box,
          bezierControls: pieceJson[0].bezierControls,
          chain: pieceJson[0].chain,
          svg: {
            longSideMm: 100,
            widthMm: Number((vb[2] * kMM).toFixed(3)),
            heightMm: Number((vb[3] * kMM).toFixed(3)),
            ...(f.spec.view ? { view: f.spec.view, note: "a square window on the model; the whole chain is in this file" } : {}),
          },
        }
      : {
          format: "curve-lab.cubic-chain/1",
          name: f.spec.id,
          formula: f.spec.formula,
          note: f.spec.note,
          pipeline: [
            "each piece's exact rows are the record",
            "each converted to the Bernstein basis exactly (app/src/lib/bezier-form.ts)",
            "each placed by a rigid rotation and translation at its join station, as the page draws it",
            "split by de Casteljau; each span matched by the cubic through its ends and end tangents",
            "spans halved until the proven control-net bound is at most the tolerance",
          ],
          tolerance: f.tol,
          maxSpans: f.spec.maxSpans ?? maxSpans,
          errorReference: "short side of each piece's own box",
          spansTotal: f.spansTotal,
          chains: pieceJson,
          svg: {
            longSideMm: 100,
            widthMm: Number((vb[2] * kMM).toFixed(3)),
            heightMm: Number((vb[3] * kMM).toFixed(3)),
            ...(f.spec.view ? { view: f.spec.view, note: "a square window on the model; the whole chain is in this file" } : {}),
          },
        };

  writeFileSync(path.join(out, `${f.spec.id}.svg`), svg);
  writeFileSync(path.join(out, `${f.spec.id}.json`), `${JSON.stringify(json, null, 2)}\n`);
  console.log(
    `${f.spec.id}: ${f.pieces.map((p) => `${p.spans.length} spans`).join(" + ")}, ` +
      `worst ${(100 * f.worst).toFixed(4)}% of the ${f.pieces[0].referenceKind}` +
      (f.pieces.length > 1 ? ` (${f.spansTotal} spans in the figure)` : ""),
  );
}
