/**
 * The nonic sandbox's maths: reduce a drawn stroke to ten points, and give the
 * curve a width that thins at the ends and swells in the middle.
 *
 * The geometry of a quintic span (evaluation, sub-curves, the cubic chain, the
 * end frames, self-crossings) lives in `scripts/lib/quintic-geometry.ts` and is
 * re-exported here unchanged — one implementation for the sheet, the Inkscape
 * extension's fixture and this page. What is added is the part the page needs:
 *
 *   - reducing a polyline stroke to ten points (even points, or a least-squares
 *     fit with parameter correction),
 *   - the fullness blend (the same formula the Inkscape dialog uses),
 *   - a width profile and the modulated offset outline: thin at the ends,
 *     thicker in the middle, or the reverse.
 *
 * Coordinates are **y up**, like the shared record; the page flips once at the
 * point of drawing (`toPage`).
 */

import { nonicAt, selfCrossings, cubicChain, chainError, subNonic, type Point } from "./nonic-geometry.ts";

export type { Point };
export {
  nonicAt,
  selfCrossings,
  cubicChain,
  chainError,
  chainErrorOf,
  elevate,
  hermiteChain,
  joinReport,
  g3JoinPair,
} from "./nonic-geometry.ts";

export const DEGREE = 9;
export const COUNT = 10;

function binomials(n: number): number[] {
  const out: number[] = [1];
  for (let i = 1; i <= n; i += 1) out.push((out[i - 1] * (n - i + 1)) / i);
  return out;
}
const BINOMIAL = binomials(DEGREE);
const DERIVATIVE_BINOMIAL = binomials(DEGREE - 1);
const SECOND_BINOMIAL = binomials(DEGREE - 2);

/** A width profile along t: `ends` at t = 0 and 1, `middle` at `peak`. */
export type WidthProfile = {
  ends: number;
  middle: number;
  peak: number; // 0..1, where the swell sits
  power: number; // 1 is a soft swell, 4 is a pointed leaf
};

export const DEFAULT_PROFILE: WidthProfile = { ends: 1, middle: 14, peak: 0.5, power: 1 };

/** One y flip, here: the model is y up, an SVG page is y down. */
export function toPage(p: Point): Point {
  return [p[0], -p[1]];
}

// ---------------------------------------------------------------------------
// the quintic and its derivatives
// ---------------------------------------------------------------------------

export function derivative(points: Point[], t: number): Point {
  const v = 1 - t;
  let x = 0;
  let y = 0;
  for (let i = 0; i < DEGREE; i += 1) {
    const w = DEGREE * DERIVATIVE_BINOMIAL[i] * v ** (DEGREE - 1 - i) * t ** i;
    x += w * (points[i + 1][0] - points[i][0]);
    y += w * (points[i + 1][1] - points[i][1]);
  }
  return [x, y];
}

export function secondDerivative(points: Point[], t: number): Point {
  const v = 1 - t;
  let x = 0;
  let y = 0;
  for (let i = 0; i < DEGREE - 1; i += 1) {
    const w = DEGREE * (DEGREE - 1) * SECOND_BINOMIAL[i] * v ** (DEGREE - 2 - i) * t ** i;
    x += w * (points[i + 2][0] - 2 * points[i + 1][0] + points[i][0]);
    y += w * (points[i + 2][1] - 2 * points[i + 1][1] + points[i][1]);
  }
  return [x, y];
}

/** Signed curvature, 1/unit; positive turns left along increasing t. */
export function curvature(points: Point[], t: number): number {
  const d = derivative(points, t);
  const dd = secondDerivative(points, t);
  const speed = Math.hypot(d[0], d[1]);
  if (speed === 0) return 0;
  return (d[0] * dd[1] - d[1] * dd[0]) / speed ** 3;
}

/** The unit normal, pointing left of travel. */
export function normal(points: Point[], t: number): Point {
  const d = derivative(points, t);
  const speed = Math.hypot(d[0], d[1]) || 1;
  return [-d[1] / speed, d[0] / speed];
}

/** Distance from a point to the quintic, in px. Coarse scan, then golden section. */
export function distanceToQuintic(p: Point, points: Point[], coarse = 64, refine = 24): number {
  const sq = (u: number) => {
    const q = nonicAt(points, u);
    return (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
  };
  let best = sq(0);
  let bestU = 0;
  for (let k = 1; k <= coarse; k += 1) {
    const value = sq(k / coarse);
    if (value < best) {
      best = value;
      bestU = k / coarse;
    }
  }
  let lo = Math.max(0, bestU - 1 / coarse);
  let hi = Math.min(1, bestU + 1 / coarse);
  const phi = 0.6180339887498949;
  for (let i = 0; i < refine; i += 1) {
    const a = hi - (hi - lo) * phi;
    const b = lo + (hi - lo) * phi;
    if (sq(a) < sq(b)) hi = b;
    else lo = a;
  }
  const q = nonicAt(points, (lo + hi) / 2);
  return Math.hypot(q[0] - p[0], q[1] - p[1]);
}

// ---------------------------------------------------------------------------
// reducing a drawn stroke to six points
// ---------------------------------------------------------------------------

/** Points at even arc length along a drawn polyline, ends included. */
export function resamplePolyline(stroke: Point[], count: number): Point[] {
  if (stroke.length < 2) return [stroke[0] ?? [0, 0]];
  const lengths: number[] = [0];
  for (let i = 1; i < stroke.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]));
  }
  const total = lengths[lengths.length - 1];
  if (total === 0) return [stroke[0]];
  const out: Point[] = [];
  let cursor = 0;
  for (let k = 0; k <= count; k += 1) {
    const target = (total * k) / count;
    while (cursor < lengths.length - 2 && lengths[cursor + 1] < target) cursor += 1;
    const span = lengths[cursor + 1] - lengths[cursor] || 1;
    const f = Math.min(1, Math.max(0, (target - lengths[cursor]) / span));
    out.push([
      stroke[cursor][0] + (stroke[cursor + 1][0] - stroke[cursor][0]) * f,
      stroke[cursor][1] + (stroke[cursor + 1][1] - stroke[cursor][1]) * f,
    ]);
  }
  return out;
}

/** Ten points, evenly spaced through a chunk that is already even by arc length. */
export function evenPoints(chunk: Point[]): Point[] {
  const out: Point[] = [];
  const last = chunk.length - 1;
  for (let i = 0; i <= DEGREE; i += 1) {
    const pos = (i / DEGREE) * last;
    const lo = Math.min(last, Math.floor(pos));
    const hi = Math.min(last, lo + 1);
    const f = pos - lo;
    out.push([
      chunk[lo][0] + (chunk[hi][0] - chunk[lo][0]) * f,
      chunk[lo][1] + (chunk[hi][1] - chunk[lo][1]) * f,
    ]);
  }
  return out;
}

/** Solve M P = Q for the ten control points P, exactly through ten samples. */
export function solveThroughSamples(samples: Point[]): Point[] {
  const n = COUNT;
  const m: number[][] = [];
  for (let k = 0; k < n; k += 1) {
    const t = k / DEGREE;
    const row: number[] = [];
    for (let i = 0; i < n; i += 1) row.push(BINOMIAL[i] * (1 - t) ** (DEGREE - i) * t ** i);
    row.push(samples[k][0], samples[k][1]);
    m.push(row);
  }
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    const pv = m[col][col];
    if (Math.abs(pv) < 1e-12) {
      // coincident samples have no unique quintic: say so instead of returning
      // a curve that pretends to pass through them
      throw new Error("the ten points do not define a unique nonic (they are coincident)");
    }
    m[col] = m[col].map((v) => v / pv);
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const f = m[r][col];
      if (f) m[r] = m[r].map((v, j) => v - f * m[col][j]);
    }
  }
  return m.map((row) => [row[n], row[n + 1]] as Point);
}

