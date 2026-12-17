/**
 * app/src/lib/chaos.ts — exact rational bifurcation and deterministic iterated maps.
 *
 * 1. A rational saddle-node bifurcation: fixed points of x ↦ x² + λ solve
 *    x² − x + λ = 0, whose discriminant 1 − 4λ vanishes at λ = 1/4.
 * 2. The logistic map x ↦ r x (1 − x): exact rational fixed points and their
 *    multipliers (stability), exact rational orbit separation, and a separately
 *    labelled sampled attractor window and Lyapunov exponent (the log makes those
 *    two measures floating-point samples by nature).
 * 3. Exact rational families beside the logistic map: a skew-denominator map, a
 *    bimodal map, an intermittency normal form, a rational circle map and a
 *    stereographic spiral with an elevated return.
 *
 * No trigonometry, exponentials, random numbers, vine, DOM or SVG imports enter
 * these functions. This module depends only on `exact-rational.ts`.
 */

import {
  num,
  q,
  qadd,
  qsub,
  qmul,
  qdiv,
  qneg,
  rat,
  qLabel,
  qDecimal,
  ONE,
  ZERO,
  type Qa,
} from "./exact-rational.ts";

export { qLabel, qDecimal };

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

export function bifurcationText(lambda: Qa): string {
  const r = bifurcationAt(lambda);
  const roots = r.roots.length ? r.roots.map(qLabel).join(", ") : "none";
  return `λ = ${qLabel(r.lambda)} · Δ = 1 − 4λ = ${qLabel(r.discriminant)} · ${r.regime} · exact rational fixed points: ${roots}`;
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

export interface LogisticFixedPoint {
  x: Qa;
  /** f'(x) = r (1 − 2x), the exact multiplier */
  multiplier: Qa;
  stable: boolean;
  /** |multiplier| = 1: the period-doubling or exchange boundary */
  neutral: boolean;
}

/** fixed points of the logistic map and their exact stability multipliers */
export function logisticFixedPoints(r: Qa): LogisticFixedPoint[] {
  const classify = (x: Qa, multiplier: Qa): LogisticFixedPoint => {
    const abs = qAbs(multiplier);
    const cmp = qCompare(abs, ONE);
    return { x, multiplier, stable: cmp < 0, neutral: cmp === 0 };
  };
  const origin = classify(ZERO, r);
  if (r.n === 0n) return [origin];
  // x* = 1 − 1/r has multiplier f'(x*) = r (1 − 2(1 − 1/r)) = 2 − r
  return [origin, classify(qsub(ONE, qdiv(ONE, r)), qsub(q(2n), r))];
}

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
  /** sampled Lyapunov exponent (natural log base) from the kept double orbit */
  lyapunov: number;
  lyapunovLabel: string;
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
  let logSum = 0;
  for (let i = 0; i < CHAOS_KEEP; i++) {
    // standard Lyapunov sum: average ln|f'(x)| = ln|r (1 − 2x)| along the orbit
    const derivative = Math.abs(rn * (1 - 2 * x));
    if (derivative > 0) logSum += Math.log(derivative);
    else logSum = -Infinity;
    x = rn * x * (1 - x);
    if (x < min) min = x;
    if (x > max) max = x;
  }
  const lyapunov = logSum / CHAOS_KEEP;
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
    lyapunov,
    lyapunovLabel: `sampled doubles: λ = (1/${CHAOS_KEEP}) Σ ln|r(1 − 2xᵢ)| after ${CHAOS_DROP} discarded steps`,
  };
}

export function chaosText(r: Qa): string {
  const ex = chaosExperiment(r);
  const direction = ex.grew ? "grows" : "shrinks";
  return (
    `r = ${qLabel(r)} · exact orbit from x₀ = ${qLabel(ex.x0)} and twin ${qLabel(ex.twin0)} ` +
    `(initial separation ${qLabel(ex.initialSeparation)}) · after ${ex.steps} exact rational steps ` +
    `separation ${direction} to ${qDecimal(ex.separation, 6)} (×${qDecimal(ex.growth, 4)}) · ` +
    `attractor window ${ex.attractor.min.toFixed(4)} … ${ex.attractor.max.toFixed(4)} (${ex.attractor.label}) · ` +
    `Lyapunov exponent λ = ${Number.isFinite(ex.lyapunov) ? ex.lyapunov.toFixed(4) : "−∞"} ` +
    `(${ex.lyapunovLabel})`
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Exact rational families beside the logistic map                 */
/* ------------------------------------------------------------------ */

/** rational skew map: x ↦ r x (1 − x) / (1 + a x) */
export const rationalSkewMap = (r: Qa, a: Qa, x: Qa): Qa =>
  qdiv(qmul(qmul(r, x), qsub(ONE, x)), qadd(ONE, qmul(a, x)));

/** rational bimodal map: x ↦ r x (1 − x) ((x − c)² + d) / (1 + b x²) */
export const bimodalMap = (r: Qa, c: Qa, d: Qa, b: Qa, x: Qa): Qa => {
  const xc = qsub(x, c);
  const numerator = qmul(qmul(r, x), qmul(qsub(ONE, x), qadd(qmul(xc, xc), d)));
  return qdiv(numerator, qadd(ONE, qmul(b, qmul(x, x))));
};

/** cubic intermittency normal form: x ↦ x + eps + a x² + b x³ */
export const intermittencyMap = (eps: Qa, a: Qa, b: Qa, x: Qa): Qa => {
  const x2 = qmul(x, x);
  const x3 = qmul(x2, x);
  return qadd(qadd(x, eps), qadd(qmul(a, x2), qmul(b, x3)));
};

/** rational circle map: u ↦ u + 1/3 − K u(1−u)(1−2u) / (1 + 4u(1−u)) */
export function torusCircleMap(u: Qa, K: Qa): Qa {
  const oneMinus = qsub(ONE, u);
  const bump = qmul(u, oneMinus);
  const cubic = qmul(bump, qsub(ONE, qmul(q(2n), u)));
  const correction = qdiv(qmul(K, cubic), qadd(ONE, qmul(q(4n), bump)));
  return qsub(qadd(u, q(1n, 3n)), correction);
}

/**
 * Rational stereographic spiral with an elevated return. On the unit circle the
 * stereographic parameter is x = (1 − u²)/(1 + u²), y = 2u/(1 + u²); the return
 * lifts y by u²/(1 + u²), giving the exact rational point
 * (x, y) = ((1 − u²)/(1 + u²), (2u + u²)/(1 + u²)).
 */
export function shilnikovRational(u: Qa): { x: Qa; y: Qa } {
  const d = qadd(ONE, qmul(u, u));
  const u2 = qmul(u, u);
  return {
    x: qdiv(qsub(ONE, u2), d),
    y: qdiv(qadd(qmul(q(2n), u), u2), d),
  };
}

export { ZERO, ONE };
