/**
 * app/src/lib/exact-sampling.ts — reusable exact-rational circle points and
 * deterministic sampling for variety at any scale.
 *
 * Two separate tools live here, because they answer two different questions:
 *
 * 1. Rational circle directions from coprime (p, q) pairs. Every point is an
 *    exact rational unit vector (x, y) = (a/c, b/c) from the primitive
 *    Pythagorean triple a = p² − q², b = 2pq, c = p² + q², and the whole table
 *    (including the four quarter-turn axis points) is sorted by exact angle
 *    using cross products, with no trigonometry in the ordering. More pairs give
 *    a denser angular table; exact equal spacing is only possible for 2 and 4
 *    points, so the angles are a rational approximation.
 *
 * 2. Deterministic low-discrepancy and seeded integer sampling: van der Corput
 *    and Halton with a distinct prime base per decision dimension (even
 *    coverage), plus a SplitMix64 integer-only seeded pseudo-random stream.
 *    Sorting rational points by angle is a direction table, not a Halton or
 *    Sobol sequence: Halton/Sobol are indexed sequences whose successive points
 *    fill the unit cube evenly.
 *
 * No vine, DOM or SVG imports. This module depends only on `exact-rational.ts`.
 */

import { q, type Qa } from "./exact-rational.ts";

/* ------------------------------------------------------------------ */
/* 1 · Exact rational circle directions                               */
/* ------------------------------------------------------------------ */

export interface RationalCirclePoint {
  /** exact unit vector: x² + y² = 1 */
  x: Qa;
  y: Qa;
  /** primitive integer Pythagorean triple [a, b, c] with a² + b² = c² */
  triple: [bigint, bigint, bigint];
  /** the (p, q) pair that produced this primitive triple */
  p: bigint;
  q: bigint;
  /** angle in degrees, a double readout only (never used for ordering) */
  degrees: number;
}

const gcdBig = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
};

/** compare two points by exact angle in [0, 2π), starting from +x and going ccw */
export function compareByAngle(a: { x: Qa; y: Qa }, b: { x: Qa; y: Qa }): number {
  const upperA = a.y.n > 0n || (a.y.n === 0n && a.x.n >= 0n);
  const upperB = b.y.n > 0n || (b.y.n === 0n && b.x.n >= 0n);
  if (upperA !== upperB) return upperA ? -1 : 1;
  // both points lie in the same half-plane (angular span < π), so the sign of
  // the cross product x_a y_b − y_a x_b orders them exactly. Common positive
  // denominator a.x.d · b.y.d · a.y.d · b.x.d is dropped.
  const cross = a.x.n * b.y.n * a.y.d * b.x.d - a.y.n * b.x.n * a.x.d * b.y.d;
  if (cross > 0n) return -1;
  if (cross < 0n) return 1;
  // same ray (should not happen for primitive reduced directions): order by x
  const dx = a.x.n * b.x.d - b.x.n * a.x.d;
  return dx > 0n ? -1 : dx < 0n ? 1 : 0;
}

const degreesOf = (x: Qa, y: Qa): number => {
  const angle = (Math.atan2(Number(y.n) / Number(y.d), Number(x.n) / Number(x.d)) * 180) / Math.PI;
  return angle < 0 ? angle + 360 : angle;
};

export interface RationalCircleOptions {
  /**
   * largest primitive hypotenuse c = p² + q² included. Increase this to get a
   * denser angular table; the number of points grows roughly linearly in c.
   */
  maxHypotenuse?: number;
}

/**
 * All primitive rational unit directions with c = p² + q² ≤ maxHypotenuse,
 * including their sign/swap symmetries and the four axis points, sorted by
 * exact angle. The default c ≤ 200 gives 260 distinct directions; c ≤ 1000
 * gives more than a thousand (the count grows roughly linearly in c).
 */
export function rationalCircleDirections(options: RationalCircleOptions = {}): RationalCirclePoint[] {
  const maxHypotenuse = Math.max(1, Math.floor(options.maxHypotenuse ?? 200));
  const points: RationalCirclePoint[] = [
    { x: q(1n), y: q(0n), triple: [1n, 0n, 1n], p: 1n, q: 0n, degrees: 0 },
    { x: q(0n), y: q(1n), triple: [0n, 1n, 1n], p: 1n, q: 0n, degrees: 90 },
    { x: q(-1n), y: q(0n), triple: [-1n, 0n, 1n], p: 1n, q: 0n, degrees: 180 },
    { x: q(0n), y: q(-1n), triple: [0n, -1n, 1n], p: 1n, q: 0n, degrees: 270 },
  ];
  for (let p = 2n; p * p + 1n <= BigInt(maxHypotenuse); p++) {
    for (let qq = 1n; qq < p; qq++) {
      const c = p * p + qq * qq;
      if (c > BigInt(maxHypotenuse)) break;
      if (((p - qq) & 1n) === 0n) continue; // primitive triples have opposite parity
      if (gcdBig(p, qq) !== 1n) continue;
      const a = p * p - qq * qq;
      const b = 2n * p * qq;
      // 8 symmetries of one primitive triple
      for (const swap of [false, true]) {
        const xx = swap ? b : a;
        const yy = swap ? a : b;
        for (const sx of [1n, -1n]) {
          for (const sy of [1n, -1n]) {
            const tx = sx * xx;
            const ty = sy * yy;
            const x = q(tx, c);
            const y = q(ty, c);
            points.push({
              x,
              y,
              triple: [tx, ty, c],
              p,
              q: qq,
              degrees: degreesOf(x, y),
            });
          }
        }
      }
    }
  }
  return points.sort(compareByAngle);
}