/**
 * Least squares with Piegl & Tiller's parameter correction: the samples move
 * onto their nearest points, then the fit repeats. Ends pinned.
 */
export function fitLeastSquares(points: Point[], passes = 3): Point[] {
  const m = points.length;
  let ts = Array.from({ length: m }, (_, i) => i / (m - 1));
  const fit = (): Point[] => {
    const inner = COUNT - 2;
    const indices = Array.from({ length: inner }, (_, i) => i + 1);
    const basis = ts.map((t) => indices.map((i) => BINOMIAL[i] * (1 - t) ** (DEGREE - i) * t ** i));
    const p0 = points[0];
    const pEnd = points[m - 1];
    const normal: number[][] = [];
    for (let i = 0; i < inner; i += 1) {
      normal.push([]);
      for (let j = 0; j < inner; j += 1) {
        let sum = 0;
        for (let k = 0; k < m; k += 1) sum += basis[k][i] * basis[k][j];
        normal[i].push(sum);
      }
    }
    const axis = (a: 0 | 1): number[] => {
      const rhs: number[] = [];
      for (let i = 0; i < inner; i += 1) {
        let sum = 0;
        for (let k = 0; k < m; k += 1) {
          const t = ts[k];
          const known = (1 - t) ** DEGREE * p0[a] + t ** DEGREE * pEnd[a];
          sum += basis[k][i] * (points[k][a] - known);
        }
        rhs.push(sum);
      }
      const mm = normal.map((row, i) => [...row, rhs[i]]);
      for (let c = 0; c < inner; c += 1) {
        let pivot = c;
        for (let r = c + 1; r < inner; r += 1) if (Math.abs(mm[r][c]) > Math.abs(mm[pivot][c])) pivot = r;
        [mm[c], mm[pivot]] = [mm[pivot], mm[c]];
        const pv = mm[c][c] || 1e-12;
        mm[c] = mm[c].map((v) => v / pv);
        for (let r = 0; r < inner; r += 1) {
          if (r === c) continue;
          const f = mm[r][c];
          if (f) mm[r] = mm[r].map((v, j) => v - f * mm[c][j]);
        }
      }
      return mm.map((row) => row[inner]);
    };
    const x = axis(0);
    const y = axis(1);
    return [p0, ...x.map((v, i) => [v, y[i]] as Point), pEnd];
  };
  let control = fit();
  for (let pass = 0; pass < passes; pass += 1) {
    for (let k = 1; k < m - 1; k += 1) {
      const c = nonicAt(control, ts[k]);
      const d = derivative(control, ts[k]);
      const dd = secondDerivative(control, ts[k]);
      const delta: Point = [points[k][0] - c[0], points[k][1] - c[1]];
      const den = d[0] * d[0] + d[1] * d[1] + delta[0] * dd[0] + delta[1] * dd[1];
      if (Math.abs(den) < 1e-12) continue;
      const step = (delta[0] * d[0] + delta[1] * d[1]) / den;
      ts[k] = Math.min(ts[k + 1] - 1e-9, Math.max(ts[k - 1] + 1e-9, ts[k] + step));
    }
    control = fit();
  }
  return control;
}

const chord = (p0: Point, pEnd: Point, i: number): Point => [
  (1 - i / DEGREE) * p0[0] + (i / DEGREE) * pEnd[0],
  (1 - i / DEGREE) * p0[1] + (i / DEGREE) * pEnd[1],
];

/** The extension's one slider: P_i = (1 - α) L_i + α G_i, ends fixed. */
export function blendFullness(guide: Point[], alpha: number): Point[] {
  // The blend is defined for any real alpha; the guard only keeps the slider's
  // declared range from being exceeded by a stray value. Above 1 is past the
  // guide, below 0 is mirrored through the chord.
  const a = Math.min(100, Math.max(-100, alpha));
  const p0 = guide[0];
  const p5 = guide[DEGREE];
  return guide.map((g, i) => {
    if (i === 0 || i === DEGREE) return g;
    const l = chord(p0, p5, i);
    return [l[0] + (g[0] - l[0]) * a, l[1] + (g[1] - l[1]) * a] as Point;
  });
}

export type ReduceOptions = {
  mode: "even" | "lsq";
  spans: number;
  fullness: number;
  tolerance: number;
  perSpan?: number;
};

export type ReducedSpan = {
  control: Point[];
  cubics: number;
  chainMiss: number;
  strokeMiss: number;
};

