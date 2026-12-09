// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
/**
 * degree-n.ts — the maths in `quintic-geometry.ts`, with the 5 removed.
 *
 * `quintic-geometry.ts` hard-codes degree 5 in exactly three places: the
 * binomial row `BINOMIAL5`, the derivative row `[5, 20, 30, 20, 5]`, and the
 * loop bounds. Everything else in it (splitting, the cubic chain, end frames,
 * self-crossings) already works on an array of points and does not care how
 * many there are.
 *
 * So this file provides the three degree-dependent pieces for any degree n:
 * the binomial row, evaluation in the Bernstein basis, and the two derivatives.
 * It also provides the conversion to and from the power basis, because the
 * stored septic curves are power-basis coefficient rows (`speedX`, `speedY`)
 * while the lab is Bernstein control points.
 *
 * Nothing here touches the file system, and nothing uses complex numbers: every
 * value is a real coefficient pair.
 */

export type Point = [number, number];

/** Row n of Pascal's triangle: the binomial coefficients C(n, k), k = 0..n. */
export function pascalRow(degree: number): number[] {
  if (!Number.isInteger(degree) || degree < 0)
    throw new Error(`degree must be a whole number >= 0, got ${degree}`);
  const row = [1];
  for (let k = 1; k <= degree; k += 1) {
    // Binomials are whole numbers; the round removes float drift from the division.
    row.push(Math.round((row[k - 1] * (degree - k + 1)) / k));
  }
  return row;
}

/** Highest k whose coefficient is not ~zero, or 0 for the zero polynomial. */
export function degreeOf(terms: number[], tolerance = 1e-12): number {
  for (let k = terms.length - 1; k >= 1; k -= 1) {
    if (Math.abs(terms[k]) > tolerance) return k;
  }
  return 0;
}

/** B(t) of the control points, at any degree. `quinticAt` is this at degree 5. */
export function bernsteinAt(points: Point[], t: number, degree = points.length - 1): Point {
  const row = pascalRow(degree);
  const u = 1 - t;
  let x = 0;
  let y = 0;
  for (let i = 0; i <= degree; i += 1) {
    const w = row[i] * u ** (degree - i) * t ** i;
    x += w * points[i][0];
    y += w * points[i][1];
  }
  return [x, y];
}

/** B'(t): the Bernstein form of the n first differences, times n. */
export function bernsteinDerivative(points: Point[], t: number, degree = points.length - 1): Point {
  if (degree === 0) return [0, 0];
  const row = pascalRow(degree - 1);
  const u = 1 - t;
  let x = 0;
  let y = 0;
  for (let i = 0; i < degree; i += 1) {
    const w = row[i] * u ** (degree - 1 - i) * t ** i;
    x += w * degree * (points[i + 1][0] - points[i][0]);
    y += w * degree * (points[i + 1][1] - points[i][1]);
  }
  return [x, y];
}

/** B''(t): the Bernstein form of the n(n-1) second differences. */
export function bernsteinSecond(points: Point[], t: number, degree = points.length - 1): Point {
  if (degree < 2) return [0, 0];
  const row = pascalRow(degree - 2);
  const u = 1 - t;
  const scale = degree * (degree - 1);
  let x = 0;
  let y = 0;
  for (let i = 0; i < degree - 1; i += 1) {
    const w = row[i] * u ** (degree - 2 - i) * t ** i;
    x += w * scale * (points[i + 2][0] - 2 * points[i + 1][0] + points[i][0]);
    y += w * scale * (points[i + 2][1] - 2 * points[i + 1][1] + points[i][1]);
  }
  return [x, y];
}

/**
 * de Casteljau split at t: [the piece on [0,t], the piece on [t,1]], both exact,
 * both still degree n. `splitQuintic` is this at degree 5.
 */
export function splitBezier(points: Point[], t: number, degree = points.length - 1): [Point[], Point[]] {
  const left: Point[] = [points[0]];
  const right: Point[] = [points[degree]];
  let row: Point[] = points.slice();
  for (let depth = 0; depth < degree; depth += 1) {
    const next: Point[] = [];
    for (let i = 0; i < row.length - 1; i += 1) {
      next.push([
        row[i][0] + (row[i + 1][0] - row[i][0]) * t,
        row[i][1] + (row[i + 1][1] - row[i][1]) * t,
      ]);
    }
    row = next;
    left.push(row[0]);
    right.unshift(row[row.length - 1]);
  }
  return [left, right];
}

/**
 * Same curve, power basis: `coeffs[k]` multiplies t^k, k = 0..degree.
 * This is the shape the stored septic rows already use.
 */
