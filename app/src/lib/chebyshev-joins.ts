/**
 * app/src/lib/chebyshev-joins.ts — Chebyshev curves, their legs, and the joins.
 *
 * A Chebyshev curve is C_ab(t) = (T_a(t), T_b(t)) on t in [−1, 1], where T_n is
 * the Chebyshev polynomial of the first kind: T_n(cos θ) = cos nθ. Both rows have
 * whole-number coefficients, so the pair is a Lissajous figure with whole-number
 * frequencies and an exact description.
 *
 * The two ends are corners of the square [−1, 1]², and the tangent at a corner is
 * a whole-number vector. That is why a join at a leg is exact arithmetic and not a
 * fit:
 *
 *     C_ab(1)   = (1, 1)                    C_ab'(1)   = (a², b²)
 *     C_ab(−1)  = ((−1)^a, (−1)^b)           C_ab'(−1)  = ((−1)^(a−1)·a², (−1)^(b−1)·b²)
 *
 * Every assembly below is an integer matrix plus an integer translation applied to
 * those rows, so each assembled piece is still one polynomial with whole
 * coefficients. The drawing samples the pieces (doubles, and the caption says so)
 * and joins the samples with a cubic chain, which is approximate; the formula is
 * the exact object.
 *
 * The one warning this file carries: a 45° turn on whole numbers is the matrix
 * [[1, −1], [1, 1]], whose determinant is 2. It turns by 45° and scales by √2. No
 * whole-number matrix turns by 45° at scale 1 — that needs cos 45° = √2/2. So a
 * turned copy is √2 larger, and the page says so in the figure.
 *
 * No imports beyond the family's own maths; no fs, no browser.
 */

import {
  catmullRom,
  chebyshevRows,
  crossings,
  loopRuns,
  numericCurve,
  polyAtD,
  polyText,
  type Curve,
} from "./exp-family.ts";

export type Vec2 = [number, number];
export type Mat = [number, number, number, number]; // [m00, m01, m10, m11]

/** one assembled curve: monomial rows in t, both whole numbers, on t in [−1, 1] */
export interface Piece {
  name: string;
  x: number[];
  y: number[];
  /** colour index for the drawing; defaults to the piece's position */
  tone?: number;
  /** pre-computed samples (a rotated copy is no longer a polynomial on the grid) */
  points?: Array<[number, number]>;
}

export interface Leg {
  point: Vec2;
  /** the tangent at the end, as a whole-number vector, pointing forward */
  dir: Vec2;
}

export interface Join {
  at: Vec2;
  arrive: Vec2;
  leave: Vec2;
  /** the measured angle between the arriving and leaving tangents, in degrees */
  angle: number;
}

// ---------------------------------------------------------------- the rows

export const IDENTITY: Mat = [1, 0, 0, 1];
export const ROT90: Mat = [0, -1, 1, 0];
export const ROT180: Mat = [-1, 0, 0, -1];
export const ROT270: Mat = [0, 1, -1, 0];
/** 45° turn with a √2 expansion; the only exact 45° matrix on whole numbers */
export const EXPAND45: Mat = [1, -1, 1, 1];

/** T_n's coefficients, ascending, as whole numbers (throws if one is not whole). */
export function chebRows(n: number): number[] {
  return chebyshevRows(n).map((s) => {
    const v = Number(s);
    if (!Number.isInteger(v)) throw new Error(`T${n}: coefficient ${s} is not whole`);
    return v;
  });
}

/** The plain curve C_ab, with its exact integer rows on t in [−1, 1]. */
export function chebCurve(a: number, b: number): Curve {
  return {
    uid: `T${a}-${b}`,
    name: `T${a}, T${b}`,
    domain: [-1, 1],
    x: chebyshevRows(a),
    y: chebyshevRows(b),
  };
}

export function chebPiece(a: number, b: number): Piece {
  return { name: `T${a}, T${b}`, x: chebRows(a), y: chebRows(b) };
}

/** both legs of C_ab: the two ends and the exact tangent at each */
export function legs(a: number, b: number): { plus: Leg; minus: Leg } {
  const sa = a % 2 === 0 ? 1 : -1; // (−1)^a
  const sb = b % 2 === 0 ? 1 : -1; // (−1)^b
  const da = a % 2 === 1 ? 1 : -1; // (−1)^(a−1)
  const db = b % 2 === 1 ? 1 : -1; // (−1)^(b−1)
  return {
    plus: { point: [1, 1], dir: [a * a, b * b] },
    minus: { point: [sa, sb], dir: [da * a * a, db * b * b] },
  };
}

/** C_ab evaluated at t = ±1, from the formula: the square corners. */
export function ends(a: number, b: number): { plus: Vec2; minus: Vec2 } {
  const s = (n: number): number => (n % 2 === 0 ? 1 : -1);
  return { plus: [1, 1], minus: [s(a), s(b)] };
}

// ---------------------------------------------------------------- transforms

/**
 * M·(x, y) + t applied to a piece, in whole numbers. The translation enters the
 * constant term alone — the rule a translation has everywhere in this repo.
 */
