/**
 * app/src/lib/vine.ts — the circle vine: harmony and variety from exact rational circle points.
 *
 * Every piece is a circular arc or a filled circle. No ellipse, no conic section,
 * no polynomial curve enters the construction. Points are carried in exact
 * fractions (`Qa`) from the canonical circle parametrisation
 *
 *     x(t) = (1 - t^2)/(1 + t^2),   y(t) = 2t/(1 + t^2),   t = p/q rational
 *
 * evaluated once on the canonical octant and spread by the exact symmetry moves:
 * swap x and y (the 45-degree axis) and flip signs (the axes). A circular arc is
 * then drawn between two exact stations with an exact rational centre and radius.
 *
 * Model: +y is up, origin at the foot of the stem. The SVG writer flips +y once,
 * at output, and prints screen points in points so a 2 pt stroke is 2 pt.
 */

import { q, qadd, qsub, qmul, qdiv, qneg, rat, ZERO, ONE, type Qa } from "./exact-rational.ts";
import { invertArc, invertPoint, isWarpId, poleVec, presetScale, warpPreset } from "./vine-warp.ts";
import { normalizeVariant, variantFor, type VineVariant } from "./vine-variety.ts";

export interface Vec {
  x: Qa;
  y: Qa;
}

export const qsign = (a: Qa): number => (a.n > 0n ? 1 : a.n < 0n ? -1 : 0);
export const vadd = (a: Vec, b: Vec): Vec => ({ x: qadd(a.x, b.x), y: qadd(a.y, b.y) });
export const vsub = (a: Vec, b: Vec): Vec => ({ x: qsub(a.x, b.x), y: qsub(a.y, b.y) });
export const vneg = (a: Vec): Vec => ({ x: qneg(a.x), y: qneg(a.y) });
export const vscale = (k: Qa, a: Vec): Vec => ({ x: qmul(k, a.x), y: qmul(k, a.y) });
export const vequal = (a: Vec, b: Vec): boolean =>
  a.x.n === b.x.n && a.x.d === b.x.d && a.y.n === b.y.n && a.y.d === b.y.d;
export const vdot = (a: Vec, b: Vec): Qa => qadd(qmul(a.x, b.x), qmul(a.y, b.y));
export const vcross = (a: Vec, b: Vec): Qa => qsub(qmul(a.x, b.y), qmul(a.y, b.x));
export const vnorm2 = (a: Vec): Qa => vdot(a, a);
export const vnum = (a: Vec): [number, number] => [
  Number(a.x.n) / Number(a.x.d),
  Number(a.y.n) / Number(a.y.d),
];

/** the left (counterclockwise) normal of a direction */
export const leftNormal = (d: Vec): Vec => ({ x: qneg(d.y), y: d.x });

/** a rational rotation of a direction by (cos, sin), sin signed */
export const rotate = (p: Vec, cos: Qa, sin: Qa): Vec => ({
  x: qsub(qmul(cos, p.x), qmul(sin, p.y)),
  y: qadd(qmul(sin, p.x), qmul(cos, p.y)),
});

/* ------------------------------------------------------------------ */
/* The algebraic symmetry generator: one canonical evaluation, then   */
/* exact swaps and sign flips.                                         */
/* ------------------------------------------------------------------ */

/**
 * The canonical first-quadrant rational point on the unit circle for a rational
 * parameter p/q (p, q whole numbers): x = (q^2 - p^2)/(q^2 + p^2),
 * y = 2pq/(q^2 + p^2). With 0 <= p <= q this is the first quadrant; the first
 * octant is 0 <= p/q <= sqrt(2) - 1 (a rational seed strictly below that is in
 * the octant; the value sqrt(2) - 1 itself is irrational and is never a seed).
 */
export function circlePoint(p: bigint, qq: bigint): Vec {
  const p2 = p * p;
  const q2 = qq * qq;
  return { x: q(q2 - p2, q2 + p2), y: q(2n * p * qq, q2 + p2) };
}

const pointKey = (p: Vec): string => `${p.x.n}/${p.x.d},${p.y.n}/${p.y.d}`;

/** the eight exact reflections of a circle point: swaps and sign flips */
export function reflect8(p: Vec): Vec[] {
  const out: Vec[] = [];
  const seen = new Set<string>();
  for (const xs of [p.x, qneg(p.x)]) {
    for (const ys of [p.y, qneg(p.y)]) {
      for (const point of [
        { x: xs, y: ys },
        { x: ys, y: xs },
      ]) {
        const key = pointKey(point);
        if (!seen.has(key)) {
          seen.add(key);
          out.push(point);
        }
      }
    }
  }
  return out;
}