/** Reduce a stroke to `spans` quintics and say how far each is from the stroke. */
export function reduceStroke(stroke: Point[], options: ReduceOptions): ReducedSpan[] {
  const spans = Math.max(1, Math.floor(options.spans));
  const perSpan = options.perSpan ?? 48;
  const samples = resamplePolyline(stroke, perSpan * spans);
  const out: ReducedSpan[] = [];
  for (let s = 0; s < spans; s += 1) {
    const start = s * perSpan;
    const chunk = samples.slice(start, start + perSpan + 1);
    if (chunk.length < COUNT) continue;
    const guide = options.mode === "lsq" ? fitLeastSquares(chunk) : solveThroughSamples(evenPoints(chunk));
    const control = blendFullness(guide, options.fullness);
    let cubics = 2;
    while (cubics < 32 && chainError(control, cubics) > options.tolerance) cubics *= 2;
    out.push({
      control,
      cubics,
      chainMiss: chainError(control, cubics),
      strokeMiss: Math.max(...chunk.map((p) => distanceToQuintic(p, control))),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// the modulated offset: thin at the ends, thicker in the middle
// ---------------------------------------------------------------------------

/** How wide the stroke is at t. Zero-ish at both ends, `middle` at `peak`. */
export function widthAt(t: number, profile: WidthProfile): number {
  const clamped = Math.min(1, Math.max(0, t));
  const peak = Math.min(0.95, Math.max(0.05, profile.peak));
  const s = clamped <= peak ? clamped / peak : (1 - clamped) / (1 - peak);
  const bump = Math.pow(Math.sin((Math.PI / 2) * s), profile.power);
  return profile.ends + (profile.middle - profile.ends) * bump;
}

export type Outline = { left: Point[]; right: Point[]; widest: number; narrowest: number };

/**
 * The two sides of a variable-width stroke along the quintic, sampled.
 *
 * Each side is the curve pushed along its own normal by the width at that t.
 * Where the width changes quickly the two sides can cross; `crossings` in the
 * page reports that rather than hiding it — a width profile cannot be widened
 * past the curvature without folding.
 */
export function outline(points: Point[], profile: WidthProfile, samples = 120): Outline {
  const left: Point[] = [];
  const right: Point[] = [];
  let widest = 0;
  let narrowest = Infinity;
  for (let k = 0; k <= samples; k += 1) {
    const t = k / samples;
    const p = nonicAt(points, t);
    const n = normal(points, t);
    const w = widthAt(t, profile);
    widest = Math.max(widest, w);
    narrowest = Math.min(narrowest, w);
    left.push([p[0] + n[0] * w, p[1] + n[1] * w]);
    right.push([p[0] - n[0] * w, p[1] - n[1] * w]);
  }
  return { left, right, widest, narrowest: Number.isFinite(narrowest) ? narrowest : 0 };
}

/** Two constant-width rails, for comparison with the swell. */
export function rails(points: Point[], width: number, samples = 120): Outline {
  return outline(points, { ends: width, middle: width, peak: 0.5, power: 1 }, samples);
}

/** How many times a closed outline crosses itself: 0 is a clean stroke. */
export function outlineCrossings(sides: Outline): number {
  const poly = [...sides.left, ...sides.right.slice().reverse()];
  let count = 0;
  const orient = (a: Point, b: Point, c: Point) =>
    Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let i = 0; i < poly.length - 1; i += 1) {
    for (let j = i + 2; j < poly.length - 1; j += 1) {
      if (i === 0 && j === poly.length - 2) continue;
      if (poly[i] === poly[i + 1] || poly[j] === poly[j + 1]) continue;
      const [a, b, c, d] = [poly[i], poly[i + 1], poly[j], poly[j + 1]];
      if (orient(a, b, c) !== orient(a, b, d) && orient(c, d, a) !== orient(c, d, b)) count += 1;
    }
  }
  return count;
}

/**
 * SVG path data through a sampled polyline, as a cubic Bezier chain
 * (Catmull-Rom tangents) — the house rule: a smooth curve, never a zigzag.
 */
export function catmullRomPath(points: Point[], plot: (p: Point) => string): string {
  if (points.length < 2) return "";
  const parts = [`M ${plot(points[0])}`];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    parts.push(`C ${plot(c1)} ${plot(c2)} ${plot(p2)}`);
  }
  return parts.join(" ");
}

/** The closed outline of the variable-width stroke: butt caps at both ends. */
export function outlinePath(sides: Outline, plot: (p: Point) => string): string {
  const forward = catmullRomPath(sides.left, plot);
  const backward = catmullRomPath(sides.right.slice().reverse(), plot);
  const startRight = sides.right[sides.right.length - 1];
  return `${forward} L ${plot(startRight)} ${backward.replace(/^M [^C]*/, "")} Z`;
}

/**
 * Scale and centre a six-point control polygon inside a `width × height` box,
 * keeping its aspect ratio and leaving `margin` px clear on every side.
 *
 * Used when a base curve from the sheet is loaded into the pad: the sheet draws
 * its cages at their own size (about 120 px wide), the pad is 1000 × 540.
 */
export function fitControl(
  control: Point[],
  width: number,
  height: number,
  margin = 70,
): Point[] {
  const xs = control.map((p) => p[0]);
  const ys = control.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min(
    Math.max(width - 2 * margin, 1) / spanX,
    Math.max(height - 2 * margin, 1) / spanY,
  );
  const offsetX = (width - spanX * scale) / 2 - minX * scale;
  const offsetY = (height - spanY * scale) / 2 - minY * scale;
  return control.map((p) => [p[0] * scale + offsetX, p[1] * scale + offsetY] as Point);
}

/** A Bézier of any degree, evaluated at t. */
export function bezierAt(points: Point[], t: number): Point {
  const n = points.length - 1;
  let x = 0;
  let y = 0;
  for (let i = 0; i <= n; i += 1) {
    let w = 1;
    for (let k = 0; k < i; k += 1) w = (w * (n - k)) / (k + 1);
    const weight = w * (1 - t) ** (n - i) * t ** i;
    x += weight * points[i][0];
    y += weight * points[i][1];
  }
  return [x, y];
}

function solveLinear(m: number[][], r: number[]): number[] {
  const a = m.map((row) => row.slice());
  const b = r.slice();
  for (let col = 0; col < a.length; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < a.length; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    const d = a[col][col] || 1e-12;
    for (let j = col; j < a.length; j += 1) a[col][j] /= d;
    b[col] /= d;
    for (let row = 0; row < a.length; row += 1) {
      if (row === col) continue;
      const f = a[row][col];
      if (!f) continue;
      for (let j = col; j < a.length; j += 1) a[row][j] -= f * a[col][j];
      b[row] -= f * b[col];
    }
  }
  return b;
}

/** Least-squares Bézier of `degree` through samples taken at uniform t. */
export function fitBezier(samples: Point[], degree: number): Point[] {
  const m = degree + 1;
  const gram = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const bx = new Array<number>(m).fill(0);
  const by = new Array<number>(m).fill(0);
  samples.forEach((p, index) => {
    const t = index / (samples.length - 1);
    const w = Array.from({ length: m }, (_, i) => {
      let c = 1;
      for (let k = 0; k < i; k += 1) c = (c * (degree - k)) / (k + 1);
      return c * (1 - t) ** (degree - i) * t ** i;
    });
    for (let i = 0; i < m; i += 1) {
      bx[i] += w[i] * p[0];
      by[i] += w[i] * p[1];
      for (let j = 0; j < m; j += 1) gram[i][j] += w[i] * w[j];
    }
  });
  const cx = solveLinear(gram, bx);
  const cy = solveLinear(gram, by);
  return cx.map((x, i) => [x, cy[i]] as Point);
}

/** Worst distance from points on `a` to the curve `b` (nearest point, not matched t). */
export function curveDistance(a: Point[], b: Point[], samples = 120): number {
  let worst = 0;
  for (let k = 0; k <= samples; k += 1) {
    const t = k / samples;
    const p = bezierAt(a, t);
    let best = Number.POSITIVE_INFINITY;
    const coarse = 80;
    for (let i = 0; i <= coarse; i += 1) {
      const q = bezierAt(b, i / coarse);
      best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1]));
    }
    // refine around the coarse bracket
    let centre = 0;
    let shortest = Number.POSITIVE_INFINITY;
    for (let i = 0; i <= coarse; i += 1) {
      const q = bezierAt(b, i / coarse);
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < shortest) {
        shortest = d;
        centre = i;
      }
    }
    const lo = Math.max(0, (centre - 1) / coarse);
    const hi = Math.min(1, (centre + 1) / coarse);
    for (let i = 0; i <= 40; i += 1) {
      const q = bezierAt(b, lo + ((hi - lo) * i) / 40);
      best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1]));
    }
    worst = Math.max(worst, best);
  }
  return worst;
}

export type Simplification = {
  degree: number;
  /** Whole-px control points, the small numbers the algorithm claims. */
  control: Point[];
  /** Worst distance from the simplified curve to the input, in px. */
  error: number;
};

/**
 * The simplest Bézier that stays within `tolerance` of the input, like reading
 * y = x^2.01234 + 1.012345 as y = x^2 + 1: degrees 1..4 are fitted by least
 * squares directly to the curve's samples, then snapped to whole px, and the
 * worst nearest-point distance is measured on the snapped curve. Degree 5 (the
 * input itself) comes back when nothing simpler fits.
 */
export function simplifyCurve(points: Point[], tolerance = 0.5): Simplification {
  const samples = Array.from({ length: 200 }, (_, k) => nonicAt(points, k / 199));
  const snap = (control: Point[]): Point[] =>
    control.map(([x, y]) => [Math.round(x), Math.round(y)] as Point);
  // The snap to whole px is unavoidable, so it is measured once and added to the
  // gate: at fullness 2 the snap alone costs 0.79 px, and without this the curve
  // fell back to degree 5 while being a plain quadratic.
  const snapped = snap(points);
  const gate = tolerance + curveDistance(snapped, points);
  for (let degree = 1; degree <= 4; degree += 1) {
    const control = snap(fitBezier(samples, degree));
    const error = curveDistance(control, points);
    if (error <= gate) return { degree, control, error };
  }
  return { degree: 5, control: snapped, error: curveDistance(snapped, points) };
}

