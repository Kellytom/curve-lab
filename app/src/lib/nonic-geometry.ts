/**
 * nonic-geometry.ts — the degree-9 maths, in one place.
 *
 * Four scripts now use the same six operations (evaluate, split, sub-curve,
 * four-station cubic, cubic chain, end frame). Keeping a copy in each script is
 * how two definitions of one number drift apart, so they live here and nowhere
 * else.
 *
 * Nothing in this file touches the file system or inkex: it is pure geometry.
 */

export type Point = [number, number];

/** Degree 9: the span of ten points. */
export const DEGREE = 9;

export const BINOMIAL9 = [1, 9, 36, 84, 126, 126, 84, 36, 9, 1];

/** B(t) of the ten control points. */
export function nonicAt(points: Point[], t: number): Point {
  const u = 1 - t;
  let x = 0;
  let y = 0;
  for (let i = 0; i < 10; i += 1) {
    const w = BINOMIAL9[i] * u ** (9 - i) * t ** i;
    x += w * points[i][0];
    y += w * points[i][1];
  }
  return [x, y];
}

/** de Casteljau split at t: [the piece on [0,t], the piece on [t,1]], both exact. */
export function splitNonic(points: Point[], t: number): [Point[], Point[]] {
  const left: Point[] = [];
  const right: Point[] = [];
  let row = points;
  for (let depth = 0; depth < 10; depth += 1) {
    left.push(row[0]);
    right.unshift(row[row.length - 1]);
    const next: Point[] = [];
    for (let i = 0; i < row.length - 1; i += 1) {
      next.push([row[i][0] + (row[i + 1][0] - row[i][0]) * t, row[i][1] + (row[i + 1][1] - row[i][1]) * t]);
    }
    row = next;
  }
  return [left, right];
}

/** The exact sub-nonic over [t0, t1]. */
export function subNonic(points: Point[], t0: number, t1: number): Point[] {
  const [, afterStart] = splitNonic(points, t0);
  const [middle] = splitNonic(afterStart, (t1 - t0) / (1 - t0));
  return middle;
}

/**
 * The cubic through a quintic's values at u = 0, 1/3, 2/3, 1.
 * The inverse of the Bézier-at-those-stations map; error is O(h^5) per span.
 */
export function cubicThrough(f: (u: number) => Point): Point[] {
  const values = [0, 1 / 3, 2 / 3, 1].map(f);
  const m = [
    [1, 0, 0, 0],
    [-5 / 6, 3, -3 / 2, 1 / 3],
    [1 / 3, -3 / 2, 3, -5 / 6],
    [0, 0, 0, 1],
  ];
  return m.map((row) => {
    let x = 0;
    let y = 0;
    row.forEach((w, j) => {
      x += w * values[j][0];
      y += w * values[j][1];
    });
    return [x, y] as Point;
  });
}

/** The whole quintic as `spans` cubics, each exact at four stations. */
export function cubicChain(points: Point[], spans: number): Point[][] {
  const out: Point[][] = [];
  for (let s = 0; s < spans; s += 1) {
    const piece = subNonic(points, s / spans, (s + 1) / spans);
    out.push(cubicThrough((u) => nonicAt(piece, u)));
  }
  return out;
}

/** Worst distance between the cubic chain and the true quintic, in grid units. */
export function chainError(points: Point[], spans: number, samples = 200): number {
  const chain = cubicChain(points, spans);
  let worst = 0;
  for (let k = 0; k <= samples; k += 1) {
    const t = k / samples;
    const truth = nonicAt(points, t);
    const s = Math.min(spans - 1, Math.floor(t * spans));
    const u = t * spans - s;
    const c = chain[s];
    const v = 1 - u;
    let x = 0;
    let y = 0;
    for (let i = 0; i < 4; i += 1) {
      const w = [1, 3, 3, 1][i] * v ** (3 - i) * u ** i;
      x += w * c[i][0];
      y += w * c[i][1];
    }
    worst = Math.max(worst, Math.hypot(x - truth[0], y - truth[1]));
  }
  return worst;
}

/** SVG path data for the cubic chain, using the caller's point formatter. */
export function chainPathData(points: Point[], spans: number, plot: (p: Point) => string): string {
  const chain = cubicChain(points, spans);
  return chain
    .map((c, i) => `${i === 0 ? `M ${plot(c[0])} ` : ""}C ${plot(c[1])} ${plot(c[2])} ${plot(c[3])}`)
    .join(" ");
}

export type EndFrame = {
  p: Point;
  /** un-normalised forward derivative: P1 - P0 at the start, P5 - P4 at the end */
  tangent: Point;
  /** signed curvature, 1/grid, positive turning left along the parameter */
  kappa: number;
  /** d(kappa)/ds, 1/grid^2 */
  rate: number;
};