export function apply(piece: Piece, m: Mat, t: Vec2 = [0, 0]): Piece {
  const [p, q, r, s] = m;
  const n = Math.max(piece.x.length, piece.y.length);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const xi = piece.x[i] ?? 0;
    const yi = piece.y[i] ?? 0;
    const tx = i === 0 ? t[0] : 0;
    const ty = i === 0 ? t[1] : 0;
    x.push(p * xi + q * yi + tx);
    y.push(r * xi + s * yi + ty);
  }
  return { name: piece.name, x, y };
}

/** the direction vector under the linear part of a matrix */
export function turnDir(m: Mat, v: Vec2): Vec2 {
  const [p, q, r, s] = m;
  return [p * v[0] + q * v[1], r * v[0] + s * v[1]];
}

const norm = (v: Vec2): number => Math.hypot(v[0], v[1]);

/** the measured angle between two directions, in degrees (0° to 180°) */
export function joinAngle(u: Vec2, v: Vec2): number {
  const cross = Math.abs(u[0] * v[1] - u[1] * v[0]);
  const dot = u[0] * v[0] + u[1] * v[1];
  return (Math.atan2(cross, dot) * 180) / Math.PI;
}

export function vecText(v: Vec2): string {
  return `(${v[0]}, ${v[1]})`;
}

export function angleText(deg: number): string {
  return `${deg.toFixed(1)}°`;
}

// ---------------------------------------------------------------- assemblies

/**
 * The cross of four: one copy per quarter turn, each with its t = 1 leg at the
 * centre. The four legs at the centre are the integer vector rotated 90° at a
 * time, so consecutive legs are exactly 90° apart.
 */
export function crossArms(a: number, b: number): Piece[] {
  const base = apply(chebPiece(a, b), IDENTITY, [-1, -1]);
  return [IDENTITY, ROT90, ROT180, ROT270].map((m) => apply(base, m));
}

/** the four leg directions at the centre of the cross, in order */
export function crossLegs(a: number, b: number): Vec2[] {
  const d = legs(a, b).plus.dir;
  return [IDENTITY, ROT90, ROT180, ROT270].map((m) => turnDir(m, d));
}

/**
 * The eye of two: one copy below its two legs, one above, sharing both leg
 * points. The second copy is the first reflected in the chord line, which for a
 * curve with one even and one odd degree is also a half turn about the chord's
 * middle. Both joins are reported with their exact tangents and measured angle.
 *
 * Null when both degrees have the same parity: then the two ends are either the
 * same point (both even, a retraced closed curve) or opposite corners (both odd,
 * a diagonal chord), and "one on top of the other" has no chord to stand on.
 */
export function eye(a: number, b: number): { pieces: Piece[]; joins: Join[] } | null {
  const evenA = a % 2 === 0;
  const evenB = b % 2 === 0;
  if (evenA === evenB) return null;
  const base0 = chebPiece(a, b);
  // put the chord on an axis through the origin: the two ends share a coordinate
  const t: Vec2 = evenA ? [-1, 0] : [0, -1];
  // the reflection axis is the perpendicular to the chord, through its middle
  const mirror: Mat = evenA ? [-1, 0, 0, 1] : [1, 0, 0, -1];
  const base = apply(base0, IDENTITY, t);
  const other = apply(base, mirror);
  const L = legs(a, b);
  const plusAt: Vec2 = [evenA ? 0 : 1, evenA ? 1 : 0];
  const minusAt: Vec2 = [evenA ? 0 : -1, evenA ? -1 : 0];
  const plusArrive = L.plus.dir;
  const minusArrive = L.minus.dir;
  const neg = (v: Vec2): Vec2 => [-v[0], -v[1]];
  const plusLeave = neg(turnDir(mirror, plusArrive));
  const minusLeave = neg(turnDir(mirror, minusArrive));
  return {
    pieces: [base, other],
    joins: [
      { at: plusAt, arrive: plusArrive, leave: plusLeave, angle: joinAngle(plusArrive, plusLeave) },
      { at: minusAt, arrive: minusArrive, leave: minusLeave, angle: joinAngle(minusArrive, minusLeave) },
    ],
  };
}

/** the whole cross turned 45° by the integer expand: exact, and √2 larger */
export function turnedCross(a: number, b: number): Piece[] {
  return crossArms(a, b).map((p) => apply(p, EXPAND45));
}

/** a piece moved by a whole-number offset */
export function translate(piece: Piece, dx: number, dy: number): Piece {
  return apply(piece, IDENTITY, [dx, dy]);
}

/**
 * The eye again, but with two DIFFERENT curves: one below the chord, the other
 * above it. Both pairs must share the chord, which they do exactly when they are
 * in the same parity class — every (odd, even) pair ends at (−1, 1) and (1, 1),
 * every (even, odd) pair at (1, −1) and (1, 1). Null otherwise.
 */