/**
 * The rational direction nearest each equal target angle k·360°/count, picked
 * from a dense rational table. Selection uses the double angle readout; the
 * chosen point itself stays exact rational, and the angle is approximate.
 */
export function nearestEvenRationalDirections(
  count: number,
  options: RationalCircleOptions = {},
): RationalCirclePoint[] {
  if (!Number.isInteger(count) || count < 1) throw new Error("count must be a positive integer");
  const table = rationalCircleDirections(options);
  const targets = Array.from({ length: count }, (_, k) => (k * 360) / count);
  return targets.map((target) => {
    let best = table[0];
    let bestError = Infinity;
    for (const point of table) {
      const delta = Math.abs(point.degrees - target) % 360;
      const diff = delta > 180 ? 360 - delta : delta;
      if (diff < bestError) {
        bestError = diff;
        best = point;
      }
    }
    return best;
  });
}

/* ------------------------------------------------------------------ */
/* 2 · Deterministic low-discrepancy sampling                          */
/* ------------------------------------------------------------------ */

/** the first n primes, one distinct base per decision dimension */
export function primeBases(count: number): number[] {
  if (!Number.isInteger(count) || count < 1) throw new Error("count must be a positive integer");
  const primes: number[] = [];
  let candidate = 2;
  while (primes.length < count) {
    let isPrime = true;
    for (const p of primes) {
      if (p * p > candidate) break;
      if (candidate % p === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) primes.push(candidate);
    candidate += 1;
  }
  return primes;
}

/** the radical-inverse (van der Corput) coordinate in [0, 1) in a given base */
export function radicalInverse(n: number, base: number): number {
  if (!Number.isInteger(n) || n < 0) throw new Error("index must be a non-negative integer");
  if (!Number.isInteger(base) || base < 2) throw new Error("base must be an integer at least 2");
  let f = 1;
  let r = 0;
  let i = n;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

/** a Halton point in [0, 1)^dims with a distinct prime base for every dimension */
export function haltonDistinct(n: number, dims: number): number[] {
  return primeBases(dims).map((base) => radicalInverse(n, base));
}

/** deterministic low-discrepancy stream of Halton points, distinct prime per dimension */
export function haltonStream(count: number, dims: number, start = 0): number[][] {
  if (!Number.isInteger(count) || count < 0) throw new Error("count must be a non-negative integer");
  return Array.from({ length: count }, (_, index) => haltonDistinct(start + index, dims));
}

/* ------------------------------------------------------------------ */
/* 3 · Seeded integer-only pseudo-random stream (SplitMix64)           */
/* ------------------------------------------------------------------ */

const MASK64 = (1n << 64n) - 1n;
const GOLDEN_GAMMA = 0x9e3779b97f4a7c15n; // SplitMix64's standard Weyl increment
const MIX_A = 0xbf58476d1ce4e5b9n;
const MIX_B = 0x94d049bb133111ebn;

/**
 * SplitMix64: a deterministic 64-bit integer stream. Whole-number constants
 * only (no trig, no irrational); the mix passes standard statistical tests and
 * is a common seeding stream for PCG/xoshiro. Same seed, same sequence.
 */
export function splitmix64(seed: bigint | number = 0n): () => bigint {
  let state = BigInt(seed) & MASK64;
  return () => {
    state = (state + GOLDEN_GAMMA) & MASK64;
    let z = state;
    z = ((z ^ (z >> 30n)) * MIX_A) & MASK64;
    z = ((z ^ (z >> 27n)) * MIX_B) & MASK64;
    return (z ^ (z >> 31n)) & MASK64;
  };
}

/** a uniform-looking fraction in [0, 1) from the seeded integer stream */
export function seededFractionStream(seed: bigint | number, count: number): number[] {
  if (!Number.isInteger(count) || count < 0) throw new Error("count must be a non-negative integer");
  const next = splitmix64(seed);
  return Array.from({ length: count }, () => Number(next() >> 11n) / 2 ** 53);
}
