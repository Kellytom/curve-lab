/**
 * app/src/lib/variety-solver.ts — fit an actual variety-family formula
 * (catastrophe potential / cusp manifold / bifurcation or chaotic map) to a
 * target path, then generate the left/right companion curves from the same
 * fitted formula with its parameters varied by the two width controls.
 *
 * This is deliberately not a polynomial/Bézier fit: every candidate is a
 * named catastrophe or chaotic formula from the project's variety work. The
 * fit is a rough shape fit by deterministic parameter search; the fitted
 * formula is returned in target coordinates for a grey reference drawing and
 * the side curves are evaluations of the same formula with varied parameters.
 */

import { num, q, type Qa } from "./exact-rational.ts";
import { mobiusStep } from "./catastrophe.ts";

export type FitPoint = [number, number];

export interface VarietyFit {
  familyId: string;
  familyName: string;
  kind: "catastrophe" | "chaos";
  formula: string;
  formulaWithParams: string;
  params: Record<string, number>;
  residual: number;
  /** steepest |dy/dx| of the fitted shape after normalising x and y to [0,1] */
  maxDropSlope: number;
  reversed: boolean;
  leftWidth: number;
  rightWidth: number;
  leftParams: Record<string, number>;
  rightParams: Record<string, number>;
  leftFormulaWithParams: string;
  rightFormulaWithParams: string;
  greyPoints: FitPoint[];
  leftPoints: FitPoint[];
  rightPoints: FitPoint[];
  warnings: string[];
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  diagonal: number;
}

interface FamilyDef {
  id: string;
  name: string;
  kind: "catastrophe" | "chaos";
  formula: string;
  candidates: Array<Record<string, number>>;
  sample: (params: Record<string, number>, count?: number) => FitPoint[];
  perturb: (params: Record<string, number>, sign: 1 | -1, amount: number) => Record<string, number>;
  formulaWithParams: (params: Record<string, number>) => string;
}

const fmt = (value: number, places = 4): string => {
  const text = value.toFixed(places).replace(/\.?0+$/, "");
  return text === "" || text === "-0" ? "0" : text;
};

/** signed term for a displayed polynomial, e.g. 9τ, − τ² */
const signedTerm = (value: number, variable: string): string => {
  const abs = Math.abs(value);
  const body = Math.abs(abs - 1) < 1e-9 ? variable : `${fmt(abs)}${variable}`;
  return value >= 0 ? ` + ${body}` : ` − ${body}`;
};

const boundsOf = (points: FitPoint[]): Bounds => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0, diagonal: 0 };
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return { minX, minY, maxX, maxY, width, height, diagonal: Math.hypot(width, height) };
};

function resampleByArcLength(points: FitPoint[], count: number): FitPoint[] {
  const clean: FitPoint[] = [];
  for (const point of points) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    const last = clean[clean.length - 1];
    if (last && Math.hypot(point[0] - last[0], point[1] - last[1]) < 1e-12) continue;
    clean.push([point[0], point[1]]);
  }
  if (clean.length < 2) return clean;
  const cumulative = [0];
  for (let i = 1; i < clean.length; i += 1) {
    cumulative.push(
      cumulative[i - 1] + Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]),
    );
  }
  const total = cumulative[cumulative.length - 1] || 1;
  const out: FitPoint[] = [];
  let cursor = 0;
  for (let k = 0; k < count; k += 1) {
    const target = (total * k) / (count - 1);
    while (cursor < clean.length - 2 && cumulative[cursor + 1] < target) cursor += 1;
    const span = cumulative[cursor + 1] - cumulative[cursor] || 1;
    const f = Math.max(0, Math.min(1, (target - cumulative[cursor]) / span));
    out.push([
      clean[cursor][0] + (clean[cursor + 1][0] - clean[cursor][0]) * f,
      clean[cursor][1] + (clean[cursor + 1][1] - clean[cursor][1]) * f,
    ]);
  }
  return out;
}

const normalizeToUnit = (points: FitPoint[], bounds: Bounds): FitPoint[] =>
  points.map(([x, y]) => [
    bounds.width > 1e-12 ? (x - bounds.minX) / bounds.width : 0,
    bounds.height > 1e-12 ? (y - bounds.minY) / bounds.height : 0,
  ]);

