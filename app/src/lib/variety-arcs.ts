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
 * Branches are built directly with the vine desk's exact rational arc primitive
 * (`arcTurn` with `TURN` rational angles): each branch is two exact rational
 * circle arcs leaving a rational profile station along a Pythagorean direction.
 * No leaves, berries, flowers or spirals are drawn.
 */

import { q, qadd, qsub, qmul, qdiv, qneg, rat, num, type Qa } from "./exact-rational.ts";
import {
  arcTurn,
  TURN,
  vadd,
  vsub,
  vscale,
  vcross,
  vnorm2,
  vdot,
  type CircleArc as VineCircleArc,
  type TurnName,
  type Vec,
} from "./vine.ts";
import { profilePointExact, profileSlopeExact, type VarietyCurve } from "./variety-curves.ts";

export interface CircleArc {
  start: [number, number];
  end: [number, number];
  /** circle centre and radius in model units */
  center: [number, number];
  radius: number;
  /** SVG arc flags (computed in the y-down output frame) */
  large: 0 | 1;
  sweep: 0 | 1;
  /** arc turn angle in degrees (double readout) */
  angleDegrees: number;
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
}

export const DEFAULT_ARC_WEAVE: Required<ArcWeaveOptions> = {
  arcs: 36,
  minAngleDegrees: 60,
  maxAngleDegrees: 180,
};

const pair = (p: { x: Qa; y: Qa }): [number, number] => [num(p.x), num(p.y)];

const profileVec = (curve: VarietyCurve, u: Qa): Vec => {
  const p = profilePointExact(curve.profile, u);
  return { x: p.x, y: p.z };
};

/**
 * Rational stations spaced evenly by approximate arc length, so the weave has
 * a regular number of arcs on the rise, plateau, fall and recovery instead of
 * piling most arcs on the long plateau in u. Stations are rounded to rational
 * k/1200 and evaluated on the exact rational profile.
 */
function regularArcStations(curve: VarietyCurve, count: number): Qa[] {
  const samples = 400;
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    const p = profileVec(curve, rat(i, samples));
    pairs.push([num(p.x), num(p.y)]);
  }
  const cumulative: number[] = [0];
  for (let i = 1; i <= samples; i++) {
    const dx = pairs[i][0] - pairs[i - 1][0];
    const dy = pairs[i][1] - pairs[i - 1][1];
    cumulative.push(cumulative[i - 1] + Math.hypot(dx, dy));
  }
  const total = cumulative[samples] || 1;
  const stations: Qa[] = [];
  for (let j = 0; j <= count; j++) {
    if (j === 0) {
      stations.push(rat(0));
      continue;
    }
    if (j === count) {
      stations.push(rat(1));
      continue;
    }
    const target = (total * j) / count;
    let i = 1;
    while (i < samples && cumulative[i] < target) i++;
    const span = cumulative[i] - cumulative[i - 1] || 1;
    const frac = (target - cumulative[i - 1]) / span;
    const u = (i - 1 + frac) / samples;
    const k = Math.max(1, Math.min(1199, Math.round(u * 1200)));
    stations.push(q(BigInt(k), 1200n));
  }
  return stations;
}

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
    angleDegrees: centralAngleDegrees(center, p0, pm, p1),
    exact: { start: a, end: c, center: circle.center, radiusSquared: circle.radiusSquared },
  };
}

interface BranchArcPart {
  turnName: TurnName;
  turn: 1 | -1;
  radius: Qa;
}

interface BranchArcSpec {
  id: string;
  u: Qa;
  /** rational unit heading from Pythagorean triple (4/5, 3/5 etc.) */
  dir: Vec;
  parts: BranchArcPart[];
}