export function eyePair(a: number, b: number, c: number, d: number): { pieces: Piece[]; joins: Join[] } | null {
  const evenA = a % 2 === 0;
  const evenB = b % 2 === 0;
  const evenC = c % 2 === 0;
  const evenD = d % 2 === 0;
  if (evenA === evenB || evenC === evenD || evenA !== evenC) return null;
  const t: Vec2 = evenA ? [-1, 0] : [0, -1];
  const mirror: Mat = evenA ? [-1, 0, 0, 1] : [1, 0, 0, -1];
  const lower = apply(chebPiece(a, b), IDENTITY, t);
  const upper = apply(apply(chebPiece(c, d), IDENTITY, t), mirror);
  const first = legs(a, b);
  const second = legs(c, d);
  const neg = (v: Vec2): Vec2 => [-v[0], -v[1]];
  const at = (plus: boolean): { p: Vec2; d1: Vec2; d2: Vec2 } => ({
    p: plus ? [evenA ? 0 : 1, evenA ? 1 : 0] : [evenA ? 0 : -1, evenA ? -1 : 0],
    d1: plus ? first.plus.dir : first.minus.dir,
    d2: plus ? second.plus.dir : second.minus.dir,
  });
  const joins = [at(true), at(false)].map(({ p, d1, d2 }) => {
    const leave = neg(turnDir(mirror, d2));
    return { at: p, arrive: d1, leave, angle: joinAngle(d1, leave) };
  });
  return { pieces: [lower, upper], joins };
}

/**
 * A chain of eyes sharing their leg points, one after another along the chord: a
 * lace strip. Each eye is one curve and its mirror, so the strip alternates a
 * curve and its reflection.
 */
export function eyeChain(a: number, b: number, count = 3): Piece[] {
  const e = eye(a, b);
  if (!e) return [];
  const step: Vec2 = a % 2 === 1 ? [2, 0] : [0, 2];
  const out: Piece[] = [];
  for (let k = 0; k < count; k++) {
    for (const p of e.pieces) out.push(apply(p, IDENTITY, [step[0] * k, step[1] * k]));
  }
  return out;
}

/**
 * A row of crosses joined at their outer legs. For a pair with one even and one
 * odd degree the four tips lie on the axes at distance 2, so crosses four apart
 * meet exactly at those tips. (A both-odd pair puts its tips on the corners and
 * this row would not touch; the page only uses it on mixed pairs.)
 */
export function crossRow(a: number, b: number, count = 2): Piece[] {
  const arms = crossArms(a, b);
  const out: Piece[] = [];
  for (let k = 0; k < count; k++) for (const p of arms) out.push(apply(p, IDENTITY, [4 * k, 0]));
  return out;
}

// ---------------------------------------------------------------- smoothness

const deriv = (rows: number[]): number[] => rows.slice(1).map((v, i) => v * (i + 1));

/** signed curvature (x′y″ − y′x″)/(x′²+y′²)^{3/2}: positive turns left along the travel */
export function signedCurvature(piece: Piece, t: number): number {
  const xd = polyAtD(deriv(piece.x), t);
  const yd = polyAtD(deriv(piece.y), t);
  const xdd = polyAtD(deriv(deriv(piece.x)), t);
  const ydd = polyAtD(deriv(deriv(piece.y)), t);
  const s2 = xd * xd + yd * yd;
  return (xd * ydd - yd * xdd) / Math.pow(s2, 1.5);
}

export interface EndFrame {
  point: Vec2;
  /** the tangent, travelling with t increasing */
  dir: Vec2;
  /** signed curvature at the end, travelling with t increasing */
  kappa: number;
  /** dκ/ds at the end, travelling with t increasing; measured by finite difference */
  rate: number;
}

/**
 * The end frame at t = +1 (the (1,1) end) or t = −1 (the corner the parity
 * decides). With T_n″(1) = n²(n²−1)/3 the curvature is closed-form:
 *
 *     κ(1) = a²b²(b²−a²) / (3·(a⁴+b⁴)^{3/2}),   κ(−1) = (−1)^{a+b−1}·κ(1)
 *
 * The rate is measured, not closed-form.
 */
export function endFrame(a: number, b: number, plus: boolean): EndFrame {
  const p = chebPiece(a, b);
  const t = plus ? 1 : -1;
  const h = 1e-6;
  const speed = Math.hypot(polyAtD(deriv(p.x), t), polyAtD(deriv(p.y), t));
  const rate = (signedCurvature(p, t + h) - signedCurvature(p, t - h)) / (2 * h * speed);
  return {
    point: plus ? [1, 1] : ends(a, b).minus,
    dir: plus ? legs(a, b).plus.dir : legs(a, b).minus.dir,
    kappa: signedCurvature(p, t),
    rate,
  };
}

/** a copy sampled and placed by a rotation about the origin and a shift */
export function placedSamples(piece: Piece, angle: number, shift: Vec2 = [0, 0], stations = 200): Piece {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= stations; i++) {
    const t = -1 + (2 * i) / stations;
    const x = polyAtD(piece.x, t);
    const y = polyAtD(piece.y, t);
    pts.push([shift[0] + c * x - s * y, shift[1] + s * x + c * y]);
  }
  return { name: piece.name, x: [], y: [], points: pts, tone: piece.tone };
}

export type Verdict = "corner" | "G1" | "G2" | "G3";