export type PlainFormula = {
  /** Control points normalised to a 12-unit box, smallest side 12. */
  points: Point[];
  kind: "polynomial" | "parametric";
  /** A portable line: "y = -x^2/8 + 3x/2, 0 <= x <= 12", or why there is none. */
  text: string;
  /** Worst |y(x) - y_curve| over the curve, in the 12-unit frame. */
  error: number;
  /** Where the 12-frame sits on the pad: (x0,y0) and px per unit. */
  frame: { x0: number; y0: number; pxPerUnit: number };
  /** The Bernstein line with the control points, when the curve is parametric. */
  bernstein?: string;
  /** The same lines as LaTeX, for KaTeX: stacked fractions, superscripts. */
  latex: string[];
};

/**
 * The nearest p/q with q <= maxDen, or null when the closest is further than
 * `tolerance`. The operator's ask: formulas carry fractions, not decimals —
 * "y = -0.1144x^2" should be "(x^2)/9" when that is close enough. The cap is 32 —
 * not 1000 — so a formula cannot come back with a denominator nobody wants to read;
 * when the cap fails, the decimals are printed and their cost measured.
 */
function fraction(value: number, maxDen = 32, tolerance = 1e-4): [number, number] | null {
  let best: [number, number] | null = null;
  let bestError = Number.POSITIVE_INFINITY;
  for (let q = 1; q <= maxDen; q += 1) {
    const p = Math.round(value * q);
    const error = Math.abs(value - p / q);
    if (error < bestError) {
      bestError = error;
      best = [p, q];
    }
  }
  return bestError <= tolerance ? best : null;
}

function polyAt(coefficients: number[], x: number): number {
  let sum = 0;
  for (let i = coefficients.length - 1; i >= 0; i -= 1) sum = sum * x + coefficients[i];
  return sum;
}

/** Fit y = a0 + a1 x + ... + ad x^d to points, least squares. */
function fitPolynomial(xs: number[], ys: number[], degree: number): number[] {
  const m = degree + 1;
  const gram = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const rhs = new Array<number>(m).fill(0);
  for (let k = 0; k < xs.length; k += 1) {
    const x = xs[k];
    for (let i = 0; i < m; i += 1) {
      rhs[i] += ys[k] * x ** i;
      for (let j = 0; j < m; j += 1) gram[i][j] += x ** (i + j);
    }
  }
  return solveLinear(gram, rhs);
}

/**
 * A portable formula in small numbers: the control points scaled so the larger
 * side is 12, and y(x) as a polynomial when x always increases. This is the
 * "x^5 + y^5" reading — the same kind of curve, in numbers you can carry to
 * another program, with its error measured in the 12-unit frame.
 */
export function plainFormula(control: Point[]): PlainFormula {
  const xs = control.map((p) => p[0]);
  const ys = control.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1e-9);
  const h = Math.max(maxY - minY, 1e-9);
  const scale = 12 / Math.max(w, h);
  const points = control.map(([x, y]) => [
    Math.round((x - minX) * scale),
    Math.round((y - minY) * scale),
  ] as Point);

  const increasing = xs.every((x, i) => i === 0 || x >= xs[i - 1] - 1e-9);
  const decreasing = xs.every((x, i) => i === 0 || x <= xs[i - 1] + 1e-9);
  const degree = control.length - 1;
  const frame = { x0: minX, y0: minY, pxPerUnit: 1 / scale };
  // the larger side is 12; x may cover less (a tall arch is 8 wide, 12 high)
  const xMax = Math.max(1, Math.round(w * scale));
  if (!increasing && !decreasing) {
    // x turns back, so no y(x) exists; give the Bernstein form with the points,
    // which any reader can evaluate: B(t) = sum C(n,i) (1-t)^(n-i) t^i P_i.
    const n = points.length - 1;
    const binomial = (k: number): number => {
      let c = 1;
      for (let i = 0; i < k; i += 1) c = (c * (n - i)) / (i + 1);
      return Math.round(c);
    };
    const axis = (pick: 0 | 1): string => {
      const terms: string[] = [];
      points.forEach((point, i) => {
        const value = point[pick] * binomial(i);
        if (value === 0) return;
        const u = n - i === 0 ? "" : n - i === 1 ? "(1-t)" : `(1-t)^${n - i}`;
        const t = i === 0 ? "" : i === 1 ? "t" : `t^${i}`;
        terms.push(`${value === 1 && !u && !t ? "1" : `${value}${u}${t}`}`);
      });
      return terms.length ? terms.join(" + ") : "0";
    };
    // Both readings: B(t) in one line with the control points, and x(t)/y(t)
    // separately, because the plot is in xy and t is only the parameter.
    const bernstein = points.map(([x, y], i) => {
      const c = binomial(i);
      const u = n - i === 0 ? "" : n - i === 1 ? "(1-t)" : `(1-t)^${n - i}`;
      const t = i === 0 ? "" : i === 1 ? "t" : `t^${i}`;
      return `${c === 1 ? "" : c}${u}${t}(${x},${y})`;
    });
    const bernsteinText = `B(t) = ${bernstein.join(" + ")}, 0 <= t <= 1`;
    const tex = (pick: 0 | 1): string => {
      const terms: string[] = [];
      points.forEach((point, i) => {
        const value = point[pick] * binomial(i);
        if (value === 0) return;
        const u = n - i === 0 ? "" : n - i === 1 ? "(1-t)" : `(1-t)^{${n - i}}`;
        const t = i === 0 ? "" : i === 1 ? "t" : `t^{${i}}`;
        terms.push(`${value}${u}${t}`);
      });
      return terms.length ? terms.join(" + ") : "0";
    };
    const latexB = "B(t) = " + points.map(([x, y], i) => {
      const c = binomial(i);
      const u = n - i === 0 ? "" : n - i === 1 ? "(1-t)" : `(1-t)^{${n - i}}`;
      const t = i === 0 ? "" : i === 1 ? "t" : `t^{${i}}`;
      return `${c === 1 ? "" : c}${u}${t}(${x},${y})`;
    }).join(" + ") + ",\\quad 0 \\le t \\le 1";
    return {
      points,
      kind: "parametric",
      text: `${bernsteinText}\nx(t) = ${axis(0)}\ny(t) = ${axis(1)}`,
      bernstein: bernsteinText,
      latex: [latexB, `x(t) = ${tex(0)}`, `y(t) = ${tex(1)}`],
      error: Number.NaN,
      frame,
    };
  }

  // Fit the formula to the ROUNDED points, not to the pixel curve: the points on
  // the line are the authority, so a reader can check (6,8) against the formula
  // and get the same number. The error to the original stays with the distilled
  // sentence (0.40 px), which is where that distance belongs.
  const samples = 200;
  const sx: number[] = [];
  const sy: number[] = [];
  for (let k = 0; k <= samples; k += 1) {
    const p = bezierAt(points, k / samples);
    sy.push(p[1]);
    sx.push(p[0]);
  }
  const coefficients = fitPolynomial(sx, sy, degree);
  let error = 0;
  for (let k = 0; k <= samples; k += 1) {
    error = Math.max(error, Math.abs(polyAt(coefficients, sx[k]) - sy[k]));
  }

  // Substitute the nearest fractions, then measure the formula that is actually
  // printed. If the substitution costs more than 0.005 units (0.37 px), it is not
  // a faithful reading and the decimals stay.
  let printed = coefficients;
  let substituted = coefficients.map((c) => {
    if (Math.abs(c) < 1e-12) return c;
    const f = fraction(c);
    return f ? f[0] / f[1] : c;
  });
  if (substituted.some((c, i) => c !== coefficients[i])) {
    let substitutedError = 0;
    for (let k = 0; k <= samples; k += 1) {
      substitutedError = Math.max(substitutedError, Math.abs(polyAt(substituted, sx[k]) - sy[k]));
    }
    if (substitutedError <= 0.005) error = substitutedError;
    else substituted = coefficients;
  }
  printed = substituted;

  const terms: string[] = [];
  const texTerms: string[] = [];
  for (let d = degree; d >= 0; d -= 1) {
    const c = printed[d];
    if (Math.abs(c) < 1e-12) continue;
    const f = fraction(c);
    const [p, q] = f ? (f.map(Math.abs) as [number, number]) : [0, 0];
    const x = d === 0 ? "" : d === 1 ? "x" : `x^${d}`;
    // The notation standard: a fraction is "(numerator)/denominator" with the
    // numerator in parentheses — (x^2)/8, (3x)/2 — and a whole coefficient is
    // bare. Powers are ASCII: x^2. No superscripts, so the line pastes anywhere.
    const numerator = p === 1 ? x : `${p}${x}`;
    const body = f
      ? q === 1
        ? numerator
        : `(${numerator})/${q}`
      : `${Math.abs(c).toFixed(4)}${x}`;
    const sign = terms.length === 0 ? (c < 0 ? "-" : "") : c < 0 ? " - " : " + ";
    terms.push(sign + body);
    const texX = d === 0 ? "" : d === 1 ? "x" : `x^{${d}}`;
    const texBody = f
      ? q === 1
        ? (p === 1 ? texX : `${p}${texX}`)
        : `\\frac{${p === 1 ? texX : `${p}${texX}`}}{${q}}`
      : `${Math.abs(c).toFixed(4)}${texX}`;
    texTerms.push((terms.length === 1 ? (c < 0 ? "-" : "") : c < 0 ? " - " : " + ") + texBody);
  }
  const text = "y = " + (terms.join("") || "0") + `, 0 <= x <= ${xMax}`;
  const latex = "y = " + (texTerms.join("") || "0") + `,\\quad 0 \\le x \\le ${xMax}`;
  return { points, kind: "polynomial", text, error, frame, latex: [latex] };
}

