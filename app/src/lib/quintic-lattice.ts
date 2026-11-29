/**
 * The exact lattice arithmetic of a quintic span: where it hits integer points,
 * how to chain spans with C3 continuity using only integers, and how to step
 * along it with no multiplication.
 *
 * The facts this file encodes:
 *
 *   B(p/q) = (1/q^5) * sum C(5,i) p^i (q-p)^(5-i) P_i
 *
 * so the hit at t = p/q is an integer point iff that sum is 0 mod q^5 for x and
 * for y. The coefficients' gcd is 1, so the control sets that hit form a
 * sublattice of index q^10: exactly one in q^10 integer curves hits there.
 *
 * A C3 join needs no division at all: Q0..Q3 are integer combinations of the
 * previous span's last four points.
 *
 * Stepping by N equal steps is pure addition once the six starting differences
 * are known (the fifth difference of a quintic is constant).
 */
import type { Point } from "./quintic-lab.ts";

const BINOMIAL = [1, 5, 10, 10, 5, 1];

export type LatticeHit = {
  /** t as a fraction p/q. */
  t: [number, number];
  /** The point as numerator/denominator pairs, before any reduction. */
  fractions: [[bigint, bigint], [bigint, bigint]];
  /** True when both numerators divide exactly by q^5. */
  exact: boolean;
  /** One in `index` integer curves hits at this t. */
  index: bigint;
};

const gcdBig = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcdBig(b, a % b));

function pow(base: number, exponent: number): bigint {
  let out = 1n;
  for (let i = 0; i < exponent; i += 1) out *= BigInt(base);
  return out;
}

/** Does the curve pass through an integer point at t = p/q, and if so where? */
export function latticeHit(points: Point[], p: number, q: number): LatticeHit {
  if (!Number.isInteger(p) || !Number.isInteger(q) || q <= 0) {
    throw new Error("t must be p/q with integers p and q > 0");
  }
  const g = Number(gcdBig(BigInt(p), BigInt(q)));
  p /= g;
  q /= g;
  const modulus = pow(q, 5);
  const sums = [0n, 0n];
  for (let i = 0; i < 6; i += 1) {
    const weight = BigInt(BINOMIAL[i]) * BigInt(p) ** BigInt(i) * BigInt(q - p) ** BigInt(5 - i);
    sums[0] += weight * BigInt(points[i][0]);
    sums[1] += weight * BigInt(points[i][1]);
  }
  const exact = sums[0] % modulus === 0n && sums[1] % modulus === 0n;
  return {
    t: [p, q],
    fractions: [
      [sums[0], modulus],
      [sums[1], modulus],
    ],
    exact,
    index: modulus * modulus,
  };
}

/**
 * The next span of a C3 chain: the first four points are fixed by the join,
 * the last two are free. No division, no square root, so integers stay integers.
 */
export function c3Continue(piece: Point[], free4: Point, free5: Point): Point[] {
  const [p0, p1, p2, p3, p4, p5] = piece;
  return [
    p5,
    [2 * p5[0] - p4[0], 2 * p5[1] - p4[1]],
    [p3[0] - 4 * p4[0] + 4 * p5[0], p3[1] - 4 * p4[1] + 4 * p5[1]],
    [
      -p2[0] + 6 * p3[0] - 12 * p4[0] + 8 * p5[0],
      -p2[1] + 6 * p3[1] - 12 * p4[1] + 8 * p5[1],
    ],
    free4,
    free5,
  ];
}

export type IntegerStepping = {
  /** How many equal steps. */
  steps: number;
  /** The values at k = 0, 1, ..., N as fractions over the denominator. */
  denominator: bigint;
  points: [bigint, bigint][];
  /** True when every step is an integer point. */
  exact: boolean;
  /** The six forward differences, in the same unit, when exact. */
  differences: [bigint, bigint][] | null;
};

/**
 * Step along a quintic in N equal steps, exactly. The values are over the
 * common denominator N^5; when every one divides (a scale of N^5 on the control
 * points guarantees it), the six starting differences are returned and the walk
 * is pure addition.
 */
export function integerSteps(points: Point[], steps: number): IntegerStepping {
  const n = BigInt(steps);
  const denominator = pow(steps, 5);
  const values: [bigint, bigint][] = [];
  for (let k = 0; k <= steps; k += 1) {
    let x = 0n;
    let y = 0n;
    for (let i = 0; i < 6; i += 1) {
      const w =
        BigInt(BINOMIAL[i]) *
        BigInt(k) ** BigInt(i) *
        (n - BigInt(k)) ** BigInt(5 - i);
      x += w * BigInt(points[i][0]);
      y += w * BigInt(points[i][1]);
    }
    values.push([x, y]);
  }
  const exact = values.every(([x, y]) => x % denominator === 0n && y % denominator === 0n);
  let differences: [bigint, bigint][] | null = null;
  if (exact) {
    let row = values.map(([x, y]) => [x / denominator, y / denominator] as [bigint, bigint]);
    differences = [row[0]];
    while (row.length > 1 && differences.length < 6) {
      row = row.slice(1).map((v, i) => [v[0] - row[i][0], v[1] - row[i][1]] as [bigint, bigint]);
      differences.push(row[0]);
    }
  }
  return { steps, denominator, points: values, exact, differences };
}