export interface JoinData {
  /** the angle between the two legs where they meet, degrees (0–180) */
  angle: number;
  /** the signed rotation that takes the second leg onto the first, radians */
  rotation: number;
  arrive: EndFrame;
  depart: EndFrame;
  dKappa: number;
  dRate: number;
  /** the verdict of the join AFTER the rotation that matches the tangents */
  verdict: Verdict;
}

/**
 * Join curve A's (1,1) end to curve B's t = −1 end. Left unrotated the legs meet
 * at `angle` — a corner. Rotating B by `rotation` matches the tangents (G1), and
 * then κ and dκ/ds can be compared (G2, G3).
 *
 * At a leg, G2 happens only for a curve joined to itself: κ(1) = κ(−1) for a
 * mixed-parity pair, while the rate changes sign, so the join stops at G2. G3 at
 * a leg needs κ and its rate to agree, which does not happen for any curved pair.
 */
export function joinData(a: number, b: number, c: number, d: number): JoinData {
  const arrive = endFrame(a, b, true);
  const depart = endFrame(c, d, false);
  const rotation = Math.atan2(
    depart.dir[0] * arrive.dir[1] - depart.dir[1] * arrive.dir[0],
    arrive.dir[0] * depart.dir[0] + arrive.dir[1] * depart.dir[1],
  );
  const angle = Math.abs((rotation * 180) / Math.PI);
  const dKappa = arrive.kappa - depart.kappa;
  const dRate = arrive.rate - depart.rate;
  // the order matters: a curvature jump is G1, a rate jump is G2, both agree is G3
  const verdict: Verdict =
    Math.abs(dKappa) >= 1e-9 ? "G1" : Math.abs(dRate) >= 1e-9 ? "G2" : "G3";
  return { angle, rotation, arrive, depart, dKappa, dRate, verdict };
}

/** the two pieces of a join, placed so the leg point is the origin */
export function joinTwo(
  a: number,
  b: number,
  c: number,
  d: number,
  smooth: boolean,
  stations = 200,
): { pieces: Piece[]; data: JoinData; at: Vec2 } {
  const data = joinData(a, b, c, d);
  const first = translate(chebPiece(a, b), -1, -1); // its (1,1) end at the origin
  const second = translate(chebPiece(c, d), -ends(c, d).minus[0], -ends(c, d).minus[1]);
  const placed = smooth
    ? { ...placedSamples(second, data.rotation, [0, 0], stations), tone: 1 }
    : { ...second, tone: 1 };
  return { pieces: [{ ...first, tone: 0 }, placed], data, at: [0, 0] };
}

/**
 * A chain of copies of one curve, each joined to the last at the same G2 join.
 * The first copy runs from its t = −1 end to its t = 1 end; the next starts
 * there, rotated by the join's rotation. This is the natural form the legs give
 * without fitting anything.
 */
export function selfChain(a: number, b: number, count: number, stations = 200): { pieces: Piece[]; joins: Vec2[] } {
  const data = joinData(a, b, a, b);
  const e = ends(a, b);
  const step: Vec2 = [1 - e.minus[0], 1 - e.minus[1]]; // the curve's own displacement, t −1 → 1
  const shifted = translate(chebPiece(a, b), -e.minus[0], -e.minus[1]); // t = −1 at the origin
  const pieces: Piece[] = [];
  const joins: Vec2[] = [];
  let at: Vec2 = [0, 0];
  for (let k = 0; k < count; k++) {
    const rot = k * data.rotation;
    pieces.push({ ...placedSamples(shifted, rot, at, stations), tone: k % 2 === 0 ? 0 : 1 });
    joins.push(at);
    at = [
      at[0] + Math.cos(rot) * step[0] - Math.sin(rot) * step[1],
      at[1] + Math.sin(rot) * step[0] + Math.cos(rot) * step[1],
    ];
  }
  return { pieces, joins };
}

/**
 * Eight arms at 45° steps. Each quarter turn is free (a rotation, scale 1); each
 * 45° step between them is the expand, so the odd arms are √2 longer than the
 * even ones. The ring is exact and the sizes alternate.
 */
export function eightArms(a: number, b: number): Piece[] {
  const base = apply(chebPiece(a, b), IDENTITY, [-1, -1]);
  const expanded = apply(base, EXPAND45);
  const arms: Piece[] = [];
  for (const m of [IDENTITY, ROT90, ROT180, ROT270]) {
    arms.push(apply(base, m));
    arms.push(apply(expanded, m));
  }
  return arms;
}

/** the distance from the centre to an arm's far end (its t = −1 leg) */
export function armReach(a: number, b: number, expanded: boolean): number {
  const e = ends(a, b).minus;
  const v: Vec2 = expanded ? turnDir(EXPAND45, [e[0] - 1, e[1] - 1]) : [e[0] - 1, e[1] - 1];
  return norm(v);
}

/** a straight line piece from one point to another, parameterised on [−1, 1] */
export function straight(name: string, from: Vec2, to: Vec2): Piece {
  const mid: Vec2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const half: Vec2 = [(to[0] - from[0]) / 2, (to[1] - from[1]) / 2];
  return { name, x: [mid[0], half[0]], y: [mid[1], half[1]] };
}