export type SimpleControl = {
  /** Points in units of `unit`, as exact p/q pairs. */
  points: { x: [number, number]; y: [number, number] }[];
  /** The coarsest denominator set that stayed within tolerance. */
  maxDen: number;
  /** px: worst nearest-point distance from the snapped curve to the original. */
  error: number;
  text: string;
};

/** The design lattice is twelfths: no eighths, no tenths. */
const SIMPLE_DENOMS = [1, 2, 3, 4, 6, 12];

function nearestFraction(value: number, maxDen: number): [number, number] {
  if (maxDen === 12) {
    // the twelfths lattice itself: p/12, so the printed number is 10/12, not 5/6
    const p = Math.round(value * 12);
    return [p, 12];
  }
  let best: [number, number] = [Math.round(value), 1];
  let bestError = Math.abs(value - best[0]);
  for (const q of SIMPLE_DENOMS) {
    if (q > maxDen) break;
    const p = Math.round(value * q);
    const error = Math.abs(value - p / q);
    if (error < bestError - 1e-12) {
      best = [p, q];
      bestError = error;
    }
  }
  return best;
}

/**
 * The same six points written in small fractions of a unit (1024 by default:
 * halves, thirds, quarters, sixths, eighths, twelfths ...). The coarsest set of
 * denominators that keeps the curve within `tolerance` px wins, so the answer
 * says how simple the numbers really are, and what that simplicity costs.
 *
 *   (880,626) (773,534) ... -> (7/8,5/8) (3/4,1/2) ... in 1/12s, worst 1.2 px
 */
export function simplifyControl(
  control: Point[],
  unit = 1024,
  tolerance = 1.5,
): SimpleControl {
  let chosen: SimpleControl | null = null;
  for (const maxDen of [1, 2, 3, 4, 6, 12]) {
    const fractions = control.map(([x, y]) => ({
      x: nearestFraction(x / unit, maxDen),
      y: nearestFraction(y / unit, maxDen),
    }));
    const snapped = fractions.map((f) => [
      (f.x[0] / f.x[1]) * unit,
      (f.y[0] / f.y[1]) * unit,
    ] as Point);
    const error = curveDistance(snapped, control);
    // reduced, lowest terms: 12/12 = 1, 6/12 = 1/2, 4/12 = 1/3 - still the
    // twelfths lattice, just the shortest name for each point
    const show = (p: number): string => {
      if (p === 0) return "0";
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const g = gcd(Math.abs(p), 12);
      const n = p / g;
      const q = 12 / g;
      return q === 1 ? `${n}` : `${n}/${q}`;
    };
    const text = fractions
      .map((f) => `(${show(f.x[0])},${show(f.y[0])})`)
      .join(" ");
    chosen = { points: fractions, maxDen, error, text };
    if (error <= tolerance) break;
  }
  return chosen as SimpleControl;
}

export type ExactGrid = {
  /** The common divisor of every coordinate. */
  g: number;
  /** The coarsest unit the points fall on, in the same units as the input. */
  unit: number;
  /** The points divided by g: the same curve in the coarsest whole numbers. */
  reduced: Point[];
};

/**
 * The coarsest grid a set of integer points actually falls on: the greatest
 * common divisor of every coordinate. Three points 3, 27, 30 fall on a grid of
 * 3, so the same shape can be written 1, 9, 10 — school simplification.
 */
export function exactGrid(points: Point[]): ExactGrid {
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, Math.abs(a) % b));
  let g = 0;
  for (const [x, y] of points) g = gcd(g, gcd(Math.round(x), Math.round(y)));
  if (g === 0) g = 1;
  return { g, unit: g, reduced: points.map(([x, y]) => [x / g, y / g] as Point) };
}

/**
 * Build a full symmetric quintic from a fitted HALF, starting at the middle.
 *
 * A quintic split at t = 0.5 gives the left half's control points as
 * Q0=P0, Q1=(P0+P1)/2, Q2=(P0+2P1+P2)/4 — invertible with addition and a factor
 * of two. P3..P5 are then the reflections of P2..P0, so the curve is exactly
 * symmetric by construction: the drawn half supplies P0..P2, the mirror supplies
 * the rest. Q3 is not used — using it would fight the symmetry.
 */
export function invertHalfToQuintic(
  half: Point[],
  axis: Point,
  vertical: boolean,
): Point[] {
  const reflect = ([x, y]: Point): Point =>
    vertical ? [2 * axis[0] - x, y] : [x, 2 * axis[1] - y];
  const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
  const scale = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
  const p0 = half[0];
  const p1 = add(scale(half[1], 2), scale(p0, -1));
  const p2 = add(add(scale(half[2], 4), scale(p0, -1)), scale(p1, -2));
  return [p0, p1, p2, reflect(p2), reflect(p1), reflect(p0)];
}

// ---------------------------------------------------------------------------
// the gesture: what shape is this curve
// ---------------------------------------------------------------------------