const cross2 = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
const dot2 = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];

/**
 * The end frame of a span, measured from its six points.
 * Reversing the control points gives the other end the same formula, but the
 * reversed walk has the opposite signed curvature, so the sign is flipped back:
 * both ends are reported along the forward parameter.
 */
export function endFrame(pointsIn: Point[], atEnd: boolean): EndFrame {
  const p = atEnd ? [...pointsIn].reverse() : pointsIn;
  const d1: Point = [5 * (p[1][0] - p[0][0]), 5 * (p[1][1] - p[0][1])];
  const d2: Point = [20 * (p[2][0] - 2 * p[1][0] + p[0][0]), 20 * (p[2][1] - 2 * p[1][1] + p[0][1])];
  const d3: Point = [
    60 * (p[3][0] - 3 * p[2][0] + 3 * p[1][0] - p[0][0]),
    60 * (p[3][1] - 3 * p[2][1] + 3 * p[1][1] - p[0][1]),
  ];
  const n = Math.hypot(d1[0], d1[1]);
  const sign = atEnd ? -1 : 1;
  const forward: Point = atEnd
    ? [pointsIn[5][0] - pointsIn[4][0], pointsIn[5][1] - pointsIn[4][1]]
    : [pointsIn[1][0] - pointsIn[0][0], pointsIn[1][1] - pointsIn[0][1]];
  return {
    p: p[0],
    tangent: forward,
    kappa: sign * (cross2(d1, d2) / n ** 3),
    rate: sign * (cross2(d1, d3) / n ** 4 - (3 * cross2(d1, d2) * dot2(d1, d2)) / n ** 6),
  };
}

/** How many times the drawn curve crosses itself, by a sampled polyline count. */
export function selfCrossings(points: Point[], samples = 240): number {
  const pts = Array.from({ length: samples + 1 }, (_, k) => nonicAt(points, k / samples));
  let count = 0;
  const orient = (a: Point, b: Point, c: Point) =>
    Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let i = 0; i < pts.length - 1; i += 1) {
    for (let j = i + 2; j < pts.length - 1; j += 1) {
      if (i === 0 && j === pts.length - 2) continue;
      const a = pts[i];
      const b = pts[i + 1];
      const c = pts[j];
      const d = pts[j + 1];
      if (orient(a, b, c) !== orient(a, b, d) && orient(c, d, a) !== orient(c, d, b)) count += 1;
    }
  }
  return count;
}

/** B'(t) of the six control points, analytic. */
export function quinticDerivative(points: Point[], t: number): Point {
  const u = 1 - t;
  const w = [5 * u ** 4, 20 * u ** 3 * t, 30 * u ** 2 * t * t, 20 * u * t ** 3, 5 * t ** 4];
  const d: Point[] = [
    [points[1][0] - points[0][0], points[1][1] - points[0][1]],
    [points[2][0] - points[1][0], points[2][1] - points[1][1]],
    [points[3][0] - points[2][0], points[3][1] - points[2][1]],
    [points[4][0] - points[3][0], points[4][1] - points[3][1]],
    [points[5][0] - points[4][0], points[5][1] - points[4][1]],
  ];
  let x = 0;
  let y = 0;
  for (let i = 0; i < 5; i += 1) {
    x += w[i] * d[i][0];
    y += w[i] * d[i][1];
  }
  return [x, y];
}

/**
 * A cubic chain whose joins are G1: each span is the Hermite cubic with the
 * quintic's own first derivative at both ends.
 *
 * `cubicChain` interpolates four stations, so its neighbours meet at a shared
 * point with *different* tangents — a kink the sandbox must not draw. This
 * chain keeps the tangents; the cost is a slightly larger miss (measured in the
 * sandbox tests), and the joins are then exactly G1.
 */
export function hermiteChain(points: Point[], spans: number): Point[][] {
  const out: Point[][] = [];
  for (let s = 0; s < spans; s += 1) {
    const piece = subNonic(points, s / spans, (s + 1) / spans);
    const a = piece[0];
    const b = piece[5];
    const da = quinticDerivative(piece, 0);
    const db = quinticDerivative(piece, 1);
    out.push([a, [a[0] + da[0] / 3, a[1] + da[1] / 3], [b[0] - db[0] / 3, b[1] - db[1] / 3], b]);
  }
  return out;
}

export function cubicDerivative(c: Point[], t: number): Point {
  const u = 1 - t;
  const w = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t];
  return [
    w.reduce((s, weight, i) => s + weight * c[i][0], 0),
    w.reduce((s, weight, i) => s + weight * c[i][1], 0),
  ];
}