/**
 * The twelve rational unit directions with denominator 5: the four axis
 * directions, and the eight reflections of the 3-4-5 seed (4/5, 3/5). The seed
 * is evaluated once; every other direction is a swap or a sign flip.
 */
export function rationalDirections(): Vec[] {
  const seed = circlePoint(1n, 3n); // (4/5, 3/5), first octant
  const eight = reflect8(seed);
  const axes: Vec[] = [
    { x: ONE, y: ZERO },
    { x: ZERO, y: ONE },
    { x: qneg(ONE), y: ZERO },
    { x: ZERO, y: qneg(ONE) },
  ];
  return [...axes, ...eight];
}

export interface RationalTurn {
  cos: Qa;
  sin: Qa;
}

/** the exact rational turns used by the vine */
export const TURN = {
  /** the identity: no turn at all */
  id: { cos: ONE, sin: ZERO },
  /** 90 degrees */
  quarter: { cos: ZERO, sin: ONE },
  /** 36.87 degrees, the 3-4-5 turn: cos 4/5, sin 3/5 */
  a: { cos: rat(4, 5), sin: rat(3, 5) },
  /** 73.74 degrees, the 7-24-25 turn: cos 7/25, sin 24/25 */
  b: { cos: rat(7, 25), sin: rat(24, 25) },
  /** 53.13 degrees, the 4-3-5 turn: cos 3/5, sin 4/5 */
  c: { cos: rat(3, 5), sin: rat(4, 5) },
  /** 106.26 degrees = 180 - 73.74: cos -7/25, sin 24/25 */
  b2: { cos: rat(-7, 25), sin: rat(24, 25) },
  /** 16.26 degrees, the complement of 73.74: cos 24/25, sin 7/25 */
  k: { cos: rat(24, 25), sin: rat(7, 25) },
} as const;

export type TurnName = keyof typeof TURN;

/** rotate a rational unit direction by one of the named rational turns */
export function turnDir(d: Vec, name: TurnName, turn: 1 | -1): Vec {
  const t = TURN[name];
  return rotate(d, t.cos, turn === 1 ? t.sin : qneg(t.sin));
}

/* ------------------------------------------------------------------ */
/* Circular arcs and circles                                           */
/* ------------------------------------------------------------------ */

export type Layer = "stem" | "branch" | "curl" | "leaf";

export interface CircleArc {
  layer: Layer;
  start: Vec;
  end: Vec;
  center: Vec;
  radius: Qa;
  /** in the +y-up model: 1 = counterclockwise, 0 = clockwise */
  ccw: 0 | 1;
}

export interface ArcStep {
  arc: CircleArc;
  end: Vec;
  heading: Vec;
}

/**
 * One circular arc from `start` along the unit `heading`, of `radius`, turning
 * by the rational angle (cos, sin) with `turn` = +1 left (counterclockwise)
 * or -1 right (clockwise). The centre, end point and end heading are exact.
 */
export function arcTurn(
  start: Vec,
  heading: Vec,
  radius: Qa,
  cos: Qa,
  sin: Qa,
  turn: 1 | -1,
  layer: Layer,
): ArcStep {
  const n = vscale(q(BigInt(turn)), leftNormal(heading));
  const center = vadd(start, vscale(radius, n));
  const signedSin = turn === 1 ? sin : qneg(sin);
  const rotatedN = rotate(n, cos, signedSin);
  const end = vsub(center, vscale(radius, rotatedN));
  const nextHeading = rotate(heading, cos, signedSin);
  return {
    arc: { layer, start, end, center, radius, ccw: turn === 1 ? 1 : 0 },
    end,
    heading: nextHeading,
  };
}

/** an arc joining two stations around a known centre (used by leaves) */
export function arcBetween(start: Vec, end: Vec, center: Vec, radius: Qa, layer: Layer): CircleArc {
  const a = vsub(start, center);
  const b = vsub(end, center);
  const sign = qsign(vcross(a, b));
  return { layer, start, end, center, radius, ccw: sign > 0 ? 1 : 0 };
}

export interface Curl {
  arcs: CircleArc[];
  end: Vec;
  heading: Vec;
  finalRadius: Qa;
  stations: Vec[];
}