/** A root closer than this to another root is the same root. */
const ROOT_EPS = 1e-6;

/** Coefficients of the power basis a0 + a1 t + ... + a5 t^5 for one coordinate. */
export function powerBasis(values: number[]): number[] {
  const n = values.length - 1;
  const choose = (a: number, b: number): number => {
    if (b < 0 || b > a) return 0;
    let c = 1;
    for (let i = 0; i < b; i += 1) c = (c * (a - i)) / (i + 1);
    return Math.round(c);
  };
  const out = new Array<number>(n + 1).fill(0);
  for (let i = 0; i <= n; i += 1) {
    for (let k = 0; k <= n - i; k += 1) {
      // (1-t)^(n-i) t^i = sum_k C(n-i,k) (-1)^k t^(k+i)
      out[i + k] += values[i] * choose(n, i) * choose(n - i, k) * (k % 2 === 0 ? 1 : -1);
    }
  }
  return out;
}

/** A polynomial value, by Horner. */
export function polynomialAt(c: number[], t: number): number {
  let sum = 0;
  for (let i = c.length - 1; i >= 0; i -= 1) sum = sum * t + c[i];
  return sum;
}

/** The derivative of a power-basis polynomial. */
function polynomialDerivative(c: number[]): number[] {
  return c.slice(1).map((v, i) => v * (i + 1));
}

function polynomialMultiply(a: number[], b: number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i += 1) {
    for (let j = 0; j < b.length; j += 1) out[i + j] += a[i] * b[j];
  }
  return out;
}

function polynomialSubtract(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i += 1) out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  return out;
}

/**
 * The real roots in [0, 1], by sampling and bisection: a sign change between
 * two samples, then 70 halvings. A root that only touches zero (no sign
 * change, an even multiplicity) is not found — that is a limit of the method,
 * and the docstring says so rather than claiming a proof.
 */
export function polynomialRoots(c: number[], samples = 2000): number[] {
  const found: number[] = [];
  let previousT = 0;
  let previous = polynomialAt(c, 0);
  for (let k = 1; k <= samples; k += 1) {
    const t = k / samples;
    const value = polynomialAt(c, t);
    if (previous !== 0 && Number.isFinite(value) && Math.sign(previous) !== Math.sign(value)) {
      const side = Math.sign(previous);
      let lo = previousT;
      let hi = t;
      for (let j = 0; j < 70; j += 1) {
        const mid = (lo + hi) / 2;
        if (Math.sign(polynomialAt(c, mid)) === side) lo = mid;
        else hi = mid;
      }
      found.push((lo + hi) / 2);
    }
    previousT = t;
    previous = value;
  }
  const distinct: number[] = [];
  for (const t of found) {
    if (distinct.length === 0 || t - distinct[distinct.length - 1] > ROOT_EPS) distinct.push(t);
  }
  return distinct;
}

/**
 * The shape signature a family picker ranks on: what the curve does, not where
 * its handles are.
 *
 *   crossings             self-crossings (crossing pairs, by the shared counter)
 *   inflections           every point where the curvature changes sign
 *   negativeInflections   only the ones that turn the curvature positive → negative
 *   xTurns, yTurns        turning points of x(t) and y(t) inside the span
 *   width, height         the bounding box of the drawn curve
 *   aspect                long side ÷ short side, at least 1
 *
 * Counts are measured on the drawn curve: roots by sampling and bisection at
 * 1/2000, the bounding box at 1/400. A "0" is a measurement at that resolution.
 */
export type Gesture = {
  crossings: number;
  inflections: number;
  negativeInflections: number;
  xTurns: number;
  yTurns: number;
  width: number;
  height: number;
  aspect: number;
};

/** Interior roots only: the ends are not turning points. */
function interiorRoots(c: number[]): number[] {
  return polynomialRoots(c).filter((t) => t > ROOT_EPS && t < 1 - ROOT_EPS);
}

/** Where x and y turn and where the curvature changes sign, as t values. */
export type QuinticShape = {
  xTurns: number[];
  yTurns: number[];
  inflections: number[];
};

/**
 * The turning points and inflections of a quintic, as the t values where they
 * happen. One implementation: `gesture` counts these, `scripts/analyze-quintic.ts`
 * prints them, so the two cannot drift apart.
 */
export function quinticShape(control: Point[]): QuinticShape {
  const { dpx, dpy, numerator } = curvatureNumerator(control);
  return {
    xTurns: interiorRoots(dpx),
    yTurns: interiorRoots(dpy),
    inflections: interiorRoots(numerator),
  };
}

/**
 * The two coordinate derivatives and the signed curvature's numerator,
 * x'y'' − y'x''. Its zeros are the inflections and its sign is the turn
 * direction, so both the shape and the direction read this one polynomial.
 */
function curvatureNumerator(control: Point[]): { dpx: number[]; dpy: number[]; numerator: number[] } {
  if (control.length !== COUNT) {
    throw new Error(`a quintic needs six control points, got ${control.length}`);
  }
  const px = powerBasis(control.map((p) => p[0]));
  const py = powerBasis(control.map((p) => p[1]));
  const dpx = polynomialDerivative(px);
  const dpy = polynomialDerivative(py);
  const numerator = polynomialSubtract(
    polynomialMultiply(dpx, polynomialDerivative(dpy)),
    polynomialMultiply(dpy, polynomialDerivative(dpx)),
  );
  return { dpx, dpy, numerator };
}

/** The curvature numerator's sign on each interval between its zeros. */
function curvatureSigns(numerator: number[]): number[] {
  const cuts = [0, ...interiorRoots(numerator), 1];
  const signs: number[] = [];
  for (let i = 0; i < cuts.length - 1; i += 1) {
    signs.push(Math.sign(polynomialAt(numerator, (cuts[i] + cuts[i + 1]) / 2)));
  }
  return signs;
}

export function gesture(control: Point[]): Gesture {
  const shape = quinticShape(control);
  const { numerator } = curvatureNumerator(control);
  let negativeInflections = 0;
  const signs = curvatureSigns(numerator);
  for (let i = 1; i < signs.length; i += 1) {
    if (signs[i] < 0 && signs[i - 1] > 0) negativeInflections += 1;
  }

  const samples = 400;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k <= samples; k += 1) {
    const [x, y] = nonicAt(control, k / samples);
    xs.push(x);
    ys.push(y);
  }
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  const long = Math.max(width, height);
  const short = Math.min(width, height);

  return {
    crossings: selfCrossings(control),
    inflections: shape.inflections.length,
    negativeInflections,
    xTurns: shape.xTurns.length,
    yTurns: shape.yTurns.length,
    width,
    height,
    aspect: short > 0 ? long / short : Infinity,
  };
}

// ---------------------------------------------------------------------------
// the territory: how much space the curve encloses
// ---------------------------------------------------------------------------

/**
 * How much space a curve encloses, counted the way a Go board counts
 * territory: a point counts once however many loops run around it, so two
 * overlapping small loops are not worth twice one large one.
 *
 * The curve is sampled into a polygon, then the bounding box is swept row by
 * row: each row's crossings are sorted along x and the winding number between
 * them says whether that stretch is inside. `rows` is the resolution; 256 rows
 * is about 0.4% of the box on the shapes here, and the docstring says so rather
 * than claiming exactness. A straight line encloses nothing.
 */
