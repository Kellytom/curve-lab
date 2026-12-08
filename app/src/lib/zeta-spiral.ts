/**
 * app/src/lib/zeta-spiral.ts — the Riemann–Siegel spiral, built from rational turns.
 *
 * The operator, 2026-12-08: "make a page for Riemann–Siegel spiral from 0 to 14.134725
 * 21.022040, and use rational fractions to show the method to make the curve, not sin cos".
 *
 * The spiral is the turning clock of the critical line: at height t the clock points at
 * the angle theta(t), the Riemann–Siegel theta,
 *
 *     theta(t) = (t/2)·ln(t/2π) − t/2 − π/8     (the leading asymptotic; see the note)
 *
 * A curve drawn by an angle would use cos theta and sin theta, which are irrational. Here
 * the angle is never taken. Each step asks a different question: what small rational turn
 * comes closest to the true increment dtheta? A rational turn is a whole-number pair
 * (p, q) and the rotation is the rational unit vector
 *
 *     ((q² − p²)/(q² + p²),  2pq/(q² + p²))
 *
 * which is the p-triple construction: no root, no trig, every station a rational point.
 * The chain of those rotations is the spiral, exact at its stations; the true arc and the
 * drawn chain are approximations of the same angle and are labelled so.
 *
 * The zeros of zeta are heights on this clock, not points where the clock vanishes:
 * 14.134725… and 21.022040… mark where the zeta value itself is zero.
 */

export type Vec2 = [number, number];

/** the Riemann–Siegel theta, leading asymptotic (no corrections) */
export function rsTheta(t: number): number {
  if (t <= 0) return -Math.PI / 8;
  return 0.5 * t * Math.log(t / (2 * Math.PI)) - 0.5 * t - Math.PI / 8;
}

/** the first two non-trivial zeros of zeta, as heights on the clock */
export const ZERO_HEIGHTS = [14.134725, 21.02204] as const;

export interface Turn {
  /** the parameter step */
  t0: number;
  t1: number;
  /** the true increment of the clock, radians and degrees */
  dTheta: number;
  dDegrees: number;
  /** the rational tangent tan(dTheta/2), as p/q */
  p: number;
  q: number;
  /** the done angle of that turn, degrees */
  gotDegrees: number;
  /** the error of the rational turn, degrees */
  errorDegrees: number;
}

export interface Spiral {
  theta0: number;
  theta1: number;
  /** the clock's arrow at each station: unit vectors, exact rational points */
  points: Vec2[];
  /** the walk: the arrow's step accumulated, which is the S the page draws */
  walk: Vec2[];
  turns: Turn[];
  /** the worst rational-turn error, degrees */
  worstTurnError: number;
  /** the distance between the last station and the true clock point, at full scale */
  endMiss: number;
}

/** the closest rational tangent p/q to tan(dTheta/2), with q ≤ maxQ */
export function rationalTurn(dTheta: number, maxQ = 64): { p: number; q: number; got: number; error: number } {
  const target = Math.tan(dTheta / 2);
  let best = { p: 0, q: 1, got: 0, error: Math.abs(dTheta) };
  for (let q = 1; q <= maxQ; q++) {
    for (const p of [Math.round(target * q) - 1, Math.round(target * q), Math.round(target * q) + 1]) {
      if (q * q + p * p === 0) continue;
      const got = 2 * Math.atan2(p, q); // the turn of the p-triple vector
      const error = Math.abs(got - dTheta);
      if (error < best.error) best = { p, q, got, error };
    }
  }
  return best;
}

/** the rational unit vector of a turn (p/q) */
export function turnVector(p: number, q: number): Vec2 {
  const d = q * q + p * p;
  return [(q * q - p * p) / d, (2 * p * q) / d];
}

/**
 * The spiral from t0 to t1 in `steps` turns: each step's true increment is replaced by
 * its closest rational turn, and the position is multiplied by that rational vector.
 */
export function rationalSpiral(t0: number, t1: number, steps = 24, maxQ = 64): Spiral {
  const turns: Turn[] = [];
  const points: Vec2[] = [];
  const walk: Vec2[] = [];
  // the start is a rational approximation of the clock's first angle
  const start = rationalTurn(rsTheta(t0), maxQ);
  let p0: Vec2 = turnVector(start.p, start.q);
  points.push([p0[0], p0[1]]);
  // the walk starts at the origin and steps along the arrow: the turning direction
  // reverses at 2π, which is the S
  let at: Vec2 = [0, 0];
  walk.push([at[0], at[1]]);
  let worst = 0;
  for (let k = 0; k < steps; k++) {
    const a = t0 + ((t1 - t0) * k) / steps;
    const b = t0 + ((t1 - t0) * (k + 1)) / steps;
    const dTheta = rsTheta(b) - rsTheta(a);
    const r = rationalTurn(dTheta, maxQ);
    const v = turnVector(r.p, r.q);
    p0 = [p0[0] * v[0] - p0[1] * v[1], p0[0] * v[1] + p0[1] * v[0]];
    points.push([p0[0], p0[1]]);
    at = [at[0] + p0[0], at[1] + p0[1]];
    walk.push([at[0], at[1]]);
    worst = Math.max(worst, r.error);
    turns.push({
      t0: a,
      t1: b,
      dTheta,
      dDegrees: (dTheta * 180) / Math.PI,
      p: r.p,
      q: r.q,
      gotDegrees: (r.got * 180) / Math.PI,
      errorDegrees: (r.error * 180) / Math.PI,
    });
  }
  const endMiss = Math.hypot(p0[0] - Math.cos(rsTheta(t1)), p0[1] - Math.sin(rsTheta(t1)));
  return {
    theta0: rsTheta(t0),
    theta1: rsTheta(t1),
    points,
    walk,
    turns,
    worstTurnError: (worst * 180) / Math.PI,
    endMiss,
  };
}

/** where a station for a given height sits on the chain (nearest step) — for the marks */
export function stationFor(s: Spiral, t0: number, t1: number, t: number, steps: number): number {
  void s;
  return Math.max(0, Math.min(steps, Math.round(((t - t0) / (t1 - t0)) * steps)));
}

/**
 * Z(t), the Riemann–Siegel zeta function on the critical line: real for real t, and
 * zero exactly where zeta(1/2 + it) is zero. This is the wave the page draws as the S.
 *
 * The partial sum is exact in form, the terms are real cosines, and the first
 * correction of the Riemann–Siegel formula is included so the curve crosses at the
 * known heights. It is a sampled value: cosines and the quarter power are irrational,
 * so every figure drawn from it is labelled sampled.
 */
export function riemannSiegelZ(t: number): number {
  if (t <= 0) return -1.4603545088095868; // zeta(1/2), the value at t = 0
  const N = Math.floor(Math.sqrt(t / (2 * Math.PI)));
  const theta = rsTheta(t);
  let sum = 0;
  for (let n = 1; n <= N; n++) sum += Math.cos(theta - t * Math.log(n)) / Math.sqrt(n);
  let value = 2 * sum;
  const p = Math.sqrt(t / (2 * Math.PI)) - N;
  const c0 = Math.cos(2 * Math.PI * (p * p - p - 1 / 16)) / Math.cos(2 * Math.PI * p);
  value += (N % 2 === 1 ? 1 : -1) * Math.pow((2 * Math.PI) / t, 0.25) * c0;
  return value;
}