/** one tangent ray leaving a point, as a straight piece */
export function ray(name: string, from: Vec2, dir: Vec2, length: number): Piece {
  const k = length / norm(dir);
  return straight(name, from, [from[0] + dir[0] * k, from[1] + dir[1] * k]);
}

// ---------------------------------------------------------------- the list

export interface FamilyRow {
  a: number;
  b: number;
  degree: number;
  crossings: number;
  loops: number;
  x: string;
  y: string;
  ends: string;
  legDir: string;
  legAngle: number;
  note: string;
}

/** simplest to most complex: by the larger degree, then by the two together */
export const FAMILY: Array<[number, number]> = [
  [1, 1], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5],
  [4, 5], [5, 6], [4, 7], [6, 7], [7, 8],
];

const NOTES: Record<string, string> = {
  "1,1": "a straight line: both coordinates are t",
  "1,2": "the parabola y = 2x² − 1; the simplest curve with two legs",
  "1,3": "x = t, y = T3: an S with no self-crossing",
  "2,3": "one loop, closing exactly at (1/2, 0) — drawn in full below",
  "1,4": "x = t, a W: two dips and three turns",
  "3,4": "legs on one side, one big turn",
  "2,5": "one loop, turned the other way (negative turn)",
  "4,5": "six crossings, one loop",
  "5,6": "ten crossings, one loop",
  "4,7": "nine crossings, three loops: the balanced one",
  "6,7": "fifteen crossings at degree 7",
  "7,8": "nineteen crossings at degree 8",
};

export function family(): FamilyRow[] {
  return FAMILY.map(([a, b]) => {
    const c = chebCurve(a, b);
    const nc = numericCurve(c);
    const cs = crossings(nc, [-1, 1], 48);
    const loops = loopRuns(c);
    const e = ends(a, b);
    const d = legs(a, b).plus.dir;
    return {
      a,
      b,
      degree: Math.max(a, b),
      crossings: cs.length,
      loops: loops.length,
      x: polyText(c.x!, "t"),
      y: polyText(c.y!, "t"),
      ends: `${vecText(e.minus)} and ${vecText(e.plus)}`,
      legDir: vecText(d),
      legAngle: (Math.atan2(d[1], d[0]) * 180) / Math.PI,
      note: NOTES[`${a},${b}`] ?? "",
    };
  });
}


// ---------------------------------------------------------------- the speeds

/** U_n, the second-kind Chebyshev, as whole-number rows (T_{n+1}' = (n+1)·U_n) */
export function chebU(n: number): number[] {
  let a = [1];
  if (n === 0) return a;
  let b = [0, 2];
  if (n === 1) return b;
  for (let k = 2; k <= n; k++) {
    const s = [0, ...b.map((v) => 2 * v)];
    const next = new Array(Math.max(s.length, a.length)).fill(0);
    for (let i = 0; i < s.length; i++) next[i] += s[i];
    for (let i = 0; i < a.length; i++) next[i] -= a[i];
    a = b;
    b = next;
  }
  return b;
}

/**
 * The Chebyshev curve's own speed pair: C_ab' = (a·U_{a−1}, b·U_{b−1}).
 * These are the "speed curves" of the Chebyshev family — polynomial traces in t,
 * exactly as our catalogue's speed rows are.
 */
export function chebSpeedPair(a: number, b: number): { u: number[]; v: number[] } {
  return { u: chebU(a - 1).map((c) => c * a), v: chebU(b - 1).map((c) => c * b) };
}

/** the square of the Chebyshev's speed at its leg: a⁴ + b⁴, never a square (Fermat) */
export function legSpeedSquared(a: number, b: number): number {
  return a ** 4 + b ** 4;
}

const mulNum = (a: number[], b: number[]): number[] => {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
};

/**
 * The PH curve built from a speed pair: x = ∫(u² − v²), y = ∫2uv, constants zero.
 * The same rule the catalogue's rows use, applied to the Chebyshev's own speeds.
 */
export function phFromSpeeds(u: number[], v: number[]): Piece {
  const u2 = mulNum(u, u);
  const v2 = mulNum(v, v);
  const n = Math.max(u2.length, v2.length);
  const dx = Array.from({ length: n }, (_, i) => (u2[i] ?? 0) - (v2[i] ?? 0));
  const dy = mulNum(u, v).map((c) => 2 * c);
  const integrate = (p: number[]): number[] => [0, ...p.map((c, i) => c / (i + 1))];
  return { name: "the PH curve of a Chebyshev speed", x: integrate(dx), y: integrate(dy) };
}


// ---------------------------------------------------------------- the rules

const mulN = (a: number[], b: number[]): number[] => {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
};
const addN = (a: number[], b: number[]): number[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));
};
const subN = (a: number[], b: number[]): number[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => (a[i] ?? 0) - (b[i] ?? 0));
};
const scaleN = (a: number[], k: number): number[] => a.map((c) => c * k);
const integN = (a: number[]): number[] => [0, ...a.map((c, i) => c / (i + 1))];

