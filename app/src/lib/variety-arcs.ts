/**
 * app/src/lib/variety-arcs.ts — exact-rational circular-arc weave following the
 * invisible cubic Bézier guide.
 *
 * The fitted cubic chain stays an invisible guide; the visible vine is a chain
 * of circle arcs woven around the exact rational profile. Main stations are
 * exact rational profile points at rational u = j/N (default N = 24); each arc
 * passes through its two guide stations and a middle point bowed alternately to
 * one side by a rational offset. Every circle is computed exactly in Qa
 * fractions (centre and radius squared), using the exact rational vector helpers
 * from `vine.ts`; the SVG radius is the double square root of the exact radius
 * squared. Each arc turn angle is variable along the chain and at least the
 * default minimum of 30° (nominal degrees; exact geometry is rational).
 *
 * Branches keep their exact rational cubic control points and are sampled into
 * exact rational circular arcs (two arcs per branch). No leaves, berries,
 * flowers or spirals are drawn.
 */

import { q, qsub, qmul, qdiv, qneg, rat, num, type Qa } from "./exact-rational.ts";
import { vadd, vsub, vscale, vcross, vnorm2, type Vec } from "./vine.ts";
import {
  profilePointExact,
  profileSlopeExact,
  type RationalBranch,
  type VarietyCurve,
} from "./variety-curves.ts";

export interface CircleArc {
  start: [number, number];
  end: [number, number];
  /** circle centre and radius in model units */
  center: [number, number];
  radius: number;
  /** SVG arc flags (computed in the y-down output frame) */
  large: 0 | 1;
  sweep: 0 | 1;
  /** exact rational circle: the endpoints and centre are exact Qa points */
  exact?: {
    start: Vec;
    end: Vec;
    center: Vec;
    radiusSquared: Qa;
  };
}

export interface ArcVine {
  main: CircleArc[];
  branches: CircleArc[][];
  /** turn angle of each main arc, measured in degrees (double readout) */
  angles: number[];
  minAngle: number;
  maxAngle: number;
  /** largest bow of the main vine from the profile centreline, in model units */
  deviation: number;
  /** bow as a percentage of the guide bounding-box diagonal */
  deviationPercent: number;
  /** total circle arcs (main chain + branches) */
  arcCount: number;
  branchArcCount: number;
}

export interface ArcWeaveOptions {
  /** number of arcs in the main stem (default 24, the 20–30 target) */
  arcs?: number;
  /** minimum main arc turn angle in nominal degrees (default 30) */
  minAngleDegrees?: number;
  /** maximum main arc turn angle in nominal degrees (default 90) */
  maxAngleDegrees?: number;
  /** arcs per branch (default 2) */
  branchArcs?: number;
}

export const DEFAULT_ARC_WEAVE: Required<ArcWeaveOptions> = {
  arcs: 24,
  minAngleDegrees: 30,
  maxAngleDegrees: 90,
  branchArcs: 3,
};

const pair = (p: { x: Qa; y: Qa }): [number, number] => [num(p.x), num(p.y)];

const profileVec = (curve: VarietyCurve, u: Qa): Vec => {
  const p = profilePointExact(curve.profile, u);
  return { x: p.x, y: p.z };
};

/** exact circumcircle through three exact rational points */
function circumcircleExact(a: Vec, b: Vec, c: Vec): { center: Vec; radiusSquared: Qa } | null {
  const u = vsub(b, a);
  const v = vsub(c, a);
  const det = vcross(u, v);
  if (det.n === 0n) return null;
  const uu = vnorm2(u);
  const vv = vnorm2(v);
  const den = qmul(q(2n), det);
  const wx = qdiv(qsub(qmul(uu, v.y), qmul(vv, u.y)), den);
  const wy = qdiv(qsub(qmul(vv, u.x), qmul(uu, v.x)), den);
  const center = vadd(a, { x: wx, y: wy });
  return { center, radiusSquared: vnorm2(vsub(a, center)) };
}

/** SVG arc flags from the model points reflected into y-down output coordinates */
const arcFlags = (
  center: [number, number],
  p0: [number, number],
  pm: [number, number],
  p1: [number, number],
): { large: 0 | 1; sweep: 0 | 1 } => {
  const [cx, cy] = center;
  const angle = (p: [number, number]): number => Math.atan2(-(p[1] - cy), p[0] - cx);
  const a0 = angle(p0);
  const a1 = angle(p1);
  const am = angle(pm);
  const tau = Math.PI * 2;
  const norm = (value: number): number => ((value % tau) + tau) % tau;
  const deltaPos = norm(a1 - a0);
  if (norm(am - a0) <= deltaPos) {
    return { large: deltaPos > Math.PI ? 1 : 0, sweep: 1 };
  }
  const deltaNeg = norm(a0 - a1);
  return { large: deltaNeg > Math.PI ? 1 : 0, sweep: 0 };
};

/** central angle of the arc from p0 through pm to p1 around center, in degrees */
const centralAngleDegrees = (
  center: [number, number],
  p0: [number, number],
  pm: [number, number],
  p1: [number, number],
): number => {
  const vec = (p: [number, number]): [number, number] => [p[0] - center[0], p[1] - center[1]];
  const angleBetween = (a: [number, number], b: [number, number]): number => {
    const cross = Math.abs(a[0] * b[1] - a[1] * b[0]);
    const dot = a[0] * b[0] + a[1] * b[1];
    return Math.atan2(cross, dot);
  };
  const a = vec(p0);
  const m = vec(pm);
  const b = vec(p1);
  return ((angleBetween(a, m) + angleBetween(m, b)) * 180) / Math.PI;
};