export function cubicSecondDerivative(c: Point[], t: number): Point {
  const u = 1 - t;
  const w = [6 * u, -12 * u + 6 * t, 6 * u - 12 * t, 6 * t];
  return [
    w.reduce((s, weight, i) => s + weight * c[i][0], 0),
    w.reduce((s, weight, i) => s + weight * c[i][1], 0),
  ];
}

/** Signed curvature of a cubic at t (positive when turning counter-clockwise). */
export function cubicCurvature(c: Point[], t: number): number {
  const d = cubicDerivative(c, t);
  const dd = cubicSecondDerivative(c, t);
  const speed = Math.hypot(d[0], d[1]);
  return (d[0] * dd[1] - d[1] * dd[0]) / speed ** 3;
}

/** d(curvature)/d(arc length) at t, by a central difference on t. */
export function cubicCurvatureRate(c: Point[], t: number): number {
  const h = 1e-6;
  const hi = Math.min(1, t + h);
  const lo = Math.max(0, t - h);
  const speed = Math.hypot(...cubicDerivative(c, t));
  return (cubicCurvature(c, hi) - cubicCurvature(c, lo)) / (hi - lo) / speed;
}

export type JoinReport = {
  index: number;
  /** Angle between the incoming and outgoing end tangents, in degrees. */
  angleDeg: number;
  /** Curvature jump across the join (same orientation), 1/unit. */
  dKappa: number;
  /** Curvature-rate jump, 1/unit². */
  dRate: number;
};

/**
 * How continuous each interior join of a cubic chain is.
 *
 * G1 needs `angleDeg = 0`; G2 needs `dKappa = 0` as well; G3 needs `dRate = 0`
 * too. Two cubics can only reach G3 by leaving the quintic (measured: the G3
 * solve puts a 2-span parabola 16 px off its own curve), so the sandbox reports
 * the G1/G2 numbers it actually has instead of claiming G3.
 */
export function joinReport(chain: Point[][]): JoinReport[] {
  const out: JoinReport[] = [];
  for (let i = 0; i < chain.length - 1; i += 1) {
    const left = chain[i];
    const right = chain[i + 1];
    const inTangent = [left[3][0] - left[2][0], left[3][1] - left[2][1]];
    const outTangent = [right[1][0] - right[0][0], right[1][1] - right[0][1]];
    const dot = inTangent[0] * outTangent[0] + inTangent[1] * outTangent[1];
    const cross = inTangent[0] * outTangent[1] - inTangent[1] * outTangent[0];
    const angle = Math.abs((Math.atan2(cross, dot) * 180) / Math.PI);
    out.push({
      index: i,
      angleDeg: angle > 180 ? 360 - angle : angle,
      dKappa: cubicCurvature(left, 1) - cubicCurvature(right, 0),
      dRate: cubicCurvatureRate(left, 1) - cubicCurvatureRate(right, 0),
    });
  }
  return out;
}

/** Worst distance between a given chain and the quintic, in the same units. */
export function chainErrorOf(chain: Point[][], points: Point[], samples = 200): number {
  const spans = chain.length;
  let worst = 0;
  for (let k = 0; k <= samples; k += 1) {
    const t = k / samples;
    const truth = nonicAt(points, t);
    const s = Math.min(spans - 1, Math.floor(t * spans));
    const u = t * spans - s;
    const c = chain[s];
    const v = 1 - u;
    const x = [1, 3, 3, 1].reduce((sum, w, i) => sum + w * v ** (3 - i) * u ** i * c[i][0], 0);
    const y = [1, 3, 3, 1].reduce((sum, w, i) => sum + w * v ** (3 - i) * u ** i * c[i][1], 0);
    worst = Math.max(worst, Math.hypot(x - truth[0], y - truth[1]));
  }
  return worst;
}

export type G3Pair = {
  chain: Point[][];
  /** |Δκ| + |dκ/ds| left at the join after the solve. */
  residual: number;
  /** How far the pair moved off the quintic, same units as the points. */
  error: number;
};

function solveTwoByTwo(m: number[][], r: number[]): [number, number] {
  const a = m.map((row) => row.slice());
  const b = r.slice();
  for (let col = 0; col < 2; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < 2; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const d = a[col][col];
    for (let j = col; j < 2; j += 1) a[col][j] /= d;
    b[col] /= d;
    for (let row = 0; row < 2; row += 1) {
      if (row === col) continue;
      const f = a[row][col];
      for (let j = col; j < 2; j += 1) a[row][j] -= f * a[col][j];
      b[row] -= f * b[col];
    }
  }
  return [b[0], b[1]];
}