/**
 * A volute: consecutive quarter-turn circular arcs, each tangent to the last,
 * with the radius shrinking by the rational ratio after each quarter turn.
 * Every join is G1 exactly because the end heading of one arc is the start
 * heading of the next, and every station is rational.
 */
export function curl(
  start: Vec,
  heading: Vec,
  radius0: Qa,
  ratio: Qa,
  count: number,
  turn: 1 | -1,
  layer: Layer = "curl",
): Curl {
  const arcs: CircleArc[] = [];
  const stations: Vec[] = [];
  let point = start;
  let dir = heading;
  let radius = radius0;
  stations.push(point);
  for (let k = 0; k < count; k++) {
    const step = arcTurn(point, dir, radius, TURN.quarter.cos, TURN.quarter.sin, turn, layer);
    arcs.push(step.arc);
    point = step.end;
    dir = step.heading;
    radius = qmul(radius, ratio);
    stations.push(point);
  }
  return { arcs, end: point, heading: dir, finalRadius: radius, stations };
}

/* ------------------------------------------------------------------ */
/* Leaves: two mirrored circular arcs through a base and a tip         */
/* ------------------------------------------------------------------ */

export interface Leaf {
  base: Vec;
  tip: Vec;
  centerA: Vec;
  centerB: Vec;
  radius: Qa;
  arcs: [CircleArc, CircleArc];
  bulge: Qa;
  /** the leaf's own axis and half-size, kept so a warped leaf can be rebuilt at fixed size */
  axis: Vec;
  halfLength: Qa;
  halfWidth: Qa;
  /** which stroke (stem or branch id) the leaf is attached to */
  on: string;
}

/**
 * A pointed leaf bounded by two circular arcs, the second the exact mirror of
 * the first across the leaf's axis. `axis` is a rational unit direction, `a` is
 * the half length from the leaf's middle to base or tip, and `b` is the half
 * width (the bulge) at the middle. Both arcs have radius (a^2 + b^2)/(2b), and
 * both centres lie on the perpendicular through the middle. With Pythagorean
 * choices (a, b) = (36, 12) and (48, 18) the radius and centre offset are whole
 * numbers too: (a, |offset|, R) = (36, 48, 60) and (48, 55, 73).
 */
export function leaf(base: Vec, axis: Vec, a: Qa, b: Qa, on = "stem"): Leaf {
  const normal = leftNormal(axis);
  const mid = vadd(base, vscale(a, axis));
  const tip = vadd(mid, vscale(a, axis));
  const radius = qdiv(qadd(qmul(a, a), qmul(b, b)), qmul(q(2n), b));
  const offset = qdiv(qsub(qmul(b, b), qmul(a, a)), qmul(q(2n), b)); // signed along the left normal
  const centerA = vadd(mid, vscale(offset, normal));
  const centerB = vsub(mid, vscale(offset, normal));
  return {
    base,
    tip,
    centerA,
    centerB,
    radius,
    arcs: [arcBetween(base, tip, centerA, radius, "leaf"), arcBetween(base, tip, centerB, radius, "leaf")],
    bulge: b,
    axis,
    halfLength: a,
    halfWidth: b,
    on,
  };
}

/** all leaves share one size: half length 54, half width 18 (the 54-72-90 circle) */
export const LEAF_HALF_LENGTH = rat(54);
export const LEAF_HALF_WIDTH = rat(18);
/** all berries share one size: radius 8 model units */
export const BERRY_RADIUS = rat(8);

export interface Berry {
  center: Vec;
  radius: Qa;
  on: string;
}

/* ------------------------------------------------------------------ */
/* The vine recipe and its adjustable parameters                       */
/* ------------------------------------------------------------------ */

export interface Stroke {
  id: string;
  layer: Layer;
  arcs: CircleArc[];
  /** exact stations used for the construction dots and attachment points */
  stations: Vec[];
}

export interface VineDesign {
  strokes: Stroke[];
  leaves: Leaf[];
  berries: Berry[];
  /** junction stations: stem stations where a branch or a leaf attaches */
  nodes: Vec[];
  options: VineOptions;
}

export interface StemStep {
  turnName: TurnName;
  turn: 1 | -1;
  radius: number;
}