/**
 * An integration rule turns a speed pair (u, v) into a velocity. The natural
 * family is the integer powers of the complex speed: σ = (u + iv)^k.
 *
 *   k = 0   σ = 1            a straight line
 *   k = 1   σ = u + iv       the direct rule — what the Chebyshev curve uses
 *   k = 2   σ = (u + iv)²    the PH rule — the only power whose length is a
 *                            polynomial, (u² + v²), so the only exact arc length
 *   k ≥ 3   exact coordinates, no polynomial speed: |σ| = (u²+v²)^(k/2)
 *
 * (u + iv)^k = Σ C(k,j)·u^(k−j)·(iv)^j, so every power is exact in whole numbers.
 */
export interface Rule {
  id: string;
  name: string;
  /** the velocity, as two polynomials in t */
  apply: (u: number[], v: number[]) => { xp: number[]; yp: number[] };
  /** whether the speed is a polynomial (the Pythagorean property) */
  ph: boolean;
}

export const RULES: Rule[] = [
  { id: "identity", name: "the direct rule, u + iv", apply: (u, v) => ({ xp: u, yp: v }), ph: false },
  {
    id: "square",
    name: "the PH rule, (u + iv)²",
    apply: (u, v) => ({ xp: subN(mulN(u, u), mulN(v, v)), yp: scaleN(mulN(u, v), 2) }),
    ph: true,
  },
  {
    id: "conjugate",
    name: "the PH rule, mirrored: (u − iv)²",
    apply: (u, v) => ({ xp: subN(mulN(u, u), mulN(v, v)), yp: scaleN(mulN(u, v), -2) }),
    ph: true,
  },
  {
    id: "cube",
    name: "the cube, (u + iv)³",
    apply: (u, v) => ({
      xp: subN(mulN(mulN(u, u), u), scaleN(mulN(u, mulN(v, v)), 3)),
      yp: subN(scaleN(mulN(mulN(u, u), v), 3), mulN(mulN(v, v), v)),
    }),
    ph: false,
  },
  {
    id: "fourth",
    name: "the fourth power, (u + iv)⁴",
    apply: (u, v) => ({
      xp: addN(subN(mulN(mulN(u, u), mulN(u, u)), scaleN(mulN(mulN(u, u), mulN(v, v)), 6)), mulN(mulN(v, v), mulN(v, v))),
      yp: subN(scaleN(mulN(mulN(u, u), mulN(u, v)), 4), scaleN(mulN(u, mulN(v, v)), 4)),
    }),
    ph: false,
  },
  {
    id: "coordinate",
    name: "each coordinate its own square, (u², v²)",
    apply: (u, v) => ({ xp: mulN(u, u), yp: mulN(v, v) }),
    ph: false,
  },
  {
    id: "quarter",
    name: "the PH rule, quarter-turned: (2uv, u² − v²)",
    apply: (u, v) => ({ xp: scaleN(mulN(u, v), 2), yp: subN(mulN(u, u), mulN(v, v)) }),
    ph: true,
  },
  {
    id: "hyperbolic",
    name: "the sum of squares: (u² + v², 2uv)",
    apply: (u, v) => ({ xp: addN(mulN(u, u), mulN(v, v)), yp: scaleN(mulN(u, v), 2) }),
    ph: false,
  },
  {
    id: "linear",
    name: "the PH rule plus the speed: (u² − v² + u, 2uv)",
    apply: (u, v) => ({ xp: addN(subN(mulN(u, u), mulN(v, v)), u), yp: scaleN(mulN(u, v), 2) }),
    ph: false,
  },
  {
    id: "difference",
    name: "the difference: (u² − v², u v)",
    apply: (u, v) => ({ xp: subN(mulN(u, u), mulN(v, v)), yp: mulN(u, v) }),
    ph: false,
  },
];

/** integrate a rule's velocity into a piece */
export function ruleCurve(u: number[], v: number[], rule: Rule): Piece {
  const { xp, yp } = rule.apply(u, v);
  return { name: rule.name, x: integN(xp), y: integN(yp) };
}


// ---------------------------------------------------------------- the search

/** ∏(t − r)·lead, ascending: the station form of a speed row */
export function speedFromRoots(roots: number[], lead = 1): number[] {
  let p = [1];
  for (const r of roots) {
    const next = new Array<number>(p.length + 1).fill(0);
    for (let i = 0; i < p.length; i++) {
      next[i] += -r * p[i];
      next[i + 1] += p[i];
    }
    p = next;
  }
  return p.map((c) => c * lead);
}

/** the station set with k roots, symmetric about 1/2: 1/2k, 3/2k, … */
export const symmetricStations = (k: number): number[] =>
  Array.from({ length: k }, (_, i) => (2 * i + 1) / (2 * k));

/** signed curvature at any station of an ordinary piece */
export function curvatureOf(piece: Piece, t: number): number {
  return signedCurvature(piece, t);
}

/** dκ/ds at any station, in the direction of travel (measured) */
export function rateOf(piece: Piece, t: number): number {
  const h = 1e-5;
  const speed = Math.hypot(polyAtD(deriv(piece.x), t), polyAtD(deriv(piece.y), t));
  return (signedCurvature(piece, t + h) - signedCurvature(piece, t - h)) / (2 * h * speed);
}

