/**
 * app/src/lib/variety-curves.ts — exact four-phase rational elevation profile
 * and its cubic Bézier drawing, with monoline rational branches.
 *
 * The profile z(u) is exact rational in u: four C1 rational cubic Bézier
 * segments (initial rise, rounded crest, catastrophe fall, recovery), with
 * exact rational endpoint positions and slopes. The 2D drawing `(W·u, z(u))`
 * is fitted by polynomial cubic Bézier chains within a stated relative
 * tolerance (default 1.5% of the curve bounding-box diagonal); the fitted chain
 * is labelled approximate, the profile itself is exact.
 *
 * Branches are monoline polynomial cubic Béziers with exact rational control
 * points attached at rational stations on the exact profile; they use rational
 * Pythagorean directions. There are no leaves, berries, flowers or spirals.
 */

import { ONE, ZERO, q, qadd, qsub, qmul, qdiv, qneg, rat, num, qLabel, type Qa } from "./exact-rational.ts";
import { fitInterval, spanError, type Point, type Span } from "./bezier.ts";

export interface VarietyCurveParams {
  width: Qa;
  u1: Qa;
  u2: Qa;
  u3: Qa;
  z0: Qa;
  /* the crest reference height H: rise ends here, crest starts and ends here */
  peak: Qa;
  trough: Qa;
  final: Qa;
  riseSlope: Qa;
  crestWeight: Qa;
  fallSlope: Qa;
  recoverySlope: Qa;
}

export type PhaseId = "rise" | "crest" | "fall" | "recovery";

export interface RationalSegment {
  id: PhaseId;
  ua: Qa;
  ub: Qa;
  za: Qa;
  zb: Qa;
  /** exact dz/du at ua and ub */
  ma: Qa;
  mb: Qa;
  w1: Qa;
  w2: Qa;
  /** interior control heights c1, c2 */
  c1: Qa;
  c2: Qa;
}

export interface VarietyProfile {
  params: VarietyCurveParams;
  segments: RationalSegment[];
}

export interface BranchSpec {
  id: string;
  /** rational station along the profile, 0 < u < 1 */
  u: Qa;
  /** exact rational unit direction (Pythagorean) the branch leaves with */
  dir: [Qa, Qa];
  length: Qa;
  bend: Qa;
  turn: 1 | -1;
}

export interface RationalBranch {
  id: string;
  u: Qa;
  p0: { x: Qa; z: Qa };
  c1: { x: Qa; z: Qa };
  c2: { x: Qa; z: Qa };
  p3: { x: Qa; z: Qa };
}

export interface FittedCurve {
  spans: Span[];
  /** largest measured distance from a fitted cubic to the exact profile */
  errorMax: number;
  /** bounding-box diagonal of the exact profile, the relative-error unit */
  scale: number;
  /** measured error as a percentage of the diagonal */
  errorPercent: number;
  /** the profile is the exact rational source; this chain is approximate */
  label: string;
}