/** the main stem: a rising S of circular arcs, then the crown curl */
const STEM: StemStep[] = [
  { turnName: "c", turn: -1, radius: 400 }, // heading up -> 36.87 deg (up-right)
  { turnName: "quarter", turn: 1, radius: 260 }, // -> 126.87 deg (up-left)
  { turnName: "a", turn: 1, radius: 220 }, // -> 163.74 deg (left)
  { turnName: "b", turn: -1, radius: 340 }, // -> 90 deg (up)
];

/** the default shrink ratio of every volute: 4/5 of the radius each quarter turn */
export const CURL_RATIO = rat(4, 5);
export const CROWN_ARCS = 10;

interface BranchSpec {
  id: string;
  /** index in STEM stations (0 = foot) */
  node: number;
  /** heading chosen relative to the stem tangent at that node */
  rotate: TurnName;
  rotateTurn: 1 | -1;
  arcs: StemStep[];
  curlRadius: number;
  curlCount: number;
  curlTurn: 1 | -1;
}

const BRANCHES: BranchSpec[] = [
  // the left, lower tendril: leaves the foot-side node outward and curls left
  {
    id: "b-left-low",
    node: 1,
    rotate: "b2",
    rotateTurn: 1,
    arcs: [{ turnName: "c", turn: -1, radius: 130 }],
    curlRadius: 110,
    curlCount: 10,
    curlTurn: 1,
  },
  // the right, lower tendril: fans away from the stem at the same node, then curls
  {
    id: "b-right-low",
    node: 1,
    rotate: "a",
    rotateTurn: -1,
    arcs: [{ turnName: "c", turn: -1, radius: 90 }],
    curlRadius: 80,
    curlCount: 9,
    curlTurn: -1,
  },
  // the right, middle tendril: leaves the upper-right node and curls away from the stem
  {
    id: "b-right-mid",
    node: 2,
    rotate: "b",
    rotateTurn: -1,
    arcs: [{ turnName: "a", turn: -1, radius: 130 }],
    curlRadius: 100,
    curlCount: 10,
    curlTurn: -1,
  },
  // the left, middle tendril: turns down-left, arcs back up-left, then curls clockwise
  {
    id: "b-left-mid",
    node: 3,
    rotate: "c",
    rotateTurn: 1,
    arcs: [{ turnName: "b", turn: -1, radius: 90 }],
    curlRadius: 80,
    curlCount: 9,
    curlTurn: 1,
  },
  // the small crown branch at the top-left
  {
    id: "b-left-top",
    node: 4,
    rotate: "c",
    rotateTurn: 1,
    arcs: [{ turnName: "c", turn: -1, radius: 80 }],
    curlRadius: 65,
    curlCount: 8,
    curlTurn: 1,
  },
];

const BRANCH_LABELS: Record<string, string> = {
  "b-left-low": "lower-left tendril",
  "b-right-low": "lower-right tendril",
  "b-right-mid": "right-middle tendril",
  "b-left-mid": "left-middle tendril",
  "b-left-top": "top-left tendril",
};

export interface BranchChoice {
  id: string;
  label: string;
  /** stem station index where the branch leaves (1..4) */
  node: number;
  /** the rational turn applied to the stem tangent at that node */
  turnName: TurnName;
  turnSign: 1 | -1;
  cos: Qa;
  sin: Qa;
  /** signed turn readout in degrees, for display only */
  turnDegrees: string;
  arc: StemStep;
  curlRadius: number;
  curlCount: number;
  curlTurn: 1 | -1;
  /** quantum-style amplitude ψ_i = 1 + q_i for the branch turn q_i = cos + i·sin */
  amplitudeRe: Qa;
  amplitudeIm: Qa;
  normSquared: Qa;
  /** Born share P_i = |ψ_i|² / Σ_j |ψ_j|², exact and summing to 1 */
  share: Qa;
  sharePercent: string;
}

/**
 * The five branch-direction choices and their exact Born-rule weights.
 * Each branch turns the stem tangent by a rational turn q_i = cos θ_i + i sin θ_i.
 * The quantum-inspired amplitude is the interference of the incoming stem direction (1)
 * with the outgoing branch direction (q_i): ψ_i = 1 + q_i, and its Born weight is
 * |ψ_i|² = 2 + 2 cos θ_i. Normalising by the sum of all five gives exact shares that add
 * to 1; they can allocate extra curves, leaves or berries deterministically as the
 * composition grows.
 */