export type Enclosed = {
  /** Enclosed area in the same units as the points, squared. */
  area: number;
  /** The bounding box's area, for the fraction below. */
  boxes: number;
  /** area / boxes, or 0 when the curve has no extent. */
  fraction: number;
};

export function enclosedArea(points: Point[], rows = 256, samples = 600): Enclosed {
  const poly = Array.from({ length: samples + 1 }, (_, k) => nonicAt(points, k / samples));
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = maxX - minX;
  const h = maxY - minY;
  if (!(w > 0) || !(h > 0)) return { area: 0, boxes: 0, fraction: 0 };

  const step = h / rows;
  let inside = 0;
  for (let r = 0; r < rows; r += 1) {
    const y = minY + (r + 0.5) * step;
    const hits: { x: number; dir: number }[] = [];
    for (let i = 0; i < poly.length - 1; i += 1) {
      const [x0, y0] = poly[i];
      const [x1, y1] = poly[i + 1];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        const t = (y - y0) / (y1 - y0);
        hits.push({ x: x0 + t * (x1 - x0), dir: y1 > y0 ? 1 : -1 });
      }
    }
    if (hits.length < 2) continue;
    hits.sort((a, b) => a.x - b.x);
    let winding = 0;
    for (let i = 0; i < hits.length - 1; i += 1) {
      winding += hits[i].dir;
      if (winding !== 0) inside += (hits[i + 1].x - hits[i].x) * step;
    }
  }
  const boxes = w * h;
  return { area: inside, boxes, fraction: inside / boxes };
}

// ---------------------------------------------------------------------------
// the rating: how good a curve is, measured
// ---------------------------------------------------------------------------

/**
 * Where the curve crosses itself and how square each crossing is.
 *
 * A crossing at a shallow angle reads as a tangle; the operator, 2026-11-30:
 * "if the crossing is a little more perpendicular (even just 5 degrees) it will
 * be better". So each crossing reports the acute angle between the two tangents,
 * 0 to 90 degrees. Found by sampling and intersecting segments; a crossing closer
 * than `samples / 20` apart in t is the same crossing.
 */
export type Crossing = { t: [number, number]; point: Point; angle: number };

export function crossingAngles(points: Point[], samples = 400): Crossing[] {
  const at = (k: number): Point => nonicAt(points, k / samples);
  const tangent = (t: number): Point => {
    const [dx, dy] = derivative(points, t);
    return [dx, dy];
  };
  const out: Crossing[] = [];
  for (let i = 0; i < samples; i += 1) {
    const a = at(i);
    const b = at(i + 1);
    for (let j = i + 20; j < samples; j += 1) {
      const c = at(j);
      const d = at(j + 1);
      const denom = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(denom) < 1e-12) continue;
      const t1 = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / denom;
      const t2 = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / denom;
      if (t1 < 0 || t1 > 1 || t2 < 0 || t2 > 1) continue;
      const s1 = (i + t1) / samples;
      const s2 = (j + t2) / samples;
      const p1 = tangent(s1);
      const p2 = tangent(s2);
      const dot = p1[0] * p2[0] + p1[1] * p2[1];
      const cross = p1[0] * p2[1] - p1[1] * p2[0];
      const rad = Math.abs(Math.atan2(cross, dot));
      const acute = Math.min(rad, Math.PI - rad);
      out.push({
        t: [s1, s2],
        point: [a[0] + t1 * (b[0] - a[0]), a[1] + t1 * (b[1] - a[1])],
        angle: (acute * 180) / Math.PI,
      });
    }
  }
  // the same crossing found twice by neighbouring samples is one crossing
  return out.filter((crossing, i) => out.findIndex((other) =>
    Math.abs(other.t[0] - crossing.t[0]) < 0.05 && Math.abs(other.t[1] - crossing.t[1]) < 0.05) === i);
}

/**
 * A score out of ten, in two halves: the drawing (territory, aspect, how square
 * its crossings are) and the spare stars the operator may give by hand.
 *
 * The rule, written where it can be checked. The operator's example — a long,
 * thin curve whose crossings sit at 4 degrees — is the 2, and a roomy loop with
 * square crossings is the 8:
 *
 *   base           1.0
 *   territory      0..4   four points at 45% of the bounding box, linear below
 *   crossing       0..2   twice the mean sine of the acute angles: perpendicular
 *                         is worth twice 30 degrees, and 4 degrees is worth 0.07
 *   interest       0..1   for crossing at all, weighted by how square the crossings
 *                         are, so a tangle of shallow crossings earns almost nothing
 *   aspect         0..1   one point up to 2:1, falling to zero at 5:1
 * A curve with no crossings scores its drawing only; the operator's manual score
 * sits beside it and proves nothing about the drawing, so it is kept apart.
 */
export type Rating = {
  /** 1..10, one decimal. */
  score: number;
  /** The score as whole stars, 1..10. */
  stars: number;
  parts: {
    base: number;
    territory: number;
    aspect: number;
    crossings: number;
    interest: number;
    meanAngle: number | null;
  };
  /** How many times it crosses itself, by the shared counter. */
  crossingCount: number;
  /** The worst crossing, in degrees, or null. */
  worstAngle: number | null;
  why: string;
};

export function rateCurve(points: Point[]): Rating {
  const territory = enclosedArea(points, 96, 300);
  const shape = gesture(points);
  const aspect = shape.aspect;
  const crossings = crossingAngles(points, 320);

  const base = 1;
  const territoryPoints = 4 * Math.min(1, territory.fraction / 0.45);
  const aspectPoints = 1 * Math.max(0, Math.min(1, (3 - aspect) / 2));
  const sines = crossings.map((crossing) => Math.sin((crossing.angle * Math.PI) / 180));
  const meanAngle = crossings.length
    ? crossings.reduce((sum, crossing) => sum + crossing.angle, 0) / crossings.length
    : null;
  const meanSin = sines.length ? sines.reduce((a, b) => a + b, 0) / sines.length : 0;
  const crossingPoints = 2 * meanSin;
  const interest = crossings.length ? Math.min(1, shape.crossings / 2) * meanSin : 0;

  const score = Math.max(1, Math.min(10, base + territoryPoints + aspectPoints + crossingPoints + interest));
  const rounded = Math.round(score * 10) / 10;
  const worst = crossings.length ? Math.min(...crossings.map((crossing) => crossing.angle)) : null;

  const complaints: string[] = [];
  if (territory.fraction < 0.1) complaints.push("encloses little");
  if (aspect > 4) complaints.push(`long and thin (${aspect.toFixed(1)}:1)`);
  if (worst !== null && worst < 30) complaints.push(`a crossing at ${worst.toFixed(0)}°`);
  const why = complaints.length ? complaints.join(", ") : "roomy, square crossings";

  return {
    score: rounded,
    stars: Math.max(1, Math.min(10, Math.round(rounded))),
    parts: { base, territory: territoryPoints, aspect: aspectPoints, crossings: crossingPoints, interest, meanAngle },
    crossingCount: shape.crossings,
    worstAngle: worst,
    why,
  };
}

/**
 * How the second half is made.
 *
 *   mode       a point in quadrant 1 goes to
 *   right/left quadrant 2   (negate x — the plain vertical mirror)
 *   top/bottom quadrant 4   (negate y — the plain horizontal mirror)
 *   z          quadrant 3   (negate both — a half turn about the mirror point)
 *   s          quadrant 3   (same half turn; the page takes the pivot at the far
 *                            end of the stroke instead of the near end)
 *   diagonal   quadrant 3   (flip across the 45-degree line through the mirror
 *                            point, y = -x; quadrants 2 and 4 stay put)
 *
 * The operator's words (2026-11-30): "a typical x axis mirror will put Quadrant
 * 1 mirrored in Quadrant 2, and Quad 4 mirrored in Quadrant 3. The Z button would
 * flip quad 1 to quad 3, and quad 4 to quad 2."
 */