export function powerFromBernstein(points: Point[], degree = points.length - 1): Point[] {
  const row = pascalRow(degree);
  const out: Point[] = Array.from({ length: degree + 1 }, () => [0, 0] as Point);
  for (let i = 0; i <= degree; i += 1) {
    for (let j = 0; i + j <= degree; j += 1) {
      // t^i from C(n,i); (−t)^j from the expansion of (1 − t)^(n − i).
      const weight = row[i] * pascalRow(degree - i)[j] * (j % 2 === 0 ? 1 : -1);
      out[i + j][0] += weight * points[i][0];
      out[i + j][1] += weight * points[i][1];
    }
  }
  return out;
}

/** The inverse of `powerFromBernstein`. */
export function bernsteinFromPower(coeffs: Point[], degree = coeffs.length - 1): Point[] {
  const row = pascalRow(degree);
  const out: Point[] = [];
  for (let i = 0; i <= degree; i += 1) {
    let x = 0;
    let y = 0;
    for (let k = 0; k <= i; k += 1) {
      const w = pascalRow(i)[k] / row[k];
      x += w * coeffs[k][0];
      y += w * coeffs[k][1];
    }
    out.push([x, y]);
  }
  return out;
}

/** Horner's rule on a power-basis pair; exact at integer t for integer rows. */
export function powerAt(coeffs: Point[], t: number): Point {
  let x = 0;
  let y = 0;
  for (let k = coeffs.length - 1; k >= 0; k -= 1) {
    x = x * t + coeffs[k][0];
    y = y * t + coeffs[k][1];
  }
  return [x, y];
}

/**
 * Split a coefficient row into its even and odd powers.
 *
 * `even[k]` multiplies t^(2k), `odd[k]` multiplies t^(2k+1). For a curve passed
 * in with the even powers of one axis and the odd powers of the other, the axis
 * whose row is even is exactly a polynomial of half the degree in u = t^2 — a
 * degree-7 septic gives a cubic in u. The other axis is `sqrt(u)` times a cubic,
 * so the pair is not a polynomial curve of degree 3; see the note in
 * `state/SC-HANDOFF-int.md`.
 */
export function paritySplit(terms: number[]): { even: number[]; odd: number[] } {
  const even: number[] = [];
  const odd: number[] = [];
  terms.forEach((value, k) => {
    if (k % 2 === 0) even.push(value);
    else odd.push(value);
  });
  return { even, odd };
}

/**
 * The same polynomial, expanded about the middle of the parameter interval:
 * `s = 2t - 1`, so s runs -1..1 as t runs 0..1.
 *
 * This is the substitution a symmetry needs. A Bezier whose control polygon is
 * its own mirror image is symmetric about t = 1/2, not about t = 0, so the
 * even/odd split of `paritySplit` only becomes meaningful after this shift.
 */
export function centredPower(terms: number[]): number[] {
  const degree = terms.length - 1;
  const out: number[] = Array.from({ length: degree + 1 }, () => 0);
  for (let k = 0; k <= degree; k += 1) {
    const scale = terms[k] / 2 ** k;
    const row = pascalRow(k);
    for (let j = 0; j <= k; j += 1) out[j] += scale * row[j];
  }
  return out;
}

/** The inverse of `centredPower`: powers of s back to powers of t. */
export function expandCentred(terms: number[]): number[] {
  const degree = terms.length - 1;
  const out: number[] = Array.from({ length: degree + 1 }, () => 0);
  for (let j = 0; j <= degree; j += 1) {
    const row = pascalRow(j);
    for (let k = 0; k <= j; k += 1) {
      // s^j = sum_k C(j,k) (2t)^k (-1)^(j-k)
      out[k] += terms[j] * row[k] * 2 ** k * ((j - k) % 2 === 0 ? 1 : -1);
    }
  }
  return out;
}

export type MirrorAxis = "x" | "y" | "diagonal" | "antidiagonal";

/** Reflect one point across an axis through the origin. */
export function reflectPoint(p: Point, axis: MirrorAxis): Point {
  const [x, y] = p;
  switch (axis) {
    case "x":
      return [x, -y];
    case "y":
      return [-x, y];
    case "diagonal":
      return [y, x];
    case "antidiagonal":
      return [-y, -x];
  }
}

/**
 * The control polygon of the mirrored curve: each point reflected, and the
 * order reversed, because a reflection reverses the direction of travel.
 */
export function reflectControl(points: Point[], axis: MirrorAxis): Point[] {
  return points.map((p) => reflectPoint(p, axis)).reverse();
}

/** True when the curve is its own mirror image across `axis`, to `tolerance`. */
export function isSymmetric(points: Point[], axis: MirrorAxis, tolerance = 1e-9): boolean {
  const mirrored = reflectControl(points, axis);
  return points.every(
    (p, i) => Math.abs(p[0] - mirrored[i][0]) <= tolerance && Math.abs(p[1] - mirrored[i][1]) <= tolerance,
  );
}