export function branchChoices(): BranchChoice[] {
  const rows = BRANCHES.map((spec) => {
    const turn = TURN[spec.rotate];
    const sin = spec.rotateTurn === 1 ? turn.sin : qneg(turn.sin);
    const amplitudeRe = qadd(ONE, turn.cos);
    const amplitudeIm = sin;
    const normSquared = qadd(qmul(amplitudeRe, amplitudeRe), qmul(amplitudeIm, amplitudeIm));
    const degrees =
      (Math.atan2(Number(sin.n) / Number(sin.d), Number(turn.cos.n) / Number(turn.cos.d)) * 180) / Math.PI;
    return {
      id: spec.id,
      label: BRANCH_LABELS[spec.id] ?? spec.id,
      node: spec.node,
      turnName: spec.rotate,
      turnSign: spec.rotateTurn,
      cos: turn.cos,
      sin,
      turnDegrees: `${degrees >= 0 ? "+" : ""}${degrees.toFixed(2)}°`,
      arc: spec.arcs[0],
      curlRadius: spec.curlRadius,
      curlCount: spec.curlCount,
      curlTurn: spec.curlTurn,
      amplitudeRe,
      amplitudeIm,
      normSquared,
      share: ZERO,
      sharePercent: "0.0%",
    };
  });
  const total = rows.reduce((sum, row) => qadd(sum, row.normSquared), ZERO);
  return rows.map((row) => {
    const share = qdiv(row.normSquared, total);
    const percent = (Number(share.n) / Number(share.d)) * 100;
    return { ...row, share, sharePercent: `${percent.toFixed(1)}%` };
  });
}

export interface StemStation {
  point: Vec;
  heading: Vec;
}

/** the stem stations and tangents for one sequence of stem arcs */
function stemStationsFor(steps: Array<{ turnName: TurnName; turn: 1 | -1; radius: number }>): StemStation[] {
  const out: StemStation[] = [{ point: { x: ZERO, y: ZERO }, heading: { x: ZERO, y: ONE } }];
  let point: Vec = { x: ZERO, y: ZERO };
  let heading: Vec = { x: ZERO, y: ONE };
  for (const step of steps) {
    const t = TURN[step.turnName];
    const res = arcTurn(point, heading, rat(step.radius), t.cos, t.sin, step.turn, "stem");
    point = res.end;
    heading = res.heading;
    out.push({ point, heading });
  }
  return out;
}

/** the original stem stations and tangents, kept for the reference vine */
export function stemStations(): StemStation[] {
  return stemStationsFor(STEM);
}

/** the twelve rational directions, keyed by their whole-degree readout (for recipes only) */
export function directionByDegrees(deg: number): Vec {
  const found = rationalDirections().find(
    (v) =>
      Math.round(
        (Math.atan2(Number(v.y.n) / Number(v.y.d), Number(v.x.n) / Number(v.x.d)) * 180) / Math.PI,
      ) === deg,
  );
  if (!found) throw new Error(`no rational direction at ${deg} degrees`);
  return found;
}

interface LeafSpec {
  /** "stem" or "crown" means a station there; otherwise a branch id and its station index */
  on: string;
  station: number;
  /** absolute axis from the rational direction table, or a turn from the local tangent */
  dir?: number;
  rotate?: TurnName;
  rotateTurn?: 1 | -1;
}

const LEAVES: LeafSpec[] = [
  // the top finial leaf, rising from the crown's top outer station
  { on: "crown", station: 1, dir: 90 },
  // the upper right leaf, rising from the mid-right branch
  { on: "b-right-mid", station: 1, dir: 90 },
  // the lower right leaf, leaving the lower-right branch up and outward
  { on: "b-right-low", station: 1, dir: 37 },
  // the lower-left leaf, pointing right into the inside of the S
  { on: "b-left-low", station: 1, dir: 0 },
  // a leaf hanging down-left from the upper-right fork, inside the S
  { on: "stem", station: 2, dir: -143 },
  // a leaf on the stem between the middle curls, leaning up-right
  { on: "stem", station: 3, dir: 53 },
];

export interface VineOptions {
  /** extra quarter-arcs added to every volute (crown and branches); default 0 */
  curlDetail?: number;
  /** the radius shrink ratio each quarter turn: [numerator, denominator]; default [4, 5] */
  curlShrink?: [number, number];
  /** branch volute radius scale in percent; 100 = the drawn default */
  curlScale?: number;
  /** draw the leaves (default true); all leaves share the same fixed size */
  leaves?: boolean;
  /** draw the berries at the volute ends (default true); all berries share one fixed size */
  berries?: boolean;
  /** draw the small construction dots at the exact stations (default false) */
  stations?: boolean;
  /** the Gaussian-rational Möbius warp preset; "none" leaves the plain vine */
  warp?: string;
  /** deterministic Halton iteration index; 0 is the original hand-set vine */
  variant?: number;
}

