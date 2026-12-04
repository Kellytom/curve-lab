/**
 * The 3-4-5 multiplier: one triangle, multiplied by the Gaussian integer `3 + 4i`.
 *
 * Multiplying `x + iy` by `p + qi` gives `(px − qy) + i(qx + py)`. That map turns the
 * plane by the angle whose cosine is `p/r` and sine is `q/r`, and stretches every length
 * by `r = √(p² + q²)`. The length is whole only when `p, q, r` is a Pythagorean triple,
 * and `3, 4, 5` is the smallest — so this is a real turn and a real five-fold stretch
 * with every coordinate still whole (state/DESIGN-int.md, "Rotations are Gaussian
 * rationals").
 *
 * The page is /matrix-rotate/; the clean description is state/SPEC-matrix-rotate-int.md.
 */

/** A point on the integer grid, `[x, y]`, with y positive up. */
export type Point = readonly [number, number];

/** The multiplier, written in `i` form. Its length is exactly 5. */
export const MULTIPLIER = { re: 3, im: 4 } as const;

/** The same map as a 2 by 2 matrix, read row by row. */
export const MATRIX = [
  [3, -4],
  [4, 3],
] as const;

/** The triangle the operator named. */
export const TRIANGLE: readonly Point[] = [
  [6, 0],
  [12, 0],
  [9, 4],
];

/** The image of `point` under multiplication by `3 + 4i`. */
export function apply(point: Point): Point {
  const [x, y] = point;
  return [MULTIPLIER.re * x - MULTIPLIER.im * y, MULTIPLIER.im * x + MULTIPLIER.re * y];
}

/** The image of a whole triangle, vertex by vertex. */
export function applyAll(points: readonly Point[]): Point[] {
  return points.map(apply);
}

/** `3·3 − (−4)·4`: the factor by which areas grow. */
export function determinant(): number {
  return MATRIX[0][0] * MATRIX[1][1] - MATRIX[0][1] * MATRIX[1][0];
}

/** `3² + 4²`: the squared factor by which lengths grow. */
export function modulusSquared(): number {
  return MULTIPLIER.re ** 2 + MULTIPLIER.im ** 2;
}

/** The length factor, which is the whole number 5. */
export function modulus(): number {
  return Math.sqrt(modulusSquared());
}

/**
 * The turn, as exact ratios. There is no decimal angle: `tan θ = 4/3` names the
 * 3-4-5 angle, and printing `53.13°` would be a rounded real pretending to be exact.
 */
export function turn(): {
  cos: { n: number; d: number };
  sin: { n: number; d: number };
  tan: { n: number; d: number };
} {
  return {
    cos: { n: MULTIPLIER.re, d: modulus() },
    sin: { n: MULTIPLIER.im, d: modulus() },
    tan: { n: MULTIPLIER.im, d: MULTIPLIER.re },
  };
}

/**
 * The inverse map, before the division by 25: `Mᵀ` applied to the image point.
 *
 * The determinant is 25, so the true inverse divides both coordinates by 25. The three
 * image points from the triangle happen to divide exactly, which is what lets the page
 * say "the round trip is whole for these points" and not for every point in the plane.
 */
export function unmultiplyScaled(point: Point): Point {
  const [x, y] = point;
  return [MULTIPLIER.re * x + MULTIPLIER.im * y, -MULTIPLIER.im * x + MULTIPLIER.re * y];
}

/** The square of the distance between two points, kept in integers. */
export function distanceSquared(a: Point, b: Point): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
}