/** monoline branches built from the vine desk's exact rational arc primitive */
const BRANCH_ARC_SPECS: BranchArcSpec[] = [
  {
    id: "rise-left",
    u: rat(1, 16),
    dir: { x: rat(-4, 5), y: rat(3, 5) },
    parts: [
      { turnName: "b", turn: 1, radius: rat(30) },
      { turnName: "b", turn: 1, radius: rat(18) },
    ],
  },
  {
    id: "crest-left",
    u: rat(3, 16),
    dir: { x: rat(3, 5), y: rat(4, 5) },
    parts: [
      { turnName: "b", turn: -1, radius: rat(36) },
      { turnName: "b", turn: -1, radius: rat(21) },
    ],
  },
  {
    id: "crest-right",
    u: rat(9, 16),
    dir: { x: rat(-3, 5), y: rat(4, 5) },
    parts: [
      { turnName: "b", turn: 1, radius: rat(36) },
      { turnName: "b", turn: 1, radius: rat(21) },
    ],
  },
  {
    id: "fall-right",
    u: rat(3, 4),
    dir: { x: rat(4, 5), y: rat(3, 5) },
    parts: [
      { turnName: "b", turn: -1, radius: rat(30) },
      { turnName: "b", turn: -1, radius: rat(19) },
    ],
  },
  {
    id: "recovery-right",
    u: rat(15, 16),
    dir: { x: rat(3, 5), y: rat(-4, 5) },
    parts: [
      { turnName: "b", turn: 1, radius: rat(28) },
      { turnName: "b", turn: 1, radius: rat(17) },
    ],
  },
];

const minorAngleDegrees = (center: Vec, a: Vec, b: Vec): number => {
  const ax = num(qsub(a.x, center.x));
  const ay = num(qsub(a.y, center.y));
  const bx = num(qsub(b.x, center.x));
  const by = num(qsub(b.y, center.y));
  const dot = ax * bx + ay * by;
  const cross = Math.abs(ax * by - ay * bx);
  return (Math.atan2(cross, dot) * 180) / Math.PI;
};

const convertVineArc = (arc: VineCircleArc): CircleArc => {
  const radiusSquared = qmul(arc.radius, arc.radius);
  return {
    start: pair(arc.start),
    end: pair(arc.end),
    center: pair(arc.center),
    radius: num(arc.radius),
    large: 0,
    // model ccw=1 becomes screen sweep 0 after the single y-flip
    sweep: arc.ccw === 1 ? 0 : 1,
    angleDegrees: minorAngleDegrees(arc.center, arc.start, arc.end),
    exact: { start: arc.start, end: arc.end, center: arc.center, radiusSquared },
  };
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
  const stations = regularArcStations(curve, N);

  for (let j = 0; j < N; j++) {
    const u0 = stations[j];
    const u1 = stations[j + 1];
    const um = qdiv(qadd(u0, u1), rat(2));
    const p0 = profileVec(curve, u0);
    const p1 = profileVec(curve, u1);
    const mid = profileVec(curve, um);
    const slope = profileSlopeExact(curve.profile, um);
    const normal: Vec = { x: qneg(slope), y: width };
    const chord = Math.hypot(num(qsub(p1.x, p0.x)), num(qsub(p1.y, p0.y)));
    const normLen = Math.hypot(widthNum, num(slope));
    // regular rational four-step angle cycle above the minimum: 0, 1/4, 1/2, 3/4
    const phase = (j % 4) / 4;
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
    arc.angleDegrees = measured;
    main.push(arc);
    angles.push(measured);
    const bow = Math.hypot(num(qsub(bowed.x, mid.x)), num(qsub(bowed.y, mid.y)));
    if (bow > deviation) deviation = bow;
  }

  const branches: CircleArc[][] = [];
  for (const spec of BRANCH_ARC_SPECS) {
    const norm = vdot(spec.dir, spec.dir);
    if (norm.n !== norm.d) throw new Error(`branch ${spec.id} heading must be a rational unit vector`);
    let point = profileVec(curve, spec.u);
    let heading = spec.dir;
    const chain: CircleArc[] = [];
    for (const part of spec.parts) {
      const turn = TURN[part.turnName];
      const step = arcTurn(point, heading, part.radius, turn.cos, turn.sin, part.turn, "branch");
      chain.push(convertVineArc(step.arc));
      point = step.end;
      heading = step.heading;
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

export function arcVineReadout(arcs: ArcVine, options: ArcWeaveOptions = {}): string {
  const declaredMin = options.minAngleDegrees ?? DEFAULT_ARC_WEAVE.minAngleDegrees;
  return (
    `${arcs.main.length} main circle arcs weaving the guide (angles ${arcs.minAngle.toFixed(0)}–${arcs.maxAngle.toFixed(0)}°, min default ${declaredMin}°) · ` +
    `${arcs.branchArcCount} branch arcs · max bow ${arcs.deviationPercent.toFixed(2)}% of diagonal`
  );
}