/**
 * A two-cubic pair whose middle join is G3: curvature and curvature rate match.
 *
 * The solve moves the two handles at the join (Newton on |Δκ| + |Δκ′|). It is
 * exact algebraically, but a cubic's third derivative is constant on each side,
 * so the pair usually leaves the curve — 0 px on a degree-elevated cubic,
 * 0.44 px on the rise, 150 thousand px on the s-curve. The cost is returned, not
 * hidden; the caller decides whether to draw it. `null` when the solve fails to
 * converge or the pair moves further than `limit`.
 */
export function g3JoinPair(points: Point[], limit = 1000): G3Pair | null {
  const mid = nonicAt(points, 0.5);
  const d0 = quinticDerivative(points, 0);
  const d5 = quinticDerivative(points, 1);
  const dj = quinticDerivative(points, 0.5);
  const n0 = Math.hypot(d0[0], d0[1]);
  const n5 = Math.hypot(d5[0], d5[1]);
  const nj = Math.hypot(dj[0], dj[1]);
  if (!(n0 > 0) || !(n5 > 0) || !(nj > 0)) return null;
  const t0: Point = [d0[0] / n0, d0[1] / n0];
  const t5: Point = [d5[0] / n5, d5[1] / n5];
  const tj: Point = [dj[0] / nj, dj[1] / nj];
  // each cubic's parameter spans half the quintic's interval
  const h0 = n0 / 6;
  const h5 = n5 / 6;
  const left = (hL: number): Point[] => [
    points[0],
    [points[0][0] + t0[0] * h0, points[0][1] + t0[1] * h0],
    [mid[0] - tj[0] * hL, mid[1] - tj[1] * hL],
    mid,
  ];
  const right = (hR: number): Point[] => [
    mid,
    [mid[0] + tj[0] * hR, mid[1] + tj[1] * hR],
    [points[5][0] - t5[0] * h5, points[5][1] - t5[1] * h5],
    points[5],
  ];
  const f = (hL: number, hR: number): [number, number] => [
    cubicCurvature(left(hL), 1) - cubicCurvature(right(hR), 0),
    cubicCurvatureRate(left(hL), 1) - cubicCurvatureRate(right(hR), 0),
  ];

  let hL = nj / 6;
  let hR = hL;
  let best = { hL, hR, norm: Number.POSITIVE_INFINITY };
  for (let step = 0; step < 40; step += 1) {
    const here = f(hL, hR);
    const norm = Math.abs(here[0]) + Math.abs(here[1]);
    if (norm < best.norm) best = { hL, hR, norm };
    if (norm < 1e-12) break;
    const e1 = hL * 1e-4 + 1e-9;
    const e2 = hR * 1e-4 + 1e-9;
    const fl = f(hL + e1, hR);
    const fr = f(hL, hR + e2);
    const jac = [
      [(fl[0] - here[0]) / e1, (fr[0] - here[0]) / e2],
      [(fl[1] - here[1]) / e1, (fr[1] - here[1]) / e2],
    ];
    const [dl, dr] = solveTwoByTwo(jac, [-here[0], -here[1]]);
    const scale = Math.max(Math.abs(dl) / (hL || 1), Math.abs(dr) / (hR || 1));
    const damp = scale > 0.5 ? 0.5 / scale : 1;
    hL = Math.max(1e-6, hL + dl * damp);
    hR = Math.max(1e-6, hR + dr * damp);
    if (!Number.isFinite(hL) || !Number.isFinite(hR)) return null;
  }
  if (!Number.isFinite(best.norm)) return null;
  const chain = [left(best.hL), right(best.hR)];
  const error = chainErrorOf(chain, points);
  if (!Number.isFinite(error) || error > limit) return null;
  return { chain, residual: best.norm, error };
}

/** Exact degree elevation: the same curve written with more control points. */
export function elevate(points: Point[], from: number, to: number): Point[] {
  const binomial = (n: number, k: number): number => {
    if (k < 0 || k > n) return 0;
    let out = 1;
    for (let i = 0; i < k; i += 1) out = (out * (n - i)) / (i + 1);
    return out;
  };
  const out: Point[] = [];
  for (let i = 0; i <= to; i += 1) {
    let x = 0;
    let y = 0;
    for (let j = Math.max(0, i - (to - from)); j <= Math.min(from, i); j += 1) {
      const weight = (binomial(from, j) * binomial(to - from, i - j)) / binomial(to, i);
      x += weight * points[j][0];
      y += weight * points[j][1];
    }
    out.push([x, y]);
  }
  return out;
}