const list = (values: number[]): number[] => values;

function buildFamilies(): FamilyDef[] {
  const families: FamilyDef[] = [];

  // Catastrophe cliff: smoothstep rise, a crest, then a rational quadratic
  // fall whose tangent is vertical at u2 (like the cusp equilibrium jump).
  // x = u in the unit box; the fit maps the unit box to the target path.
  families.push({
    id: "catastrophe-cliff",
    name: "catastrophe cliff — smoothstep rise with vertical quadratic fall",
    kind: "catastrophe",
    formula:
      "x = u; rise z = H(3s² − 2s³) on [0,u₁]; crest z = H on [u₁,u₂]; fall x = u₂ + (1 − u₂)t², z = T + (H − T)(1 − t)²",
    // u₁/u₂ span early, middle and late crest alignments so the same cliff
    // formula recognizes a crest shifted left or right along the fitted width
    // (not only the late .65 crest of the first worked example).
    candidates: list([
      0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.38, 0.4, 0.45, 0.5, 0.55, 0.6, 0.625, 0.64, 0.65, 0.68, 0.7, 0.75,
      0.8,
    ]).flatMap((u1) =>
      list([
        0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.38, 0.4, 0.45, 0.5, 0.55, 0.6, 0.625, 0.64, 0.65, 0.68, 0.7, 0.75,
        0.8,
      ])
        .filter((u2) => u2 >= u1)
        .map((u2) => ({ u1, u2, peak: 1, trough: 0 })),
    ),
    sample: (p, count = 240) => {
      const riseCount = Math.max(20, Math.round(count * 0.25));
      const crestCount = p.u2 - p.u1 > 1e-9 ? Math.max(4, Math.round(count * 0.04)) : 0;
      const fallCount = Math.max(36, count - riseCount - crestCount);
      const out: FitPoint[] = [];
      for (let i = 0; i <= riseCount; i += 1) {
        const s = i / riseCount;
        out.push([p.u1 * s, p.peak * (3 * s * s - 2 * s * s * s)]);
      }
      for (let i = 1; i <= crestCount; i += 1) {
        out.push([p.u1 + ((p.u2 - p.u1) * i) / crestCount, p.peak]);
      }
      for (let i = 1; i <= fallCount; i += 1) {
        const t = i / fallCount;
        out.push([p.u2 + (1 - p.u2) * t * t, p.trough + (p.peak - p.trough) * (1 - t) * (1 - t)]);
      }
      return out;
    },
    perturb: (p, sign, amount) => ({
      u1: Math.min(0.95, Math.max(0.05, p.u1 + sign * amount * 0.12)),
      u2: Math.min(0.95, Math.max(0.05, p.u2 + sign * amount * 0.12)),
      peak: Math.max(0.2, p.peak * (1 + sign * amount * 0.35)),
      trough: p.trough + sign * amount * 0.1,
    }),
    formulaWithParams: (p) =>
      `x = u; rise z = ${fmt(p.peak)}(3s² − 2s³), s = u/${fmt(p.u1)}, 0 ≤ u ≤ ${fmt(p.u1)}; crest z = ${fmt(p.peak)}, ${fmt(p.u1)} ≤ u ≤ ${fmt(p.u2)}; fall x = ${fmt(p.u2)} + ${fmt(1 - p.u2)}t², z = ${fmt(p.trough)} + ${fmt(p.peak - p.trough)}(1 − t)², 0 ≤ t ≤ 1`,
  });

  // Convexity-rule cliff: every segment is convex with a single monotone
  // slope — a vertical straight wall, a convex rational-conic rise, an
  // optional flat crest, and a convex rational-conic fall. Both conics use the
  // fixed rational quarter-turn weight w = 17/24 (a rational approximation of
  // √2/2, so each quarter-turn is nearly a circular arc and has no inflection
  // point). Tangents are vertical at the wall/crest joins and horizontal at
  // the crest/end, matching a turtle path built from straight runs and circular
  // arcs.
  const conicW = 17 / 24;
  families.push({
    id: "convex-cliff",
    name: "convex cliff — rational conic segments with vertical wall",
    kind: "catastrophe",
    formula:
      "Q(r) = 12 − 7r + 7r² (the ×12 integer form of the rational weight w = 17/24); wall (0≤s≤1): x = 0, z = W H s; rise (0≤τ≤1): x = 60u₁τ²/Q(τ), z = H[12W + (17−24W)τ + (12W−5)τ²]/Q(τ); crest (u₁≤x≤u₂): z = H; fall (0≤t≤1): x = 5[12u₂ − 7u₂t + (12−5u₂)t²]/Q(t), z = 12H(1−t)²/Q(t)",
    candidates: list([0, 1 / 6, 1 / 4, 1 / 3, 3 / 8, 1 / 2]).flatMap((wall) =>
      list([0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75]).flatMap((u1) =>
        list([0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75])
          .filter((u2) => u2 >= u1)
          .map((u2) => ({ wall, u1, u2, peak: 1 })),
      ),
    ),
    sample: (p, count = 240) => {
      const H = p.peak;
      const out: FitPoint[] = [];
      const wallCount = Math.max(4, Math.round(count * 0.08));
      const riseCount = Math.max(24, Math.round(count * 0.3));
      const crestCount = p.u2 - p.u1 > 1e-9 ? Math.max(4, Math.round(count * 0.04)) : 0;
      const fallCount = Math.max(36, count - wallCount - riseCount - crestCount);
      const Q = (r: number): number => 12 - 7 * r + 7 * r * r;
      for (let i = 0; i <= wallCount; i += 1) {
        const s = i / wallCount;
        out.push([0, p.wall * H * s]);
      }
      for (let i = 1; i <= riseCount; i += 1) {
        const t = i / riseCount;
        const q = Q(t);
        out.push([
          (60 * p.u1 * t * t) / q,
          (H * (12 * p.wall + (17 - 24 * p.wall) * t + (12 * p.wall - 5) * t * t)) / q,
        ]);
      }
      for (let i = 1; i <= crestCount; i += 1) {
        out.push([5 * (p.u1 + ((p.u2 - p.u1) * i) / crestCount), H]);
      }
      for (let i = 1; i <= fallCount; i += 1) {
        const t = i / fallCount;
        const q = Q(t);
        out.push([
          (5 * (12 * p.u2 - 7 * p.u2 * t + (12 - 5 * p.u2) * t * t)) / q,
          (12 * H * (1 - t) * (1 - t)) / q,
        ]);
      }
      return out;
    },
    perturb: (p, sign, amount) => ({
      wall: Math.min(0.85, Math.max(0, p.wall + sign * amount * 0.12)),
      u1: Math.min(0.9, Math.max(0.05, p.u1 + sign * amount * 0.08)),
      u2: Math.min(0.95, Math.max(0.05, p.u2 + sign * amount * 0.08)),
      peak: Math.max(0.2, p.peak * (1 + sign * amount * 0.35)),
    }),
    formulaWithParams: (p) => {
      const wallZ = p.wall * p.peak;
      const crestStart = 5 * p.u1;
      const crestEnd = 5 * p.u2;
      const crestText =
        Math.abs(crestEnd - crestStart) < 1e-9
          ? `z = ${fmt(p.peak)} at the single crest point x = ${fmt(crestStart)}`
          : `z = ${fmt(p.peak)} on ${fmt(crestStart)} ≤ x ≤ ${fmt(crestEnd)}`;
      return `Q(r) = 12 − 7r + 7r² (×12 integer form of weight w = 17/24); fitted W = ${fmt(p.wall)}, u₁ = ${fmt(p.u1)}, u₂ = ${fmt(p.u2)}, H = ${fmt(p.peak)}. Continuous three-piece curve: wall (0≤s≤1): x = 0, z = ${fmt(wallZ)}s; rise (0≤τ≤1): x = ${fmt(60 * p.u1)}τ²/Q(τ), z = ${fmt(p.peak)}[${fmt(12 * p.wall)}${signedTerm(17 - 24 * p.wall, "τ")}${signedTerm(12 * p.wall - 5, "τ²")}]/Q(τ); crest: ${crestText}; fall (0≤t≤1): x = [${fmt(60 * p.u2)}${signedTerm(-35 * p.u2, "t")}${signedTerm(5 * (12 - 5 * p.u2), "t²")}]/Q(t), z = ${fmt(12 * p.peak)}(1 − t)²/Q(t)`;
    },
  });

  // A3 cusp catastrophe potential V(u) = u^4/4 + a u^2/2 + b u
  families.push({
    id: "cusp-potential",
    name: "cusp catastrophe potential A3",
    kind: "catastrophe",
    formula: "V(u) = u⁴/4 + a u²/2 + b u",
    candidates: list([-4, -2, -1, 0, 1, 2, 4]).flatMap((a) =>
      list([-4, -2, -1, 0, 1, 2, 4]).map((b) => ({ a, b })),
    ),
    sample: (p, count = 220) =>
      Array.from({ length: count }, (_, i) => {
        const u = -1 + (2 * i) / (count - 1);
        return [u, u ** 4 / 4 + (p.a * u * u) / 2 + p.b * u] as FitPoint;
      }),
    perturb: (p, sign, amount) => ({
      a: p.a + sign * amount * 5,
      b: p.b + sign * amount * 2,
    }),
    formulaWithParams: (p) => `V(u) = u⁴/4 + (${fmt(p.a)})u²/2 + (${fmt(p.b)})u`,
  });

  // Cusp catastrophe manifold b = z^3 − a z with rational Mobius step
  families.push({
    id: "cusp-manifold",
    name: "cusp catastrophe manifold b = z³ − a z",
    kind: "catastrophe",
    formula: "a = −1 + 2s, z = z₁ s, b = z³ − a z, s = k u/(1 + (k − 1)u)",
    candidates: list([0.25, 0.5, 1, 2, 4, 8]).flatMap((k) => list([1.2, 2, 3]).map((z1) => ({ k, z1 }))),
    sample: (p, count = 220) =>
      Array.from({ length: count }, (_, i) => {
        const u = i / (count - 1);
        const s = num(
          mobiusStep(q(BigInt(Math.round(p.k * 10000)), 10000n), q(BigInt(Math.round(u * 10000)), 10000n)),
        );
        const a = -1 + 2 * s;
        const z = p.z1 * s;
        return [a, z * z * z - a * z] as FitPoint;
      }),
    perturb: (p, sign, amount) => ({
      k: Math.max(0.05, p.k * (1 + sign * amount * 1.5)),
      z1: Math.max(0.2, p.z1 * (1 + sign * amount * 0.8)),
    }),
    formulaWithParams: (p) => `s = ${fmt(p.k)}u/(1 + (${fmt(p.k - 1)})u), z = ${fmt(p.z1)}s, b = z³ − a z`,
  });

  // A2 fold catastrophe potential V(u) = u^3/3 + a u
  families.push({
    id: "fold-potential",
    name: "fold catastrophe potential A2",
    kind: "catastrophe",
    formula: "V(u) = u³/3 + a u",
    candidates: list([-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3]).map((a) => ({ a })),
    sample: (p, count = 220) =>
      Array.from({ length: count }, (_, i) => {
        const u = -1 + (2 * i) / (count - 1);
        return [u, u ** 3 / 3 + p.a * u] as FitPoint;
      }),
    perturb: (p, sign, amount) => ({ a: p.a + sign * amount * 6 }),
    formulaWithParams: (p) => `V(u) = u³/3 + (${fmt(p.a)})u`,
  });

  // Bimodal chaotic map
  families.push({
    id: "bimodal-map",
    name: "bimodal crisis map",
    kind: "chaos",
    formula: "f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²)",
    candidates: list([2, 3, 4, 5, 6, 7, 8, 9]).flatMap((r) => list([0.25, 0.5, 0.75]).map((c) => ({ r, c }))),
    sample: (p, count = 220) =>
      Array.from({ length: count }, (_, i) => {
        const x = i / (count - 1);
        const c = p.c;
        const d = 0.25;
        const b = 0.2;
        const y = (p.r * x * (1 - x) * ((x - c) ** 2 + d)) / (1 + b * x * x);
        return [x, y] as FitPoint;
      }),
    perturb: (p, sign, amount) => ({
      r: Math.max(0.5, p.r * (1 + sign * amount * 1.5)),
      c: Math.min(0.9, Math.max(0.1, p.c + sign * amount * 0.1)),
    }),
    formulaWithParams: (p) => `f(x) = ${fmt(p.r)}x(1−x)((x−${fmt(p.c)})²+1/4)/(1+x²/5)`,
  });

  // Rational circle / torus map
  families.push({
    id: "torus-map",
    name: "rational circle / torus map",
    kind: "chaos",
    formula: "v(u) = u + 1/3 − K u(1−u)(1−2u)/(1+4u(1−u))",
    candidates: list([-4, -3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4]).map((K) => ({ K })),
    sample: (p, count = 220) =>
      Array.from({ length: count }, (_, i) => {
        const u = i / (count - 1);
        const y = u + 1 / 3 - (p.K * u * (1 - u) * (1 - 2 * u)) / (1 + 4 * u * (1 - u));
        return [u, y] as FitPoint;
      }),
    perturb: (p, sign, amount) => ({ K: p.K + sign * amount * 8 }),
    formulaWithParams: (p) => `v(u) = u + 1/3 − (${fmt(p.K)})u(1−u)(1−2u)/(1+4u(1−u))`,
  });

  // Logistic map graph f_r(x) = r x(1−x)
  families.push({
    id: "logistic-graph",
    name: "logistic map graph",
    kind: "chaos",
    formula: "f_r(x) = r x(1−x)",
    candidates: list([2.8, 3, 3.2, 3.5, 3.8, 4]).map((r) => ({ r })),
    sample: (p, count = 220) =>
      Array.from({ length: count }, (_, i) => {
        const x = i / (count - 1);
        return [x, p.r * x * (1 - x)] as FitPoint;
      }),
    perturb: (p, sign, amount) => ({ r: Math.max(0.5, p.r * (1 + sign * amount * 1.5)) }),
    formulaWithParams: (p) => `f(x) = ${fmt(p.r)}x(1−x)`,
  });

  return families;
}