/**
 * The G3 selection rule: is there an interior pair (t1, t2) where two curves
 * have the same curvature and the same curvature rate, so that a rotation can
 * carry one onto the other with the tangent matched as well?
 *
 * A coarse grid finds the closest pair, then a local descent sharpens it. The
 * answer is the pair and the residual; a residual above 1e-4 is reported as no
 * solution, because the join would carry a visible step.
 */
export interface G3Solution {
  t1: number;
  t2: number;
  dKappa: number;
  dRate: number;
}

export function solveG3(a: number, b: number, c: number, d: number, n = 60): G3Solution | null {
  const A = chebPiece(a, b);
  const B = chebPiece(c, d);
  const ks = (t: number): [number, number] => [curvatureOf(A, t), rateOf(A, t)];
  const kt = (t: number): [number, number] => [curvatureOf(B, t), rateOf(B, t)];
  let best: G3Solution | null = null;
  let bestScore = Infinity;
  for (let i = 1; i < n; i++) {
    const t1 = -1 + (2 * i) / n;
    const [k1, r1] = ks(t1);
    for (let j = 1; j < n; j++) {
      const t2 = -1 + (2 * j) / n;
      const [k2, r2] = kt(t2);
      const dk = k1 - k2;
      const dr = r1 - r2;
      const score = dk * dk + dr * dr * 1e-2; // the rate is the smaller number; weight it up
      if (score < bestScore) {
        bestScore = score;
        best = { t1, t2, dKappa: dk, dRate: dr };
      }
    }
  }
  if (!best) return null;
  // local descent on the two parameters
  let { t1, t2 } = best;
  let step = 0.05;
  for (let it = 0; it < 400 && step > 1e-7; it++) {
    const score = (u: number, w: number): number => {
      const [k1, r1] = ks(u);
      const [k2, r2] = kt(w);
      return (k1 - k2) ** 2 + ((r1 - r2) ** 2) * 1e-2;
    };
    let improved = false;
    for (const [du, dw] of [[step, 0], [-step, 0], [0, step], [0, -step], [step, step], [-step, -step]]) {
      const u = Math.max(-0.999, Math.min(0.999, t1 + du));
      const w = Math.max(-0.999, Math.min(0.999, t2 + dw));
      if (score(u, w) < score(t1, t2)) {
        t1 = u;
        t2 = w;
        improved = true;
      }
    }
    if (!improved) step /= 2;
  }
  const [k1, r1] = ks(t1);
  const [k2, r2] = kt(t2);
  const dKappa = k1 - k2;
  const dRate = r1 - r2;
  if (Math.abs(dKappa) > 1e-3 || Math.abs(dRate) > 1e-3) return null;
  return { t1, t2, dKappa, dRate };
}

/**
 * Four copies at the compass points of a circle of radius R, each turned a
 * quarter turn from the last: the ring the operator asked for. The copies are
 * placed with their own centre on the circle, so the legs do not meet unless the
 * radius is chosen for it; the gap is reported.
 */
export interface RingResult {
  pieces: Piece[];
  /** each leg's point, named 1A, 1B, 2A, … */
  legs: Array<{ name: string; at: Vec2 }>;
  /** distance between copy k's B leg and copy k+1's A leg */
  gaps: number[];
}

export function ringAt(a: number, b: number, R: number, count = 4): RingResult {
  const base = translate(chebPiece(a, b), -R, 0); // centred at (−R, 0)
  const A = ends(a, b).minus;
  const B = ends(a, b).plus;
  const mats: Mat[] = [IDENTITY, ROT270, ROT180, ROT90]; // −90° steps: (−R,0) → (0,R) → (R,0) → (0,−R)
  if (count !== 4) throw new Error("the ring is four copies");
  const pieces = mats.map((m) => apply(base, m));
  const legs: Array<{ name: string; at: Vec2 }> = [];
  const legPoints: Array<{ A: Vec2; B: Vec2 }> = [];
  mats.forEach((m, k) => {
    const pA = turnDir(m, [A[0] - R, A[1]]);
    const pB = turnDir(m, [B[0] - R, B[1]]);
    legPoints.push({ A: pA, B: pB });
    legs.push({ name: `${k + 1}A`, at: pA }, { name: `${k + 1}B`, at: pB });
  });
  const gaps = legPoints.map((p, k) => {
    const q = legPoints[(k + 1) % 4];
    return Math.hypot(p.B[0] - q.A[0], p.B[1] - q.A[1]);
  });
  return { pieces, legs, gaps };
}


/**
 * The window that frames a curve's dense part.
 *
 * A high-degree curve's full view is mostly legs: the loops sit in one small
 * region, and a window round the crossing points alone can collapse to a single
 * point (many pairs meet at one place). So the window is found by density — the
 * sample with the most neighbours within a small radius — which lands on the
 * loops and keeps the window big enough to see them.
 */
export interface ZoomOn {
  window: [number, number, number, number];
  mag: number;
  crossings: number;
}