export interface VarietyCurve {
  profile: VarietyProfile;
  fitted: FittedCurve;
  branches: RationalBranch[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export const DEFAULT_VARIETY_PARAMS: VarietyCurveParams = {
  width: rat(600),
  u1: rat(1, 8),
  u2: rat(5, 8),
  u3: rat(7, 8),
  z0: rat(50),
  peak: rat(320),
  trough: rat(70),
  final: rat(130),
  riseSlope: rat(1200),
  crestWeight: rat(8),
  fallSlope: rat(-1200),
  recoverySlope: rat(400),
};

// Slopes are dz/du in model-height units per unit u (u spans 0..1 over 600 units
// of width), so the presets sit near the natural rise/fall/recovery slopes and
// each choice visibly changes the profile.
export const VARIETY_RISE_SLOPES: Qa[] = [rat(600), rat(900), rat(1200), rat(1500)];
export const VARIETY_CREST_WEIGHTS: Qa[] = [rat(1, 2), rat(1), rat(4), rat(8)];
export const VARIETY_FALL_SLOPES: Qa[] = [rat(-400), rat(-800), rat(-1200), rat(-1600)];
export const VARIETY_RECOVERY_SLOPES: Qa[] = [rat(200), rat(400), rat(600), rat(800)];

export const VARIETY_BRANCHES: BranchSpec[] = [
  {
    id: "rise-left",
    u: rat(1, 10),
    dir: [rat(-4, 5), rat(3, 5)],
    length: rat(72),
    bend: rat(16),
    turn: 1,
  },
  {
    id: "crest-left",
    u: rat(3, 10),
    dir: [rat(3, 5), rat(4, 5)],
    length: rat(84),
    bend: rat(15),
    turn: 1,
  },
  {
    id: "crest-right",
    u: rat(1, 2),
    dir: [rat(-3, 5), rat(4, 5)],
    length: rat(92),
    bend: rat(16),
    turn: 1,
  },
  {
    id: "fall-right",
    u: rat(5, 8),
    dir: [rat(4, 5), rat(3, 5)],
    length: rat(68),
    bend: rat(13),
    turn: 1,
  },
  {
    id: "recovery-right",
    u: rat(9, 10),
    dir: [rat(3, 5), rat(-4, 5)],
    length: rat(60),
    bend: rat(12),
    turn: 1,
  },
];

const three = q(3n);

function makeSegment(
  id: PhaseId,
  ua: Qa,
  ub: Qa,
  za: Qa,
  zb: Qa,
  ma: Qa,
  mb: Qa,
  w1: Qa,
  w2: Qa,
): RationalSegment {
  const du = qsub(ub, ua);
  const c1 = qadd(za, qdiv(qmul(ma, du), qmul(three, w1)));
  const c2 = qsub(zb, qdiv(qmul(mb, du), qmul(three, w2)));
  return { id, ua, ub, za, zb, ma, mb, w1, w2, c1, c2 };
}

/** build the four exact rational cubic segments */
export function buildVarietyProfile(params: VarietyCurveParams = DEFAULT_VARIETY_PARAMS): VarietyProfile {
  const { u1, u2, u3, z0, peak, trough, final, riseSlope, crestWeight, fallSlope, recoverySlope } = params;
  if (!(u1.n > 0n && qsub(u1, ZERO).n !== 0n)) throw new Error("u1 must be > 0");
  if (qsub(u2, u1).n <= 0n) throw new Error("need 0 < u1 < u2 < u3 < 1");
  if (qsub(u3, u2).n <= 0n || qsub(ONE, u3).n <= 0n) throw new Error("need 0 < u1 < u2 < u3 < 1");
  if (crestWeight.n <= 0n) throw new Error("crestWeight must be > 0");
  if (riseSlope.n <= 0n) throw new Error("riseSlope must be > 0");
  if (fallSlope.n >= 0n) throw new Error("fallSlope must be < 0");
  if (recoverySlope.n <= 0n) throw new Error("recoverySlope must be > 0");
  const one = ONE;
  const segments: RationalSegment[] = [
    // initial rise (doorway left side): steep start, easing flat into the plateau
    makeSegment("rise", ZERO, u1, z0, peak, riseSlope, ZERO, one, one),
    // rounded crest / plateau: flat start, then the selected lip curvature into m_fall
    makeSegment("crest", u1, u2, peak, peak, ZERO, fallSlope, crestWeight, crestWeight),
    // catastrophe fall (doorway right side): steep drop, easing flat at the bottom
    makeSegment("fall", u2, u3, peak, trough, fallSlope, ZERO, one, one),
    // recovery: flat trough then a gentle rise to the final height, ending with m_rec
    makeSegment("recovery", u3, one, trough, final, ZERO, recoverySlope, one, one),
  ];
  return { params, segments };
}

const qCmp = (a: Qa, b: Qa): number => {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left < right ? -1 : left > right ? 1 : 0;
};

const segmentFor = (profile: VarietyProfile, u: Qa): RationalSegment => {
  for (const seg of profile.segments) {
    if (qCmp(u, seg.ua) >= 0 && qCmp(u, seg.ub) <= 0) return seg;
  }
  return profile.segments[profile.segments.length - 1];
};

/** exact rational profile point (x, z); x = width · u */
export function profilePointExact(profile: VarietyProfile, u: Qa): { x: Qa; z: Qa } {
  const seg = segmentFor(profile, u);
  const du = qsub(seg.ub, seg.ua);
  const s = qdiv(qsub(u, seg.ua), du);
  const om = qsub(ONE, s);
  const s2 = qmul(s, s);
  const s3 = qmul(s2, s);
  const om2 = qmul(om, om);
  const om3 = qmul(om2, om);
  const b0 = om3;
  const b1 = qmul(three, qmul(s, om2));
  const b2 = qmul(three, qmul(s2, om));
  const b3 = s3;
  const denom = qadd(qadd(b0, qmul(seg.w1, b1)), qadd(qmul(seg.w2, b2), b3));
  const numer = qadd(
    qadd(qmul(seg.za, b0), qmul(seg.w1, qmul(seg.c1, b1))),
    qadd(qmul(seg.w2, qmul(seg.c2, b2)), qmul(seg.zb, b3)),
  );
  return {
    x: qmul(profile.params.width, u),
    z: qdiv(numer, denom),
  };
}

/** exact rational dz/du at a rational u */
export function profileSlopeExact(profile: VarietyProfile, u: Qa): Qa {
  const seg = segmentFor(profile, u);
  const du = qsub(seg.ub, seg.ua);
  const s = qdiv(qsub(u, seg.ua), du);
  const om = qsub(ONE, s);
  const s2 = qmul(s, s);
  const om2 = qmul(om, om);
  const b0 = qmul(om2, om);
  const b1 = qmul(three, qmul(s, om2));
  const b2 = qmul(three, qmul(s2, om));
  const b3 = qmul(s2, s);
  const db0 = qneg(qmul(three, om2));
  const db1 = qmul(three, qmul(om, qsub(ONE, qmul(three, s))));
  const db2 = qmul(three, qmul(s, qsub(qmul(q(2n), ONE), qmul(three, s))));
  const db3 = qmul(three, s2);
  const denom = qadd(qadd(b0, qmul(seg.w1, b1)), qadd(qmul(seg.w2, b2), b3));
  const numer = qadd(
    qadd(qmul(seg.za, b0), qmul(seg.w1, qmul(seg.c1, b1))),
    qadd(qmul(seg.w2, qmul(seg.c2, b2)), qmul(seg.zb, b3)),
  );
  const dDenom = qadd(qadd(db0, qmul(seg.w1, db1)), qadd(qmul(seg.w2, db2), db3));
  const dNumer = qadd(
    qadd(qmul(seg.za, db0), qmul(seg.w1, qmul(seg.c1, db1))),
    qadd(qmul(seg.w2, qmul(seg.c2, db2)), qmul(seg.zb, db3)),
  );
  const dzds = qdiv(qsub(qmul(dNumer, denom), qmul(numer, dDenom)), qmul(denom, denom));
  return qdiv(dzds, du);
}

/** doubles of the exact rational coefficients for fast fitting only */
const segmentNumbers = (seg: RationalSegment) => ({
  ua: num(seg.ua),
  ub: num(seg.ub),
  za: num(seg.za),
  zb: num(seg.zb),
  c1: num(seg.c1),
  c2: num(seg.c2),
  w1: num(seg.w1),
  w2: num(seg.w2),
});

const doubleZ = (n: ReturnType<typeof segmentNumbers>, u: number): { z: number; dzdu: number } => {
  const du = n.ub - n.ua;
  const s = (u - n.ua) / du;
  const om = 1 - s;
  const s2 = s * s;
  const om2 = om * om;
  const b0 = om2 * om;
  const b1 = 3 * s * om2;
  const b2 = 3 * s2 * om;
  const b3 = s2 * s;
  const denom = b0 + n.w1 * b1 + n.w2 * b2 + b3;
  const numer = n.za * b0 + n.w1 * n.c1 * b1 + n.w2 * n.c2 * b2 + n.zb * b3;
  const db0 = -3 * om2;
  const db1 = 3 * om * (1 - 3 * s);
  const db2 = 3 * s * (2 - 3 * s);
  const db3 = 3 * s2;
  const dDenom = db0 + n.w1 * db1 + n.w2 * db2 + db3;
  const dNumer = n.za * db0 + n.w1 * n.c1 * db1 + n.w2 * n.c2 * db2 + n.zb * db3;
  const dzds = (dNumer * denom - numer * dDenom) / (denom * denom);
  return { z: numer / denom, dzdu: dzds / du };
};

const numberFor = (profile: VarietyProfile, segIndex: number) => {
  const n = segmentNumbers(profile.segments[segIndex]);
  return {
    n,
    z: (u: number) => doubleZ(n, u).z,
    dz: (u: number) => doubleZ(n, u).dzdu,
  };
};

const pointNumberFor = (profile: VarietyProfile, segIndex: number) => {
  const evaluator = numberFor(profile, segIndex);
  const width = num(profile.params.width);
  return (u: number): Point => [width * u, evaluator.z(u)];
};

const slopeNumberFor = (profile: VarietyProfile, segIndex: number) => {
  const evaluator = numberFor(profile, segIndex);
  const width = num(profile.params.width);
  return (u: number): number => Math.atan2(evaluator.dz(u), width);
};

/** measure the main profile bounding box on a dense rational grid */
function profileBounds(profile: VarietyProfile): { minX: number; maxX: number; minZ: number; maxZ: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i <= 200; i++) {
    const pt = profilePointExact(profile, rat(i, 200));
    const x = num(pt.x);
    const z = num(pt.z);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minZ, maxZ };
}

/** build a monoline rational cubic branch from a rational station and direction */
function buildBranch(profile: VarietyProfile, spec: BranchSpec): RationalBranch {
  const p0 = profilePointExact(profile, spec.u);
  const [dx, dy] = spec.dir;
  const norm = qadd(qmul(dx, dx), qmul(dy, dy));
  if (norm.d !== 1n || norm.n !== 1n)
    throw new Error(`branch ${spec.id} direction must be a rational unit vector`);
  const [nx, ny] = [qneg(dy), dx];
  const L = spec.length;
  const B = qmul(spec.bend, rat(spec.turn));
  const l3 = qdiv(L, three);
  const l23 = qmul(L, q(2n, 3n));
  const bx = qmul(nx, B);
  const by = qmul(ny, B);
  const c1 = {
    x: qadd(qadd(p0.x, qmul(dx, l3)), bx),
    z: qadd(qadd(p0.z, qmul(dy, l3)), by),
  };
  const c2 = {
    x: qadd(qadd(p0.x, qmul(dx, l23)), qmul(bx, rat(1, 2))),
    z: qadd(qadd(p0.z, qmul(dy, l23)), qmul(by, rat(1, 2))),
  };
  const p3 = {
    x: qadd(qadd(p0.x, qmul(dx, L)), qmul(bx, rat(1, 2))),
    z: qadd(qadd(p0.z, qmul(dy, L)), qmul(by, rat(1, 2))),
  };
  return { id: spec.id, u: spec.u, p0, c1, c2, p3 };
}

/** fit the exact profile to polynomial cubic Bézier spans at `tolPercent`% of diagonal */
export function buildVarietyCurve(
  params: VarietyCurveParams = DEFAULT_VARIETY_PARAMS,
  options: { tolPercent?: number } = {},
): VarietyCurve {
  const profile = buildVarietyProfile(params);
  const bounds = profileBounds(profile);
  const diagonal = Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ);
  const tolPercent = options.tolPercent ?? 1.5;
  const tol = (tolPercent / 100) * diagonal;
  const spans: Span[] = [];
  let errorMax = 0;
  profile.segments.forEach((seg, index) => {
    const point = pointNumberFor(profile, index);
    const tangent = slopeNumberFor(profile, index);
    const fittedSpans = fitInterval(num(seg.ua), num(seg.ub), point, tangent, tol, 64, 2);
    spans.push(...fittedSpans);
    for (const span of fittedSpans) {
      errorMax = Math.max(errorMax, spanError(span, point, 25));
    }
  });
  const fitted: FittedCurve = {
    spans,
    errorMax,
    scale: diagonal,
    errorPercent: (errorMax / diagonal) * 100,
    label: "sampled cubic Bézier fit of the exact rational profile",
  };
  const branches = VARIETY_BRANCHES.map((spec) => buildBranch(profile, spec));
  let minX = bounds.minX;
  let maxX = bounds.maxX;
  let minZ = bounds.minZ;
  let maxZ = bounds.maxZ;
  for (const branch of branches) {
    for (const pt of [branch.p0, branch.c1, branch.c2, branch.p3]) {
      minX = Math.min(minX, num(pt.x));
      maxX = Math.max(maxX, num(pt.x));
      minZ = Math.min(minZ, num(pt.z));
      maxZ = Math.max(maxZ, num(pt.z));
    }
  }
  return { profile, fitted, branches, bounds: { minX, maxX, minZ, maxZ } };
}

/** a compact readout for the desk */
export function varietyReadout(curve: VarietyCurve): string {
  const p = curve.profile.params;
  return (
    `rise ${qLabel(p.riseSlope)} · crest weight ${qLabel(p.crestWeight)} · ` +
    `fall ${qLabel(p.fallSlope)} · recovery ${qLabel(p.recoverySlope)} · ` +
    `${curve.fitted.spans.length} cubic spans · max fit error ${curve.fitted.errorPercent.toFixed(2)}% ` +
    `of the ${curve.fitted.scale.toFixed(0)}-unit diagonal (fitted approximation) · ` +
    `${curve.branches.length} monoline branches`
  );
}
