/**
 * app/src/lib/vine-dynamics.ts — exact bifurcation, chaos and catastrophe theory.
 *
 * Three deterministic layers sit beside the circle vine:
 *
 * 1. A rational saddle-node bifurcation: the fixed points of x ↦ x² + λ solve
 *    x² − x + λ = 0, whose discriminant 1 − 4λ vanishes at λ = 1/4. Every root
 *    used here is an exact rational fraction. Beside it is the pre-solved cusp
 *    manifold: instead of solving z³ − a z − b = 0 for z, take z and a as smooth
 *    rational functions of the parameter and read b directly as z³ − a z.
 * 2. The logistic map x ↦ r x (1 − x), iterated in exact rational fractions for
 *    the separation readout, with a separately labelled sampled attractor window.
 * 3. The cusp control plane of z³ − a z − b = 0 with exact discriminant
 *    4a³ − 27b² and a regime rule switching between one-well branch and two-well curl.
 *
 * No trigonometry, no exponentials and no random numbers enter these functions.
 */

import { num, q, qadd, qsub, qmul, qdiv, qneg, rat, ONE, ZERO, type Qa } from "./exact-rational.ts";

export const qLabel = (a: Qa): string => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);

/** a readable decimal of an exact fraction, without converting huge numerators to floats */
export function qDecimal(x: Qa, places = 6): string {
  const negative = x.n < 0n;
  const n = negative ? -x.n : x.n;
  const scale = 10n ** BigInt(places);
  const scaled = (n * scale) / x.d;
  if (scaled === 0n && n !== 0n) {
    return `${negative ? "-" : ""}<0.${"0".repeat(Math.max(0, places - 1))}1`;
  }
  const whole = scaled / scale;
  let frac = (scaled % scale).toString().padStart(places, "0");
  frac = frac.replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${frac ? `.${frac}` : ""}`;
}

const qAbs = (a: Qa): Qa => (a.n < 0n ? qneg(a) : a);
const qCompare = (a: Qa, b: Qa): number => {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left < right ? -1 : left > right ? 1 : 0;
};

/* ------------------------------------------------------------------ */
/* 1 · Exact rational bifurcation                                     */
/* ------------------------------------------------------------------ */

export const BIFURCATION_THRESHOLD = rat(1, 4);

export interface BifurcationPreset {
  id: string;
  label: string;
  lambda: Qa;
}

export const BIFURCATION_PRESETS: BifurcationPreset[] = [
  { id: "zero", label: "λ = 0 — two fixed branches at 0 and 1", lambda: rat(0) },
  { id: "below", label: "λ = 3/16 — two fixed branches at 1/4 and 3/4", lambda: rat(3, 16) },
  { id: "threshold", label: "λ = 1/4 — the two branches meet at 1/2", lambda: rat(1, 4) },
  { id: "above", label: "λ = 5/16 — no real fixed branch", lambda: rat(5, 16) },
];

export interface BifurcationReadout {
  lambda: Qa;
  threshold: Qa;
  discriminant: Qa;
  branchCount: 0 | 1 | 2;
  roots: Qa[];
  regime: string;
  formula: string;
}

const integerSqrt = (n: bigint): bigint | null => {
  if (n < 0n) return null;
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x * x === n ? x : null;
};

/** exact square root of a non-negative rational, or null when it is irrational */
export function rationalSqrt(a: Qa): Qa | null {
  if (a.n < 0n) return null;
  const sn = integerSqrt(a.n);
  const sd = integerSqrt(a.d);
  return sn !== null && sd !== null ? q(sn, sd) : null;
}

/** fixed points of x ↦ x² + λ: solve x² − x + λ = 0 exactly */
export function bifurcationAt(lambda: Qa): BifurcationReadout {
  const discriminant = qsub(ONE, qmul(q(4n), lambda));
  let roots: Qa[] = [];
  let branchCount: 0 | 1 | 2;
  let regime: string;
  if (discriminant.n < 0n) {
    branchCount = 0;
    regime = "no real fixed branch";
  } else if (discriminant.n === 0n) {
    branchCount = 1;
    roots = [qdiv(ONE, q(2n))];
    regime = "tangent: the two branches merge";
  } else {
    branchCount = 2;
    const s = rationalSqrt(discriminant);
    if (s) {
      roots = [qdiv(qsub(ONE, s), q(2n)), qdiv(qadd(ONE, s), q(2n))].sort(qCompare);
    }
    regime = s ? "two exact rational branches" : "two real branches (irrational roots)";
  }
  return {
    lambda,
    threshold: BIFURCATION_THRESHOLD,
    discriminant,
    branchCount,
    roots,
    regime,
    formula: "x_{n+1} = x_n² + λ; fixed points: x² − x + λ = 0; Δ = 1 − 4λ",
  };
}

/** the pre-solved rational cusp manifold: x = a, y = z³ − a z, no solver needed */
export interface CuspPathPreset {
  id: string;
  label: string;
  aStart: Qa;
  aEnd: Qa;
  z0: Qa;
  z1: Qa;
  /** positive rational steepness in the Möbius step s(u) = k u / (1 + (k − 1) u) */
  k: Qa;
}

export const CUSP_PATH_PRESETS: CuspPathPreset[] = [
  {
    id: "glide",
    label: "a stays < 0: a −1 → −1/4, one smooth glide",
    aStart: rat(-1),
    aEnd: rat(-1, 4),
    z0: rat(0),
    z1: rat(2),
    k: rat(1),
  },
  {
    id: "cross",
    label: "a crosses 0: a −1 → +1, S-cliff at the crossing",
    aStart: rat(-1),
    aEnd: rat(1),
    z0: rat(0),
    z1: rat(2),
    k: rat(1),
  },
  {
    id: "swift",
    label: "a crosses 0 with the swift step k = 4",
    aStart: rat(-1),
    aEnd: rat(1),
    z0: rat(0),
    z1: rat(2),
    k: rat(4),
  },
  {
    id: "late",
    label: "a crosses 0 with the late step k = 1/4",
    aStart: rat(-1),
    aEnd: rat(1),
    z0: rat(0),
    z1: rat(2),
    k: rat(1, 4),
  },
];

export interface CuspCurvePoint {
  u: Qa;
  s: Qa;
  a: Qa;
  z: Qa;
  x: Qa;
  y: Qa;
}

/** s(u) = k u / (1 + (k − 1) u): exact rational speed control, 0 → 0 and 1 → 1 */
export function mobiusStep(k: Qa, u: Qa): Qa {
  return qdiv(qmul(k, u), qadd(ONE, qmul(qsub(k, ONE), u)));
}

export function cuspPoint(preset: CuspPathPreset, u: Qa): CuspCurvePoint {
  const s = mobiusStep(preset.k, u);
  const a = qadd(preset.aStart, qmul(qsub(preset.aEnd, preset.aStart), s));
  const z = qadd(preset.z0, qmul(qsub(preset.z1, preset.z0), s));
  const y = qsub(qmul(qmul(z, z), z), qmul(a, z));
  return { u, s, a, z, x: a, y };
}

/** where the smooth control a(u) crosses 0, both in s and in u coordinates */
export function cuspCrossing(preset: CuspPathPreset): {
  crosses: boolean;
  sCross: Qa | null;
  uCross: Qa | null;
} {
  const span = qsub(preset.aEnd, preset.aStart);
  if (span.n === 0n) return { crosses: false, sCross: null, uCross: null };
  const sCross = qdiv(qneg(preset.aStart), span);
  if (qCompare(sCross, ZERO) < 0 || qCompare(sCross, ONE) > 0) {
    return { crosses: false, sCross: null, uCross: null };
  }
  // invert s = k u / (1 + (k − 1) u): u = s / (k − s(k − 1))
  const denominator = qsub(preset.k, qmul(sCross, qsub(preset.k, ONE)));
  if (denominator.n === 0n) return { crosses: false, sCross: null, uCross: null };
  return { crosses: true, sCross, uCross: qdiv(sCross, denominator) };
}

export function cuspSamples(preset: CuspPathPreset, count = 64): CuspCurvePoint[] {
  const points: CuspCurvePoint[] = [];
  for (let i = 0; i <= count; i++) points.push(cuspPoint(preset, rat(i, count)));
  return points;
}

export function bifurcationText(lambda: Qa): string {
  const r = bifurcationAt(lambda);
  const roots = r.roots.length ? r.roots.map(qLabel).join(", ") : "none";
  return `λ = ${qLabel(r.lambda)} · Δ = 1 − 4λ = ${qLabel(r.discriminant)} · ${r.regime} · exact rational fixed points: ${roots}`;
}

export function cuspText(preset: CuspPathPreset): string {
  const cross = cuspCrossing(preset);
  const kMinus = qsub(preset.k, ONE);
  const step = kMinus.n === 0n ? "s(u) = u" : `s(u) = ${qLabel(preset.k)}u / (1 + (${qLabel(kMinus)})u)`;
  const result = cross.crosses
    ? `a = 0 at s = ${qLabel(cross.sCross!)}, u = ${qLabel(cross.uCross!)} → S-cliff`
    : "a never crosses 0 → one smooth glide";
  return `${preset.label} · ${step} · ${result}`;
}

/* ------------------------------------------------------------------ */
/* 2 · The logistic map: exact rational orbit, sampled attractor       */
/* ------------------------------------------------------------------ */

export const CHAOS_X0 = rat(1, 10);
export const CHAOS_DELTA = rat(1, 1000);
export const CHAOS_STEPS = 8;
export const CHAOS_DROP = 300;
export const CHAOS_KEEP = 600;

export interface ChaosPreset {
  id: string;
  label: string;
  r: Qa;
}

export const CHAOS_R_PRESETS: ChaosPreset[] = [
  { id: "calm", label: "r = 2 — settles to the fixed point 1/2", r: rat(2) },
  { id: "window", label: "r = 7/2 — a periodic window", r: rat(7, 2) },
  { id: "chaos", label: "r = 4 — deterministic chaos inside [0, 1]", r: rat(4) },
];

export const logisticStep = (r: Qa, x: Qa): Qa => qmul(qmul(r, x), qsub(ONE, x));

export function exactLogisticOrbit(r: Qa, x0: Qa, steps: number): Qa[] {
  const orbit: Qa[] = [x0];
  let x = x0;
  for (let i = 0; i < steps; i++) {
    x = logisticStep(r, x);
    orbit.push(x);
  }
  return orbit;
}

export interface AttractorReadout {
  min: number;
  max: number;
  width: number;
  samples: number;
  label: string;
}

export interface ChaosReadout {
  r: Qa;
  steps: number;
  x0: Qa;
  twin0: Qa;
  initialSeparation: Qa;
  separation: Qa;
  separationByStep: Qa[];
  growth: Qa;
  grew: boolean;
  attractor: AttractorReadout;
}

export function chaosExperiment(r: Qa, steps = CHAOS_STEPS): ChaosReadout {
  const twin0 = qadd(CHAOS_X0, CHAOS_DELTA);
  const orbitA = exactLogisticOrbit(r, CHAOS_X0, steps);
  const orbitB = exactLogisticOrbit(r, twin0, steps);
  const separationByStep = orbitA.map((value, index) => qAbs(qsub(orbitB[index], value)));
  const initialSeparation = qAbs(qsub(twin0, CHAOS_X0));
  const separation = separationByStep[separationByStep.length - 1];
  const growth = qdiv(separation, initialSeparation);

  // attractor window: labelled sampled (doubles) because the exact orbit grows
  // without bound in denominator size after many steps
  const rn = num(r);
  let x = num(CHAOS_X0);
  for (let i = 0; i < CHAOS_DROP; i++) x = rn * x * (1 - x);
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < CHAOS_KEEP; i++) {
    x = rn * x * (1 - x);
    if (x < min) min = x;
    if (x > max) max = x;
  }
  return {
    r,
    steps,
    x0: CHAOS_X0,
    twin0,
    initialSeparation,
    separation,
    separationByStep,
    growth,
    grew: qCompare(separation, initialSeparation) > 0,
    attractor: {
      min,
      max,
      width: max - min,
      samples: CHAOS_KEEP,
      label: `sampled doubles: ${CHAOS_DROP} discarded + ${CHAOS_KEEP} kept steps`,
    },
  };
}

export function chaosText(r: Qa): string {
  const ex = chaosExperiment(r);
  const direction = ex.grew ? "grows" : "shrinks";
  return (
    `r = ${qLabel(r)} · exact orbit from x₀ = ${qLabel(ex.x0)} and twin ${qLabel(ex.twin0)} ` +
    `(initial separation ${qLabel(ex.initialSeparation)}) · after ${ex.steps} exact rational steps ` +
    `separation ${direction} to ${qDecimal(ex.separation, 6)} (×${qDecimal(ex.growth, 4)}) · ` +
    `attractor window ${ex.attractor.min.toFixed(4)} … ${ex.attractor.max.toFixed(4)} (${ex.attractor.label})`
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Cusp catastrophe regime switch                                 */
/* ------------------------------------------------------------------ */

export interface CatastrophePreset {
  id: string;
  label: string;
  a: Qa;
  b: Qa;
  /** exact rational roots of z³ − a z − b = 0 (repeated when the boundary has a double root) */
  roots: Qa[];
}

export const CATASTROPHE_PRESETS: CatastrophePreset[] = [
  {
    id: "branch",
    label: "branch regime — a = 0, b = 1: z³ − 1 = 0",
    a: rat(0),
    b: rat(1),
    roots: [rat(1)],
  },
  {
    id: "curl",
    label: "curl regime — a = 7/4, b = 3/4: two wells, three rational roots",
    a: rat(7, 4),
    b: rat(3, 4),
    roots: [rat(-1), rat(-1, 2), rat(3, 2)],
  },
  {
    id: "boundary",
    label: "switch boundary — a = 3/4, b = 1/4: double root at −1/2",
    a: rat(3, 4),
    b: rat(1, 4),
    roots: [rat(-1, 2), rat(-1, 2), rat(1)],
  },
  {
    id: "branchNeg",
    label: "branch regime — a = 0, b = −1: z³ + 1 = 0",
    a: rat(0),
    b: rat(-1),
    roots: [rat(-1)],
  },
];

export type CatastropheRegime = "branch" | "curl" | "boundary";

export interface CatastropheReadout {
  a: Qa;
  b: Qa;
  /** exact discriminant 4a³ − 27b² of z³ − a z − b */
  discriminant: Qa;
  regime: CatastropheRegime;
  stableStates: 1 | 2;
  description: string;
}

/** the exact cusp discriminant 4a³ − 27b² of z³ − a z − b = 0 */
export function cuspDiscriminant(a: Qa, b: Qa): Qa {
  const a3 = qmul(qmul(a, a), a);
  const b2 = qmul(b, b);
  return qsub(qmul(q(4n), a3), qmul(q(27n), b2));
}

/** evaluate the catastrophe equilibrium polynomial z³ − a z − b exactly */
export function cubicValue(a: Qa, b: Qa, z: Qa): Qa {
  return qsub(qsub(qmul(qmul(z, z), z), qmul(a, z)), b);
}

export function catastropheAt(a: Qa, b: Qa): CatastropheReadout {
  const discriminant = cuspDiscriminant(a, b);
  if (discriminant.n > 0n) {
    return {
      a,
      b,
      discriminant,
      regime: "curl",
      stableStates: 2,
      description: "two stable wells (three real equilibria): the curl can choose either side",
    };
  }
  if (discriminant.n < 0n) {
    return {
      a,
      b,
      discriminant,
      regime: "branch",
      stableStates: 1,
      description: "one stable well (one real equilibrium): a single branch continues",
    };
  }
  return {
    a,
    b,
    discriminant,
    regime: "boundary",
    stableStates: 1,
    description: "double root at the boundary: the switch point between branch and curl",
  };
}

export function catastropheText(preset: CatastrophePreset): string {
  const readout = catastropheAt(preset.a, preset.b);
  return (
    `a = ${qLabel(preset.a)}, b = ${qLabel(preset.b)} · ` +
    `D = 4a³ − 27b² = ${qLabel(readout.discriminant)} · ` +
    `${readout.regime.toUpperCase()} regime — ${readout.description} · ` +
    `roots: ${preset.roots.map(qLabel).join(", ")}`
  );
}

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

/** a labelled sampled drawing of the potential V(z) = z⁴/4 − a z²/2 − b z */
export function potentialSvg(a: Qa, b: Qa, roots: Qa[], width = 520, height = 220): string {
  const an = num(a);
  const bn = num(b);
  const zMin = -2.2;
  const zMax = 2.2;
  const potential = (z: number): number => (z * z * z * z) / 4 - (an * z * z) / 2 - bn * z;
  const samples: Array<[number, number]> = [];
  let vMin = Infinity;
  let vMax = -Infinity;
  for (let i = 0; i <= 140; i++) {
    const z = zMin + ((zMax - zMin) * i) / 140;
    const v = potential(z);
    samples.push([z, v]);
    if (v < vMin) vMin = v;
    if (v > vMax) vMax = v;
  }
  const left = 48;
  const right = 18;
  const top = 46;
  const bottom = 32;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const spanV = vMax - vMin || 1;
  const sx = (z: number): number => left + ((z - zMin) / (zMax - zMin)) * plotW;
  const sy = (v: number): number => top + ((vMax - v) / spanV) * plotH;
  const d = samples.map(([z, v], index) => `${index === 0 ? "M" : "L"}${fmt(sx(z))} ${fmt(sy(v))}`).join(" ");
  const zeroY = Math.max(top, Math.min(top + plotH, sy(0)));
  const dots = roots
    .map((root) => {
      const zn = num(root);
      const v = potential(zn);
      return `<circle cx="${fmt(sx(zn))}" cy="${fmt(sy(v))}" r="4.2" fill="#b0842a" stroke="#2a2118" stroke-width="1.2"/>`;
    })
    .join("");
  const rootLabels = roots
    .map((root) => {
      const zn = num(root);
      const v = potential(zn);
      return `<text x="${fmt(sx(zn))}" y="${fmt(sy(v) - 10)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#2a2118">${qLabel(root)}</text>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Cusp potential for a = ${qLabel(a)}, b = ${qLabel(b)}">
  <rect x="0" y="0" width="${width}" height="${height}" rx="6" fill="#fff"/>
  <text x="16" y="21" font-family="Georgia, serif" font-size="16" font-weight="600" fill="#2a2118">Fig. K2 · Cusp potential V(z) = z⁴/4 − a z²/2 − b z</text>
  <text x="16" y="37" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#6f4a2a">a = ${qLabel(a)}, b = ${qLabel(b)} · gold dots: exact roots of z³ − a z − b = 0 · curve sampled</text>
  <line x1="${left}" y1="${fmt(zeroY)}" x2="${width - right}" y2="${fmt(zeroY)}" stroke="#9b8a6b" stroke-width="1.2"/>
  <line x1="${fmt(sx(0))}" y1="${top}" x2="${fmt(sx(0))}" y2="${height - bottom}" stroke="#9b8a6b" stroke-width="1.2"/>
  <text x="${width - right + 2}" y="${fmt(zeroY + 4)}" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#2a2118">z</text>
  <text x="${fmt(sx(0) + 4)}" y="${top - 4}" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#2a2118">V</text>
  <path d="${d}" fill="none" stroke="#2f6fa8" stroke-width="2"/>
  ${dots}
  ${rootLabels}
</svg>`;
}