/** exact circular arc through three exact rational points */
function exactArcThrough(a: Vec, b: Vec, c: Vec): CircleArc | null {
  const circle = circumcircleExact(a, b, c);
  if (!circle) return null;
  const center = pair(circle.center);
  const p0 = pair(a);
  const pm = pair(b);
  const p1 = pair(c);
  const flags = arcFlags(center, p0, pm, p1);
  const radius = Math.sqrt(num(circle.radiusSquared));
  return {
    start: p0,
    end: p1,
    center,
    radius,
    ...flags,
    exact: { start: a, end: c, center: circle.center, radiusSquared: circle.radiusSquared },
  };
}

const cubicPointExact = (branch: RationalBranch, t: Qa): Vec => {
  const lerp = (p: Vec, qv: Vec, s: Qa): Vec => vadd(vscale(qsub(q(1n), s), p), vscale(s, qv));
  const p0: Vec = { x: branch.p0.x, y: branch.p0.z };
  const p1: Vec = { x: branch.c1.x, y: branch.c1.z };
  const p2: Vec = { x: branch.c2.x, y: branch.c2.z };
  const p3: Vec = { x: branch.p3.x, y: branch.p3.z };
  const a = lerp(p0, p1, t);
  const b = lerp(p1, p2, t);
  const c = lerp(p2, p3, t);
  const d = lerp(a, b, t);
  const e = lerp(b, c, t);
  return lerp(d, e, t);
};

/** build the exact-rational circular-arc vine weave */
export function buildArcVine(curve: VarietyCurve, options: ArcWeaveOptions = {}): ArcVine {
  const opt = { ...DEFAULT_ARC_WEAVE, ...options };
  const N = Math.max(4, Math.floor(opt.arcs));
  const minAngle = opt.minAngleDegrees;
  const maxAngle = Math.max(minAngle, opt.maxAngleDegrees);
  const width = curve.profile.params.width;
  const widthNum = num(width);
  const main: CircleArc[] = [];
  const angles: number[] = [];
  let deviation = 0;

  for (let j = 0; j < N; j++) {
    const u0 = rat(j, N);
    const u1 = rat(j + 1, N);
    const um = rat(2 * j + 1, 2 * N);
    const p0 = profileVec(curve, u0);
    const p1 = profileVec(curve, u1);
    const mid = profileVec(curve, um);
    const slope = profileSlopeExact(curve.profile, um);
    const normal: Vec = { x: qneg(slope), y: width };
    const chord = Math.hypot(num(qsub(p1.x, p0.x)), num(qsub(p1.y, p0.y)));
    const normLen = Math.hypot(widthNum, num(slope));
    // deterministic rational phase schedule: variable target angles above the minimum
    const phase = ((j * 7) % 12) / 12;
    const targetAngle = minAngle + (maxAngle - minAngle) * phase;
    const sagitta = (chord / 2) * Math.tan((targetAngle * Math.PI) / 180 / 4);
    const side = j % 2 === 0 ? 1 : -1;
    let factor = q(BigInt(Math.round(((side * sagitta) / normLen) * 1e6)), 1000000n);
    let arc: CircleArc | null = null;
    let measured = 0;
    let bowed = mid;
    for (let attempt = 0; attempt < 6; attempt++) {
      bowed = vadd(mid, vscale(factor, normal));
      const candidate = exactArcThrough(p0, bowed, p1);
      if (!candidate) break;
      const candidateAngle = centralAngleDegrees(
        candidate.center,
        candidate.start,
        pair(bowed),
        candidate.end,
      );
      arc = candidate;
      measured = candidateAngle;
      if (candidateAngle >= minAngle) break;
      factor = qmul(factor, rat(6, 5));
    }
    if (!arc) continue;
    main.push(arc);
    angles.push(measured);
    const bow = Math.hypot(num(qsub(bowed.x, mid.x)), num(qsub(bowed.y, mid.y)));
    if (bow > deviation) deviation = bow;
  }

  const branchArcs = Math.max(1, Math.floor(opt.branchArcs));
  const branches: CircleArc[][] = [];
  for (const branch of curve.branches) {
    const chain: CircleArc[] = [];
    for (let j = 0; j < branchArcs; j++) {
      const t0 = rat(j, branchArcs);
      const t1 = rat(j + 1, branchArcs);
      const tm = rat(2 * j + 1, 2 * branchArcs);
      const a = cubicPointExact(branch, t0);
      const m = cubicPointExact(branch, tm);
      const b = cubicPointExact(branch, t1);
      const arc = exactArcThrough(a, m, b);
      if (arc) chain.push(arc);
    }
    branches.push(chain);
  }

  const branchArcCount = branches.reduce((sum, chain) => sum + chain.length, 0);
  const arcCount = main.length + branchArcCount;
  return {
    main,
    branches,
    angles,
    minAngle: angles.length ? Math.min(...angles) : 0,
    maxAngle: angles.length ? Math.max(...angles) : 0,
    deviation,
    deviationPercent: (deviation / curve.fitted.scale) * 100,
    arcCount,
    branchArcCount,
  };
}

export function arcVineReadout(arcs: ArcVine): string {
  return (
    `${arcs.main.length} main circle arcs weaving the guide (angles ${arcs.minAngle.toFixed(0)}–${arcs.maxAngle.toFixed(0)}°, min default 30°) · ` +
    `${arcs.branchArcCount} branch arcs · max bow ${arcs.deviationPercent.toFixed(2)}% of diagonal`
  );
}