export function zoomOnCrossings(piece: Piece, n = 1200): ZoomOn | null {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = -Math.cos((Math.PI * i) / n); // −1 → 1, even in θ
    pts.push([polyAtD(piece.x, t), polyAtD(piece.y, t)]);
  }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const size = Math.max(x1 - x0, y1 - y0) || 1;
  const r = size * 0.02;
  // the densest sample: count neighbours within r, on a small grid
  const cell = (v: number): number => Math.floor(v / r);
  const grid = new Map<string, Array<[number, number]>>();
  for (const p of pts) {
    const key = `${cell(p[0])},${cell(p[1])}`;
    const list = grid.get(key) ?? [];
    list.push(p);
    grid.set(key, list);
  }
  let best: [number, number] = pts[0];
  let bestCount = -1;
  for (const p of pts) {
    let count = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const q of grid.get(`${cell(p[0]) + dx},${cell(p[1]) + dy}`) ?? []) {
          if (Math.hypot(q[0] - p[0], q[1] - p[1]) <= r) count += 1;
        }
      }
    }
    if (count > bestCount) {
      bestCount = count;
      best = p;
    }
  }
  const near = pts.filter((q) => Math.hypot(q[0] - best[0], q[1] - best[1]) <= r * 4);
  const wx0 = Math.min(...near.map((q) => q[0]));
  const wx1 = Math.max(...near.map((q) => q[0]));
  const wy0 = Math.min(...near.map((q) => q[1]));
  const wy1 = Math.max(...near.map((q) => q[1]));
  const pad = size * 0.03;
  const win: [number, number, number, number] = [wx0 - pad, wx1 + pad, wy0 - pad, wy1 + pad];
  const mag = Math.min((x1 - x0) / (win[1] - win[0]), (y1 - y0) / (win[3] - win[2]));
  const cs = crossings({ x: piece.x, y: piece.y }, [-1, 1], 96);
  return { window: win, mag, crossings: cs.length };
}

// ---------------------------------------------------------------- the drawing

export interface DrawMark {
  x: number;
  y: number;
  label: string;
  dx: number;
  dy: number;
  kind: "join" | "end" | "point";
}

export interface DrawPart {
  name: string;
  d: string;
  tone: number;
}

/** a straight arrow in model coordinates, drawn with a head in screen pixels */
export interface DrawArrow {
  from: Vec2;
  to: Vec2;
  tone: number;
}

export interface Draw {
  width: number;
  height: number;
  parts: DrawPart[];
  marks: DrawMark[];
  arrows: DrawArrow[];
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  scale: number;
  stations: number;
  px: (x: number) => number;
  py: (y: number) => number;
}

export interface DrawOptions {
  width?: number;
  height?: number;
  pad?: number;
  stations?: number;
  marks?: DrawMark[];
  arrows?: DrawArrow[];
  /** a fixed viewport [x0, x1, y0, y1], for a detail zoom of a larger figure */
  window?: [number, number, number, number];
}

/**
 * Map pieces into one box at one scale, +y up (the flip happens here, once), and
 * sample each piece for display. All pieces share the box, so two figures drawn
 * with the same options compare honestly.
 */
export function draw(pieces: Piece[], opts: DrawOptions = {}): Draw {
  const width = opts.width ?? 640;
  const height = opts.height ?? 440;
  const pad = opts.pad ?? 46;
  const stations = opts.stations ?? 320;
  const sampled = pieces.map((p) => {
    if (p.points) return p.points;
    const pts: Array<[number, number]> = [];
    // sample evenly in θ and set t = cos θ: the Chebyshev clock, so the stations are
    // spread along the curve instead of crowding where its speed is low (t near 0)
    for (let i = 0; i <= stations; i++) {
      const t = Math.cos((Math.PI * i) / stations);
      pts.push([polyAtD(p.x, t), polyAtD(p.y, t)]);
    }
    return pts;
  });
  const xs = sampled.flat().map((p) => p[0]);
  const ys = sampled.flat().map((p) => p[1]);
  // an arrow may reach past the curve; the box must hold it or the head clips
  for (const a of opts.arrows ?? []) {
    xs.push(a.from[0], a.to[0]);
    ys.push(a.from[1], a.to[1]);
  }
  const [x0, x1, y0, y1] = opts.window ?? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = x1 - x0 || 1;
  const h = y1 - y0 || 1;
  const scale = Math.min((width - 2 * pad) / w, (height - 2 * pad) / h);
  const ox = (width - w * scale) / 2;
  const oy = (height - h * scale) / 2;
  const px = (x: number): number => ox + (x - x0) * scale;
  const py = (y: number): number => height - oy - (y - y0) * scale;
  const parts = sampled.map((pts, i) => ({
    name: pieces[i].name,
    tone: pieces[i].tone ?? i,
    d: catmullRom(pts.map(([x, y]) => [px(x), py(y)])),
  }));
  return {
    width,
    height,
    parts,
    marks: opts.marks ?? [],
    arrows: opts.arrows ?? [],
    x0,
    x1,
    y0,
    y1,
    scale,
    stations,
    px,
    py,
  };
}

/** tick values at whole units inside a box, for the axes */
export function unitTicks(lo: number, hi: number, count = 9): number[] {
  const out: number[] = [];
  const step = Math.max(1, Math.ceil((hi - lo || 1) / count));
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return out;
}