export function resolveOptions(options: VineOptions = {}): Required<VineOptions> {
  return {
    curlDetail: Math.max(-3, Math.min(2, Math.round(options.curlDetail ?? 0))),
    curlShrink: options.curlShrink ?? [4, 5],
    curlScale: Math.max(50, Math.min(140, Math.round(options.curlScale ?? 100))),
    leaves: options.leaves ?? true,
    berries: options.berries ?? true,
    stations: options.stations ?? false,
    warp: isWarpId(options.warp) ? options.warp : "none",
    variant: normalizeVariant(options.variant ?? 0),
  };
}

/** the rational unit tangent of an arc at its start or end */
function arcTangent(arc: CircleArc, atStart: boolean): Vec {
  const p = atStart ? arc.start : arc.end;
  const rx = qsub(p.x, arc.center.x);
  const ry = qsub(p.y, arc.center.y);
  const tx = arc.ccw ? qneg(ry) : ry;
  const ty = arc.ccw ? rx : qneg(rx);
  return { x: qdiv(tx, arc.radius), y: qdiv(ty, arc.radius) };
}

/** the tangent direction at a stroke station, read from the arc that starts or ends there */
function stationTangent(stroke: Stroke, index: number): Vec {
  if (index < stroke.arcs.length) return arcTangent(stroke.arcs[index], true);
  return arcTangent(stroke.arcs[stroke.arcs.length - 1], false);
}

const strokeStationInfo = (stroke: Stroke): StemStation[] =>
  stroke.stations.map((point, index) => ({ point, heading: stationTangent(stroke, index) }));

/** the exact rational direction pointing most nearly away from the foot (0, 0) */
function outwardDirection(point: Vec): Vec {
  let best = directionByDegrees(90);
  let bestDot = vdot(point, best);
  for (const degrees of [0, 37, 53, 90, 127, 143, 180, -143, -127, -90, -53, -37]) {
    const candidate = directionByDegrees(degrees);
    const dot = vdot(point, candidate);
    if (qsign(qsub(dot, bestDot)) > 0) {
      best = candidate;
      bestDot = dot;
    }
  }
  return best;
}

export function buildVine(options: VineOptions = {}): VineDesign {
  const opt = resolveOptions(options);
  return buildVineFromVariant(options, variantFor(opt.variant));
}