const FAMILIES = buildFamilies();

function rmsScore(a: FitPoint[], b: FitPoint[]): number {
  const n = Math.min(a.length, b.length);
  if (!n) return Infinity;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = a[i][0] - b[i][0];
    const dy = a[i][1] - b[i][1];
    sum += dx * dx + dy * dy;
  }
  return Math.sqrt(sum / n);
}

export function solveVarietyCurve(
  targetInput: FitPoint[],
  options: {
    leftWidth?: number;
    rightWidth?: number;
    samples?: number;
    excludeFamilies?: string[];
  } = {},
): VarietyFit | null {
  const sampleCount = Math.max(16, Math.floor(options.samples ?? 65));
  const targetBounds = boundsOf(targetInput);
  if (targetBounds.diagonal < 1e-9) return null;
  // Compare in the normalised unit box before arc-length resampling: raw-data
  // arc length depends on the target's aspect ratio, while the formula's model
  // box is square. Normalising first keeps point correspondence by shape.
  const targetNorm = resampleByArcLength(normalizeToUnit(targetInput, targetBounds), sampleCount);
  if (targetNorm.length < 2) return null;
  const reversedTargetNorm = [...targetNorm].reverse();
  const excluded = new Set(options.excludeFamilies ?? []);
  let best: {
    family: FamilyDef;
    params: Record<string, number>;
    residual: number;
    reversed: boolean;
    modelBounds: Bounds;
  } | null = null;

  for (const family of FAMILIES) {
    if (excluded.has(family.id)) continue;
    for (const params of family.candidates) {
      const rawFull = family.sample(params, 240);
      if (rawFull.length < 2) continue;
      const modelBounds = boundsOf(rawFull);
      if (modelBounds.diagonal < 1e-9) continue;
      const norm = resampleByArcLength(normalizeToUnit(rawFull, modelBounds), sampleCount);
      if (norm.length < 2) continue;
      const forward = rmsScore(targetNorm, norm);
      const backward = rmsScore(reversedTargetNorm, norm);
      const reversed = backward < forward;
      const residual = reversed ? backward : forward;
      if (!best || residual < best.residual) {
        best = { family, params, residual, reversed, modelBounds };
      }
    }
  }
  if (!best) return null;

  const steepnessOf = (family: FamilyDef, params: Record<string, number>): number => {
    const raw = family.sample(params, 480);
    const b = boundsOf(raw);
    if (b.diagonal < 1e-9 || b.width < 1e-9 || b.height < 1e-9) return 0;
    const normalized = resampleByArcLength(normalizeToUnit(raw, b), sampleCount);
    let steepest = 0;
    for (let i = 1; i < normalized.length; i += 1) {
      const dx = Math.abs(normalized[i][0] - normalized[i - 1][0]);
      const dy = Math.abs(normalized[i][1] - normalized[i - 1][1]);
      if (dx > 1e-9) steepest = Math.max(steepest, dy / dx);
    }
    return steepest;
  };
  const maxDropSlope = Math.round(steepnessOf(best.family, best.params) * 100) / 100;
  const leftWidth = Math.max(0, options.leftWidth ?? 0.5);
  const rightWidth = Math.max(0, options.rightWidth ?? 0.5);
  const orient = (points: FitPoint[]): FitPoint[] => (best.reversed ? [...points].reverse() : points);
  const mapUnitToTarget = (points: FitPoint[]): FitPoint[] =>
    points.map(([x, y]) => [
      targetBounds.minX + x * targetBounds.width,
      targetBounds.minY + y * targetBounds.height,
    ]);
  const variantPoints = (params: Record<string, number>, count = 180): FitPoint[] => {
    const raw = best.family.sample(params, 240);
    const unit = resampleByArcLength(normalizeToUnit(raw, best.modelBounds), count);
    return mapUnitToTarget(orient(unit));
  };
  const greyPoints = variantPoints(best.params, 220);
  const averageDistance = (points: FitPoint[], reference: FitPoint[]): number => {
    let total = 0;
    for (const [x, y] of points) {
      let nearest = Infinity;
      for (const [rx, ry] of reference) {
        const dx = x - rx;
        const dy = y - ry;
        const distance = dx * dx + dy * dy;
        if (distance < nearest) nearest = distance;
      }
      total += Math.sqrt(nearest);
    }
    return points.length ? total / points.length : 0;
  };
  const interpolateParams = (
    from: Record<string, number>,
    to: Record<string, number>,
    t: number,
  ): Record<string, number> =>
    Object.fromEntries(Object.keys(from).map((key) => [key, from[key] + (to[key] - from[key]) * t]));
  const sideFor = (sign: 1 | -1, width: number): { params: Record<string, number>; points: FitPoint[] } => {
    if (width <= 0) {
      return { params: best.params, points: greyPoints };
    }
    const farParams = best.family.perturb(best.params, sign, 1);
    const at = (t: number) => {
      const params = interpolateParams(best.params, farParams, t);
      return { params, points: variantPoints(params, 160) };
    };
    let high = 1;
    let scored = at(high);
    let distance = averageDistance(scored.points, greyPoints);
    let attempts = 0;
    while (distance < width * 1.05 && attempts < 16 && high < 1024) {
      high *= 2;
      scored = at(high);
      distance = averageDistance(scored.points, greyPoints);
      attempts += 1;
    }
    let low = 0;
    for (let iteration = 0; iteration < 18; iteration += 1) {
      const mid = (low + high) / 2;
      const candidate = at(mid);
      const candidateDistance = averageDistance(candidate.points, greyPoints);
      if (candidateDistance < width) low = mid;
      else high = mid;
    }
    const chosen = at((low + high) / 2);
    if (!chosen.points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) {
      return chosen;
    }
    return scored;
  };
  const leftSide = sideFor(1, leftWidth);
  const rightSide = sideFor(-1, rightWidth);
  const leftParams = leftSide.params;
  const rightParams = rightSide.params;
  const leftPoints = leftSide.points;
  const rightPoints = rightSide.points;
  const warnings: string[] = [];
  if (leftPoints.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) {
    warnings.push("left side produced a non-finite point");
  }
  if (rightPoints.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) {
    warnings.push("right side produced a non-finite point");
  }

  return {
    familyId: best.family.id,
    familyName: best.family.name,
    kind: best.family.kind,
    formula: best.family.formula,
    formulaWithParams: best.family.formulaWithParams(best.params),
    params: best.params,
    residual: Math.round(best.residual * 1e6) / 1e6,
    maxDropSlope,
    reversed: best.reversed,
    leftWidth,
    rightWidth,
    leftParams,
    rightParams,
    leftFormulaWithParams: best.family.formulaWithParams(leftParams),
    rightFormulaWithParams: best.family.formulaWithParams(rightParams),
    greyPoints,
    leftPoints,
    rightPoints,
    warnings,
  };
}