export type MirrorKind = "none" | "right" | "left" | "top" | "bottom" | "z" | "s" | "diagonal";

/** True when the mirror negates x (the copy sits across a vertical line). */
export function mirrorIsVertical(kind: MirrorKind): boolean {
  return kind === "right" || kind === "left";
}

/** True when the copy is turned rather than reflected; the pivot decides which. */
export function mirrorIsTurn(kind: MirrorKind): boolean {
  return kind === "z" || kind === "s";
}

/** True when the mirror line is the 45-degree diagonal through the pivot. */
export function mirrorIsDiagonal(kind: MirrorKind): boolean {
  return kind === "diagonal";
}

/** The one point rule. `axis` is the pivot on the stroke, in model units. */
export function mirrorPoint(p: Point, axis: Point, kind: MirrorKind): Point {
  const [ax, ay] = axis;
  if (mirrorIsTurn(kind)) return [2 * ax - p[0], 2 * ay - p[1]];
  if (mirrorIsDiagonal(kind)) return [ax - (p[1] - ay), ay - (p[0] - ax)];
  return mirrorIsVertical(kind) ? [2 * ax - p[0], p[1]] : [p[0], 2 * ay - p[1]];
}

/** The mirrored copy of a stroke. The caller decides how to join it. */
export function mirrorCopy(points: Point[], axis: Point, kind: MirrorKind): Point[] {
  return points.map((p) => mirrorPoint(p, axis, kind));
}

/** Which end of the stroke the "Mirror starts" control names. */
export type MirrorMethod = "middle" | "end";

/** True when the mirror line is one of the four page edges (an edge mirror). */
export function mirrorIsEdge(kind: MirrorKind): boolean {
  return mirrorIsVertical(kind) || kind === "top" || kind === "bottom";
}

/**
 * The pivot a mirror turns or flips about, in model units.
 *
 * An edge mirror and `z` use the end the "Mirror starts" control names. `s` is
 * the same half turn at the OTHER end, so the second half joins the first the
 * other way round — that is the whole difference between a Z and an S figure.
 */
export function mirrorAxis(kind: MirrorKind, points: Point[], method: MirrorMethod): Point {
  const near = method === "middle" ? points[0] : points[points.length - 1];
  if (kind !== "s") return near;
  return method === "middle" ? points[points.length - 1] : points[0];
}

/* ---------------------------------------------------- the exact formula */

/** A number as the smallest fraction that reproduces it: 863.666… -> [2591, 3]. */
export function rational(value: number, maxDenominator = 100000): [number, number] {
  const sign = value < 0 ? -1 : 1;
  let x = Math.abs(value);
  let [p0, q0] = [1, 0];
  let [p1, q1] = [Math.floor(x), 1];
  let rest = x - Math.floor(x);
  const tolerance = 1e-10 * Math.max(1, x);
  while (rest > tolerance && q1 < maxDenominator) {
    x = 1 / rest;
    const a = Math.floor(x);
    const p2 = a * p1 + p0;
    const q2 = a * q1 + q0;
    if (q2 > maxDenominator) break;
    [p0, q0] = [p1, q1];
    [p1, q1] = [p2, q2];
    rest = x - a;
  }
  return [sign * p1, q1];
}

const fractionText = ([p, q]: [number, number]): string => {
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const d = gcd(p, q) || 1;
  const [top, bottom] = [p / d, q / d];
  return bottom === 1 ? `${top}` : `${top}/${bottom}`;
};

/**
 * The formula of the curve as drawn: the ten control points, in pad px, as exact
 * fractions, and the Bernstein line that rebuilds the curve from them. No
 * rounding, so this is the curve and not a likeness of it.
 */
export function exactFormula(control: Point[]): {
  kind: "parametric";
  degree: number;
  unit: "px";
  points: Array<[string, string]>;
  text: string;
  latex: string[];
  error: number;
} {
  const n = control.length - 1;
  const fractions = control.map(([x, y]) => [rational(x), rational(y)] as [[number, number], [number, number]]);
  const points = fractions.map(([x, y]) => [fractionText(x), fractionText(y)] as [string, string]);
  const binomial = (k: number): number => {
    let c = 1;
    for (let i = 0; i < k; i += 1) c = (c * (n - i)) / (i + 1);
    return c;
  };
  const power = (i: number): string => {
    const u = n - i === 0 ? "" : n - i === 1 ? "(1-t)" : `(1-t)^${n - i}`;
    const v = i === 0 ? "" : i === 1 ? "t" : `t^${i}`;
    return `${u}${v}`;
  };
  const bernstein = points
    .map(([x, y], i) => `${binomial(i) === 1 ? "" : binomial(i)}${power(i)}(${x},${y})`)
    .join(" + ");
  const axis = (pick: 0 | 1): string =>
    points
      .map((point, i) => {
        const [p, q] = fractions[i][pick];
        const coefficient: [number, number] = [p * binomial(i), q];
        return `${fractionText(coefficient)}${power(i)}`;
      })
      .join(" + ");
  const text = `B(t) = ${bernstein}, 0 <= t <= 1\nx(t) = ${axis(0)}\ny(t) = ${axis(1)}`;
  const latex = text.split("\n");
  return {
    kind: "parametric",
    degree: n,
    unit: "px",
    points,
    text,
    latex: [text.split("\n").join(";\n")],
    error: 0,
  };
}

/** A chain of six-point spans that follows the nonic: position, tangent and curvature at each end. */
export function quinticChain(points: Point[], spans: number): Point[][] {
  const out: Point[][] = [];
  for (let s = 0; s < spans; s += 1) {
    const piece = subNonic(points, s / spans, (s + 1) / spans);
    const a = piece[0];
    const b = piece[DEGREE];
    const da = derivative(piece, 0);
    const db = derivative(piece, 1);
    const dda = secondDerivative(piece, 0);
    const ddb = secondDerivative(piece, 1);
    const p1: Point = [a[0] + da[0] / 5, a[1] + da[1] / 5];
    const p4: Point = [b[0] - db[0] / 5, b[1] - db[1] / 5];
    const p2: Point = [dda[0] / 20 + 2 * p1[0] - a[0], dda[1] / 20 + 2 * p1[1] - a[1]];
    const p3: Point = [ddb[0] / 20 - b[0] + 2 * p4[0], ddb[1] / 20 - b[1] + 2 * p4[1]];
    out.push([a, p1, p2, p3, p4, b]);
  }
  return out;
}

/** Is the curve closed, and how sharply does it turn where it meets itself? */
export function closureOf(control: Point[]): { closed: boolean; turnDeg: number | null } {
  const first = control[0];
  const last = control[control.length - 1];
  const closed = Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6;
  if (!closed || control.length < 3) return { closed, turnDeg: null };
  const before = control[control.length - 2];
  const after = control[1];
  const angle = (v: Point) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  const arrive = angle([last[0] - before[0], last[1] - before[1]]);
  const leave = angle([after[0] - first[0], after[1] - first[1]]);
  const turn = Math.abs(((arrive - leave + 180) % 360 + 360) % 360 - 180);
  return { closed, turnDeg: turn };
}