export function buildVineFromVariant(options: VineOptions, variant: VineVariant): VineDesign {
  const opt = resolveOptions(options);
  const st = stemStationsFor(variant.stem);
  const ratio = rat(opt.curlShrink[0], opt.curlShrink[1]);
  const stems: Stroke = { id: "stem", layer: "stem", arcs: [], stations: st.map((s) => s.point) };
  let point = st[0].point;
  let heading = st[0].heading;
  for (const step of variant.stem) {
    const t = TURN[step.turnName];
    const res = arcTurn(point, heading, rat(step.radius), t.cos, t.sin, step.turn, "stem");
    stems.arcs.push(res.arc);
    point = res.end;
    heading = res.heading;
  }
  const strokes: Stroke[] = [stems];

  // the crown: continues the stem's last right turn into a shrinking volute
  const crownCount = Math.max(4, variant.crownArcs + opt.curlDetail);
  const crown = curl(point, heading, rat(variant.crownRadius), ratio, crownCount, -1);
  const crownStroke: Stroke = { id: "crown", layer: "curl", arcs: crown.arcs, stations: crown.stations };
  strokes.push(crownStroke);
  const voluteIds: string[] = ["crown"];

  // exact station points and tangents for every stroke, for branches, leaves and berries
  const stationInfo: Record<string, StemStation[]> = {
    stem: st,
    crown: strokeStationInfo(crownStroke),
  };

  const scale = rat(opt.curlScale, 100);
  const addBranch = (
    id: string,
    base: StemStation,
    choice: {
      rotate: TurnName;
      rotateTurn: 1 | -1;
      arcTurn: TurnName;
      arcTurnSign: 1 | -1;
      arcRadius: number;
      curlRadius: number;
      curlCount: number;
      curlTurn: 1 | -1;
    },
    layer: Layer,
  ): void => {
    const dir = turnDir(base.heading, choice.rotate, choice.rotateTurn);
    const arcs: CircleArc[] = [];
    const own: StemStation[] = [{ point: base.point, heading: dir }];
    const t = TURN[choice.arcTurn];
    const res = arcTurn(base.point, dir, rat(choice.arcRadius), t.cos, t.sin, choice.arcTurnSign, layer);
    arcs.push(res.arc);
    own.push({ point: res.end, heading: res.heading });
    const count = Math.max(4, choice.curlCount + opt.curlDetail);
    const c = curl(res.end, res.heading, qmul(rat(choice.curlRadius), scale), ratio, count, choice.curlTurn);
    const stroke: Stroke = {
      id,
      layer,
      arcs: [...arcs, ...c.arcs],
      stations: [...own.map((s) => s.point), ...c.stations.slice(1)],
    };
    strokes.push(stroke);
    stationInfo[id] = strokeStationInfo(stroke);
    voluteIds.push(id);
  };

  for (const choice of variant.branches) {
    addBranch(choice.id, st[Math.min(choice.node, st.length - 1)], choice, "branch");
  }
  for (const sub of variant.subBranches) {
    const parentStations = stationInfo[sub.parent];
    if (!parentStations) continue;
    const base = parentStations[Math.min(sub.parentStation, parentStations.length - 1)];
    addBranch(sub.id, base, sub, "branch");
  }

  // the growth warp maps the strokes; leaves and berries keep their fixed size
  const baseFoot = strokes[0].stations[0];
  const preset = warpPreset(opt.warp);
  let mapPoint = (p: Vec): Vec => p;
  let warpedStrokes = strokes;
  if (preset) {
    const pole = poleVec(preset.pole);
    const sc = presetScale(preset);
    const anchor = invertPoint(baseFoot, pole, sc);
    const shift = (v: Vec): Vec => ({ x: qsub(v.x, anchor.x), y: qsub(v.y, anchor.y) });
    mapPoint = (p) => shift(invertPoint(p, pole, sc));
    const mapArc = (a: CircleArc): CircleArc => {
      const image = invertArc(a, pole, sc);
      return { ...image, start: shift(image.start), end: shift(image.end), center: shift(image.center) };
    };
    warpedStrokes = strokes.map((stroke) => ({
      ...stroke,
      arcs: stroke.arcs.map(mapArc),
      stations: stroke.stations.map(mapPoint),
    }));
  }

  // leaves: all share one fixed size and shape; the location and rational axis vary
  const leaves: Leaf[] = [];
  if (opt.leaves) {
    for (const spec of variant.leaves) {
      const list = stationInfo[spec.on];
      if (!list || !list.length) continue;
      const station = Math.min(spec.station, list.length - 1);
      const attach = list[station];
      const baseBase = attach.point;
      const tangentBase = attach.heading;
      const axisBase = spec.dir !== undefined ? directionByDegrees(spec.dir) : outwardDirection(attach.point);
      let axisFinal = axisBase;
      if (preset) {
        const owner = warpedStrokes.find((stroke) => stroke.id === spec.on);
        if (owner) {
          const tangentFinal = stationTangent(owner, station);
          axisFinal = rotate(tangentFinal, vdot(tangentBase, axisBase), vcross(tangentBase, axisBase));
        }
      }
      leaves.push(leaf(mapPoint(baseBase), axisFinal, LEAF_HALF_LENGTH, LEAF_HALF_WIDTH, spec.on));
    }
  }

  // berries: one fixed-size circle on each volute, at a chosen station back from its end
  const berries: Berry[] = opt.berries
    ? voluteIds.map((id) => {
        const stroke = strokes.find((candidate) => candidate.id === id)!;
        const back = Math.max(0, Math.min(variant.berryBack[id] ?? 0, stroke.stations.length - 1));
        const station = stroke.stations[stroke.stations.length - 1 - back];
        return { center: mapPoint(station), radius: BERRY_RADIUS, on: id };
      })
    : [];

  return {
    strokes: warpedStrokes,
    leaves,
    berries,
    nodes: st.slice(1).map((s) => mapPoint(s.point)),
    options: opt,
  };
}

export { ZERO, ONE, q, qadd, qsub, qmul, qdiv, qneg, rat };