/** readable parameter list, e.g. `u1 = 0.65, u2 = 0.65, peak = 1, trough = 0` */
export function varietyParamSummary(params: Record<string, number>): string {
  const entries = Object.entries(params);
  if (!entries.length) return "no parameters";
  return entries.map(([key, value]) => `${key} = ${fmt(value)}`).join(", ");
}

/** plain-English explanation shown directly below the illustration */
export function varietyFitExplanation(fit: VarietyFit | null): string {
  if (!fit) return "No variety formula fit is available for this path.";
  const drop =
    fit.maxDropSlope >= 10
      ? `The recommended sharp-drop check is the steepest drop slope of the grey curve after normalising its bounding box to a unit square: ${fit.maxDropSlope.toFixed(1)} (rise over run; larger is steeper). That is a sharp drop off.`
      : `Its steepest drop slope after normalising the bounding box to a unit square is ${fit.maxDropSlope.toFixed(1)} (rise over run), so this fit is smooth rather than a cliff.`;
  const cliff =
    fit.familyId === "catastrophe-cliff"
      ? "The rise is a smoothstep H(3s² − 2s³) up to the crest height H at u₁, the crest stays at H until u₂, and the fall is the rational quadratic x = u₂ + (1 − u₂)t², z = T + (H − T)(1 − t)². Its tangent is vertical at the crest, so the fall drops almost straight down at u₂ and then eases out to the trough T at the right edge."
      : fit.familyId === "convex-cliff"
        ? "The convexity rule uses the integer denominator Q(r) = 12 − 7r + 7r², the ×12 form of the rational weight w = 17/24 (nearly a quarter circle). It is one continuous curve joined across three parameter ranges: a vertical wall, a convex rational rise up to the crest at u₁, and a mirror convex rational fall from u₂ to the x-axis. Each curved segment has one monotone slope and no inflection inside it; at a single-point crest the horizontal end of the rise meets the vertical start of the fall at a corner."
        : "The family's formula above is evaluated over the whole path rather than glued together from generic polynomial or Bézier spans.";
  return `This is a rough fit of an actual variety formula (${fit.familyName}) over the whole high-level curve, not an exact copy of the turtle path and not a generic Bézier or polynomial fit. ${cliff} The unit box of the formula is stretched onto the target curve's bounding box, and the residual ${fit.residual.toFixed(4)} is the arc-length-resampled RMS distance between them in that unit box (lower is closer). ${drop} The two 1 pt side curves use the same fitted formula with parameters varied independently by the left width (${fmt(fit.leftWidth)}) and right width (${fmt(fit.rightWidth)}); their parameters are shown below. Crossings with the main curve or each other are counted in the companion readout, not treated as problems.`;
}

/** textual summary of the fitted family, parameters and residual */
export function varietyFitText(fit: VarietyFit | null): string {
  if (!fit) return "no variety formula fit";
  return `${fit.familyName} (${fit.formulaWithParams}) · residual ${fit.residual.toFixed(4)} · widths L ${fmt(
    fit.leftWidth,
  )} / R ${fmt(fit.rightWidth)}`;
}

/** sample the fitted grey formula as a compact string of target points */
export function fittedGreySvgPolyline(fit: VarietyFit): FitPoint[] {
  return fit.greyPoints;
}

export function toRationalPoint(point: FitPoint, denominator = 10000): { x: Qa; y: Qa } {
  const d = BigInt(denominator);
  return {
    x: q(BigInt(Math.round(point[0] * denominator)), d),
    y: q(BigInt(Math.round(point[1] * denominator)), d),
  };
}
