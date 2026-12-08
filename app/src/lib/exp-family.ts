/**
 * app/src/lib/exp-family.ts — the even-odd curve family, measured.
 *
 * One home for the maths behind /exp/ and the exp/ command-line report.
 * No imports, no fs, no browser: it runs in Astro's frontmatter, in Node, or in
 * a page script.
 *
 * The curves are stored as exact rational coefficients. A station is evaluated
 * in bigint fractions, so a station is a real point; the path drawn between two
 * stations is a Catmull-Rom cubic chain and is an approximation, labelled as one
 * on every figure.
 */

export type Rat = string;

export interface Curve {
  uid: string;
  name: string;
  /** the parameter interval the curve is drawn on; default [0, 1] */
  domain?: [number, number];
  /** monomial rows: x(t) = sum x[k] t^k, likewise y */
  x?: Rat[];
  y?: Rat[];
  /** centre constant: the drawn X = x - c, so X is odd in w and Y even */
  c?: Rat;
  /** even-odd form: X(w) = w * sum Ox[k] u^k, Y(w) = sum Ey[k] u^k, u = w^2 */
  Ox?: Rat[];
  Ey?: Rat[];
  /** which section of /exp/ the curve belongs to */
  group?: "main" | "expand" | "turn" | "table";
  /** for a position curve written as a product: x = lead * t * prod(t^2 - r^2) */
  xRoots?: number[];
  yRoots?: number[];
  xLead?: number;
  /** whether the coordinate carries the extra factor t (x default true, y default false) */
  xT?: boolean;
  yT?: boolean;
  note?: string;
}

// ---------------------------------------------------------------- fractions

type Frac = { n: bigint; d: bigint };

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}

export function frac(n: bigint, d: bigint = 1n): Frac {
  if (d === 0n) throw new Error("zero denominator");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export function parseRat(s: string): Frac {
  const t = s.trim();
  const neg = t.startsWith("-");
  const body = t.replace(/^[+-]/, "");
  const slash = body.indexOf("/");
  let n = BigInt(slash < 0 ? body : body.slice(0, slash));
  const d = BigInt(slash < 0 ? "1" : body.slice(slash + 1));
  if (neg) n = -n;
  return frac(n, d);
}

const add = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);

/** 20 significant digits, far more than a double holds. */
export function toNumber(f: Frac): number {
  const neg = f.n < 0n;
  const n = neg ? -f.n : f.n;
  const q = (n * 10n ** 20n) / f.d;
  const v = Number(q) / 1e20;
  return neg ? -v : v;
}

function asFracs(rows: Rat[]): Frac[] {
  return rows.map(parseRat);
}

/** Horner in exact fractions. */
function polyAt(rows: Frac[], t: Frac): Frac {
  let s = frac(0n);
  for (let k = rows.length - 1; k >= 0; k--) s = add(mul(s, t), rows[k]);
  return s;
}

export function pointExact(c: Curve, t: Frac): { x: Frac; y: Frac } {
  if (c.x && c.y) {
    return { x: polyAt(asFracs(c.x), t), y: polyAt(asFracs(c.y), t) };
  }
  const w = sub(mul(t, frac(2n)), frac(1n));
  const u = mul(w, w);
  const X = mul(w, polyAt(asFracs(c.Ox!), u));
  const Y = polyAt(asFracs(c.Ey!), u);
  const cc = c.c ? parseRat(c.c) : frac(0n);
  return { x: add(X, cc), y: Y };
}

// ---------------------------------------------------------------- doubles

export interface Num {
  x: number[];
  y: number[];
}

export function polyAtD(rows: number[], t: number): number {
  let s = 0;
  for (let k = rows.length - 1; k >= 0; k--) s = s * t + rows[k];
  return s;
}

function polyAtD1(rows: number[], t: number): number {
  let s = 0;
  for (let k = rows.length - 1; k >= 1; k--) s = s * t + k * rows[k];
  return s;
}

function polyAtD2(rows: number[], t: number): number {
  let s = 0;
  for (let k = rows.length - 1; k >= 2; k--) s = s * t + k * (k - 1) * rows[k];
  return s;
}

/** expand w*P(u) or Q(u) into monomial rows in t */
function expandEvenOdd(c: Curve, isX: boolean): number[] {
  const acc = new Array<number>(25).fill(0);
  const poly = (isX ? asFracs(c.Ox!) : asFracs(c.Ey!)).map(toNumber);
  const mult = isX ? 1 : 0;
  const ws = (k: number): number[] => {
    let out = [1];
    for (let i = 0; i < k; i++) {
      const nx = new Array<number>(out.length + 1).fill(0);
      for (let j = 0; j < out.length; j++) {
        nx[j] += out[j] * -1;
        nx[j + 1] += out[j] * 2;
      }
      out = nx;
    }
    return out;
  };
  for (let k = 0; k < poly.length; k++) {
    const ww = ws(2 * k + mult);
    for (let j = 0; j < ww.length; j++) acc[j] += poly[k] * ww[j];
  }
  if (isX && c.c) acc[0] += toNumber(parseRat(c.c));
  return acc;
}

export function numericCurve(c: Curve): Num {
  if (c.x && c.y) return { x: asFracs(c.x).map(toNumber), y: asFracs(c.y).map(toNumber) };
  return { x: expandEvenOdd(c, true), y: expandEvenOdd(c, false) };
}

export function speedAt(curve: Num, t: number): number {
  return Math.hypot(polyAtD1(curve.x, t), polyAtD1(curve.y, t));
}

export function curvatureAt(curve: Num, t: number): number {
  const vx = polyAtD1(curve.x, t);
  const vy = polyAtD1(curve.y, t);
  const ax = polyAtD2(curve.x, t);
  const ay = polyAtD2(curve.y, t);
  const s = Math.hypot(vx, vy);
  if (s < 1e-12) return 0;
  return Math.abs(vx * ay - vy * ax) / (s * s * s);
}

// ---------------------------------------------------------------- crossings

export type Crossing = [number, number, number];

/**
 * A crossing is a pair (a, b), a != b, with x(a) = x(b) and y(a) = y(b).
 * Dividing by (a - b) makes both conditions polynomial; Newton from a grid of
 * seeds finds them, and each is kept only if its residual is small.
 */
export function crossings(curve: Num, domain: [number, number] = [0, 1], limit = 48): Crossing[] {
  const key = `x|${curve.x.join(",")}|${curve.y.join(",")}|${domain.join(",")}|${limit}`;
  return memoised(key, () => crossingsRaw(curve, domain, limit));
}

function crossingsRaw(curve: Num, domain: [number, number] = [0, 1], limit = 48): Crossing[] {
  const [lo0, hi0] = domain;
  const span = hi0 - lo0;
  const f = (a: number, b: number): [number, number] => [
    (polyAtD(curve.x, a) - polyAtD(curve.x, b)) / (a - b),
    (polyAtD(curve.y, a) - polyAtD(curve.y, b)) / (a - b),
  ];
  const found: Crossing[] = [];
  const h = 1e-7;
  for (let i = 1; i < limit; i++) {
    for (let j = i + 1; j < limit; j++) {
      let a = lo0 + (span * i) / limit;
      let b = lo0 + (span * j) / limit;
      let ok = true;
      for (let it = 0; it < 60; it++) {
        const [fa, fb] = f(a, b);
        const [fa1] = f(a + h, b);
        const [fa2] = f(a, b + h);
        const ja = (fa1 - fa) / h;
        const jb = (fa2 - fa) / h;
        const [, fb1] = f(a + h, b);
        const [, fb2] = f(a, b + h);
        const jc = (fb1 - fb) / h;
        const jd = (fb2 - fb) / h;
        const det = ja * jd - jb * jc;
        if (Math.abs(det) < 1e-30) {
          ok = false;
          break;
        }
        const da = (-fa * jd + fb * jb) / det;
        const db = (-fb * ja + fa * jc) / det;
        a += da;
        b += db;
        if (Math.abs(da) + Math.abs(db) < 1e-14) break;
      }
      if (!ok) continue;
      const eps = 1e-3 * span;
      if (!(a > lo0 + eps && a < hi0 - eps && b > lo0 + eps && b < hi0 - eps)) continue;
      if (Math.abs(a - b) < 1e-4) continue;
      const [fa, fb] = f(a, b);
      const scale = Math.max(Math.abs(polyAtD(curve.x, a)), Math.abs(polyAtD(curve.y, a)), 1e-12);
      if (Math.hypot(fa, fb) / scale > 1e-9) continue;
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      if (found.some(([u, v]) => Math.abs(u - lo) < 1e-5 && Math.abs(v - hi) < 1e-5)) continue;
      found.push([lo, hi, 0]);
    }
  }
  found.sort((p, q) => p[0] - q[0]);
  return found;
}

// ---------------------------------------------------------------- measurement

export interface Report {
  uid: string;
  name: string;
  degree: number;
  crossings: number;
  speedMaxMin: number;
  arc: { stem1: number; core: number; stem2: number };
  curvaturePeaks: string;
  bbox: string;
  axial: number;
  offAxis: number;
  /** the mirror line's x position, or null when the curve has none */
  mirror: number | null;
  zerosX: number;
  zerosY: number;
}

export function measure(c: Curve, N = 2000): Report {
  const key = `${curveKey("m", c)}|${N}`;
  return memoised(key, () => measureRaw(c, N));
}

function measureRaw(c: Curve, N = 2000): Report {
  const nc = numericCurve(c);
  const domain = c.domain ?? [0, 1];
  const [lo0, hi0] = domain;
  const ts = Array.from({ length: N + 1 }, (_, i) => lo0 + ((hi0 - lo0) * i) / N);
  const pts = ts.map((t) => [polyAtD(nc.x, t), polyAtD(nc.y, t)] as [number, number]);
  const sp = ts.map((t) => speedAt(nc, t));
  const ka = ts.map((t) => curvatureAt(nc, t));
  const maxSp = Math.max(...sp);
  const minSp = Math.min(...sp.slice(1, N));
  const maxKa = Math.max(...ka);

  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i <= N; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  const at = (f: number) => lo0 + (hi0 - lo0) * f;
  const share = (lo: number, hi: number) =>
    (100 * seg.reduce((s, d, i) => s + (ts[i + 1] >= lo && ts[i + 1] <= hi ? d : 0), 0)) / total;

  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const cx = (polyAtD(nc.x, lo0) + polyAtD(nc.x, hi0)) / 2;
  const axisWidth = Math.max(...xs) - Math.min(...xs) || 1;

  const cs = crossings(nc, domain);
  const axial = cs.filter(([a]) => Math.abs(polyAtD(nc.x, a) - cx) < 1e-4 * axisWidth).length;
  const ySym =
    lo0 === 0 && hi0 === 1
      ? ts.slice(0, N).every(
          (t) =>
            Math.abs(polyAtD(nc.y, t) - polyAtD(nc.y, 1 - t)) <
            1e-6 * (Math.max(...ys) - Math.min(...ys) || 1),
        )
      : false;

  const peaks: number[] = [];
  for (let i = 2; i < N - 1; i++) {
    if (ka[i] > ka[i - 1] && ka[i] >= ka[i + 1] && ka[i] > 0.25 * maxKa) {
      if (!peaks.length || ts[i] - peaks[peaks.length - 1] > 0.02) peaks.push(ts[i]);
    }
  }

  const degree =
    c.x && c.y
      ? Math.max(c.x.length, c.y.length) - 1
      : Math.max(2 * (c.Ox!.length - 1) + 1, 2 * (c.Ey!.length - 1));

  return {
    uid: c.uid,
    name: c.name,
    degree,
    crossings: cs.length,
    speedMaxMin: maxSp / Math.max(minSp, 1e-12),
    arc: { stem1: share(at(0), at(0.4)), core: share(at(0.4), at(0.6)), stem2: share(at(0.6), at(1)) },
    curvaturePeaks: peaks.map((t) => t.toFixed(3)).join(" "),
    bbox: `x[${Math.min(...xs).toFixed(2)},${Math.max(...xs).toFixed(2)}] y[${Math.min(...ys).toFixed(2)},${Math.max(...ys).toFixed(2)}]`,
    axial,
    offAxis: cs.length - axial,
    mirror: ySym ? cx : null,
    zerosX: interiorZeros(nc.x, domain),
    zerosY: interiorZeros(nc.y, domain),
  };
}

/** sign changes on a grid of cell midpoints, so no sample lands on a root */
function interiorZeros(rows: number[], domain: [number, number], N = 2000): number {
  let z = 0;
  const at = (i: number) => domain[0] + ((domain[1] - domain[0]) * (i + 0.5)) / N;
  let prev = polyAtD(rows, at(0));
  for (let i = 1; i < N; i++) {
    const v = polyAtD(rows, at(i));
    if ((prev < 0 && v > 0) || (prev > 0 && v < 0)) z++;
    prev = v;
  }
  return z;
}

// ---------------------------------------------------------------- figures

export interface Figure {
  path: string;
  dots: Array<{ x: number; y: number }>;
  width: number;
  height: number;
  px: (x: number) => number;
  py: (y: number) => number;
  scale: number;
  mirror: number | null;
  mirrorX: number | null;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const STATIONS = 480;

/** A cubic chain through exact stations, mapped into a viewBox with +y up. */
export function figure(c: Curve, width = 620, height = 430, pad = 46, fast = false, stations = STATIONS): Figure {
  const [lo, hi] = c.domain ?? [0, 1];
  const pts: Array<[number, number]> = [];
  const nc0 = numericCurve(c);
  if (fast) {
    // display-only sampling in doubles: fast enough for a high-degree curve on a
    // page, and the caption says so
    for (let i = 0; i <= stations; i++) {
      const t = lo + ((hi - lo) * i) / stations;
      pts.push([polyAtD(nc0.x, t), polyAtD(nc0.y, t)]);
    }
  } else {
    const loF = frac(BigInt(Math.round(lo * 1000)), 1000n);
    const spanF = frac(BigInt(Math.round((hi - lo) * 1000)), 1000n);
    for (let i = 0; i <= stations; i++) {
      const t = add(loF, mul(frac(BigInt(i), BigInt(stations)), spanF));
      const p = pointExact(c, t);
      pts.push([toNumber(p.x), toNumber(p.y)]);
    }
  }
  const nc = nc0;
  const cs = crossings(nc, c.domain ?? [0, 1]);

  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0 || 1;
  const h = y1 - y0 || 1;
  const scale = Math.min((width - 2 * pad) / w, (height - 2 * pad) / h);
  const ox = (width - w * scale) / 2;
  const oy = (height - h * scale) / 2;
  // +y up: flip at output, here, once.
  const px = (x: number) => ox + (x - x0) * scale;
  const py = (y: number) => height - oy - (y - y0) * scale;

  const path = catmullRom(pts.map(([x, y]) => [px(x), py(y)]));
  const dots = cs.map(([a]) => ({ x: px(polyAtD(nc.x, a)), y: py(polyAtD(nc.y, a)) }));
  const ySym =
    (c.domain ?? [0, 1])[0] === 0 &&
    (c.domain ?? [0, 1])[1] === 1 &&
    [0.1, 0.3, 0.5, 0.7, 0.9].every(
      (t) => Math.abs(polyAtD(nc.y, t) - polyAtD(nc.y, 1 - t)) < 1e-6 * h,
    );
  const cx = (polyAtD(nc.x, 0) + polyAtD(nc.x, 1)) / 2;

  return {
    path,
    dots,
    width,
    height,
    px,
    py,
    scale,
    mirror: ySym ? cx : null,
    mirrorX: ySym ? px(cx) : null,
    x0, x1, y0, y1,
  };
}

export function catmullRom(p: Array<[number, number]>): string {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  let d = `M ${p[0][0].toFixed(2)} ${p[0][1].toFixed(2)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

// ---------------------------------------------------------------- the family

export const CURVES: Curve[] = [
  {
    uid: "c-0057",
    name: "lace-1of12-1of3-1 — the reference",
    c: "-3053/462",
    Ox: ["9/32", "-475/96", "2735/32", "-84321/224", "2349/4", "-6561/22"],
    Ey: ["-85/16", "75/32", "-79/32", "-1851/32", "2025/32"],
    note: "built in /ph-nth-sandbox; its stored speed rows integrate exactly to this formula",
  },
  {
    uid: "c-0022",
    name: "wave3 — the simple one",
    c: "-79/105",
    Ox: ["1/2", "-8/3", "36/5", "-81/14"],
    Ey: ["-1/4", "-2", "9/4"],
    note: "the same skeleton with three turns in x instead of five",
  },
  {
    uid: "c-0085",
    name: "lace-1of8-1of6-3 — the flat one",
    c: "-209931/10010",
    Ox: ["9/2", "-9", "81/10", "-648/7", "580", "-31393/22", "20880/13", "-3456/5"],
    Ey: ["-479/40", "0", "-27", "253/2", "-1737/8", "648/5"],
    note: "degree 15; y stays in a narrow band, so the arms have little to weave",
  },
  {
    uid: "pasted-base",
    name: "the pasted (7, 8) base — position-first",
    domain: [-7, 7],
    xRoots: [2, 4, 6],
    yRoots: [1, 3, 5, 7],
    x: ["0", "-2304", "0", "784", "0", "-56", "0", "1"],
    y: ["11025", "0", "-12916", "0", "1974", "0", "-84", "0", "1"],
    note: "x = t(t²−4)(t²−16)(t²−36), y = (t²−1)(t²−9)(t²−25)(t²−49)",
  },
  curveFromRoots({
    uid: "table-3-5",
    name: "the (3, 5) figure-eight of the table",
    group: "table",
    domain: [-3, 3],
    xRoots: [2],
    yRoots: [1, 3],
    yT: true,
    note: "x = t(t²−4), y = t(t²−1)(t²−9): the table claims 4 crossings",
  }),
  curveFromRoots({
    uid: "table-5-6",
    name: "the (5, 6) clover of the table",
    group: "table",
    domain: [-5, 5],
    xRoots: [2, 4],
    yRoots: [1, 3, 5],
    note: "x = t(t²−4)(t²−16), y = (t²−1)(t²−9)(t²−25): the table claims 10",
  }),
  curveFromRoots({
    uid: "table-6-7",
    name: "the (6, 7) rosette of the table, fixed",
    group: "table",
    domain: [-6, 6],
    xRoots: [2, 4, 6],
    yRoots: [1, 4, 6],
    xT: false,
    yT: true,
    xLead: 9,
    note: "x = 9(t²−4)(t²−16)(t²−36), y = t(t²−1)(t²−16)(t²−36): the table's own y stops at root 5 while the range runs to 6, so y grew to ±62,370 and flattened the drawing. Bounding y at root 6 and multiplying x by 9 balances it; the crossings fall from 7 to 6 and the shape becomes readable",
  }),
  {
    uid: "pasted-x2",
    name: "pasted base with x doubled",
    xRoots: [2, 4, 6],
    yRoots: [1, 3, 5, 7],
    xLead: 2,
    group: "expand",
    domain: [-7, 7],
    x: ["0", "-4608", "0", "1568", "0", "-112", "0", "2"],
    y: ["11025", "0", "-12916", "0", "1974", "0", "-84", "0", "1"],
    note: "every x coefficient doubled: the same curve stretched twice as wide in x",
  },
  {
    uid: "pasted-x3",
    name: "pasted base with x three times",
    xRoots: [2, 4, 6],
    yRoots: [1, 3, 5, 7],
    xLead: 3,
    group: "expand",
    domain: [-7, 7],
    x: ["0", "-6912", "0", "2352", "0", "-168", "0", "3"],
    y: ["11025", "0", "-12916", "0", "1974", "0", "-84", "0", "1"],
    note: "every x coefficient multiplied by three: a wider drawing of the same curve",
  },
  {
    uid: "pasted-x5",
    name: "pasted base with x five times",
    xRoots: [2, 4, 6],
    yRoots: [1, 3, 5, 7],
    xLead: 5,
    group: "expand",
    domain: [-7, 7],
    x: ["0", "-11520", "0", "3920", "0", "-280", "0", "5"],
    y: ["11025", "0", "-12916", "0", "1974", "0", "-84", "0", "1"],
    note: "five times as wide: the crossing parameters and the crossings' heights cannot move",
  },
  {
    uid: "pasted-outer10",
    name: "pasted base, outer x root moved 6 to 10",
    group: "expand",
    xRoots: [2, 4, 10],
    yRoots: [1, 3, 5, 7],
    domain: [-7, 7],
    x: ["0", "-6400", "0", "2064", "0", "-120", "0", "1"],
    y: ["11025", "0", "-12916", "0", "1974", "0", "-84", "0", "1"],
    note: "the third factor changes from (t² − 36) to (t² − 100), so the outer root moves from 6 to 10: a different curve, not a stretch — the outer loops open and one crossing is lost",
  },
  {
    uid: "c-0057-thirteenth",
    name: "c-0057 plus one turn in x",
    group: "turn",
    c: "-3053/462",
    Ox: ["9/32", "-475/96", "2735/32", "-84321/224", "2349/4", "-6561/22", "-3/8"],
    Ey: ["-85/16", "75/32", "-79/32", "-1851/32", "2025/32"],
    note: "degree 13: adding a turn keeps every crossing, but the curve is no longer PH",
  },
  {
    uid: "c-0057-ninth",
    name: "c-0057 with its top turn removed",
    group: "turn",
    c: "-3053/462",
    Ox: ["9/32", "-475/96", "2735/32", "-84321/224", "2349/4"],
    Ey: ["-85/16", "75/32", "-79/32", "-1851/32", "2025/32"],
    note: "degree 9: the top turn carries the crossings, so the knot disappears",
  },
];


// ---------------------------------------------------------------- memo
//
// A page renders the same curves on every dev request, and the crossing search
// is the expensive part. The results depend only on the curve, so they are kept.
const memo = new Map<string, unknown>();

function curveKey(prefix: string, c: Curve): string {
  return [
    prefix,
    c.x?.join(",") ?? "",
    c.y?.join(",") ?? "",
    c.Ox?.join(",") ?? "",
    c.Ey?.join(",") ?? "",
    c.c ?? "",
    c.domain?.join(",") ?? "",
  ].join("|");
}

function memoised<T>(key: string, make: () => T): T {
  if (memo.has(key)) return memo.get(key) as T;
  const value = make();
  memo.set(key, value);
  return value;
}

// ---------------------------------------------------------------- PH test
//
// A curve has rows p and q exactly when x'^2 + y'^2 is the square of a
// polynomial. That square root is p^2 + q^2, and then
//     p^2 = (S + x') / 2,      q^2 = (S - x') / 2.
// If those are not squares, no p and q exist and the page says so.

function isqrt(n: bigint): bigint {
  if (n < 0n) throw new Error("negative");
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
}

function trimZero(a: Frac[]): Frac[] {
  const b = a.slice();
  while (b.length > 1 && b[b.length - 1].n === 0n) b.pop();
  return b;
}

function polyMul(a: Frac[], b: Frac[]): Frac[] {
  const out: Frac[] = Array.from({ length: a.length + b.length - 1 }, () => frac(0n));
  for (let i = 0; i < a.length; i++) {
    if (a[i].n === 0n) continue;
    for (let j = 0; j < b.length; j++) out[i + j] = add(out[i + j], mul(a[i], b[j]));
  }
  return trimZero(out);
}

function polyAddF(a: Frac[], b: Frac[]): Frac[] {
  const n = Math.max(a.length, b.length);
  return trimZero(Array.from({ length: n }, (_, i) => add(a[i] ?? frac(0n), b[i] ?? frac(0n))));
}

const polyNeg = (a: Frac[]): Frac[] => a.map((v) => frac(-v.n, v.d));
const polySubF = (a: Frac[], b: Frac[]): Frac[] => polyAddF(a, polyNeg(b));
const polyScaleF = (a: Frac[], k: Frac): Frac[] => trimZero(a.map((v) => mul(v, k)));
const polyDerivF = (a: Frac[]): Frac[] =>
  a.length <= 1 ? [frac(0n)] : trimZero(a.slice(1).map((v, i) => mul(v, frac(BigInt(i + 1)))));

function polyEqual(a: Frac[], b: Frac[]): boolean {
  const x = trimZero(a);
  const y = trimZero(b);
  if (x.length !== y.length) return false;
  return x.every((v, i) => v.n * y[i].d === y[i].n * v.d);
}

function sqrtFrac(q: Frac): Frac | null {
  if (q.n < 0n) return null;
  const rn = isqrt(q.n);
  const rd = isqrt(q.d);
  if (rn * rn !== q.n || rd * rd !== q.d) return null;
  return frac(rn, rd);
}

/** s with s*s == f, or null when f is not a square of a rational polynomial */
function polySqrt(f: Frac[]): Frac[] | null {
  const c = trimZero(f);
  if (c.length === 1 && c[0].n === 0n) return [frac(0n)];
  const n = c.length - 1;
  if (n % 2 !== 0) return null;
  const m = n / 2;
  const s: Frac[] = Array.from({ length: m + 1 }, () => frac(0n));
  const top = sqrtFrac(c[n]);
  if (!top) return null;
  s[m] = top;
  const twoTop = mul(frac(2n), top);
  for (let j = m - 1; j >= 0; j--) {
    let acc = frac(0n);
    for (let i = j + 1; i < m; i++) {
      const k = m + j - i;
      if (i < k) acc = add(acc, mul(frac(2n), mul(s[i], s[k])));
      else if (i === k) acc = add(acc, mul(s[i], s[i]));
    }
    const rest = sub(c[m + j], acc);
    s[j] = frac(rest.n * twoTop.d, rest.d * twoTop.n);
  }
  return polyEqual(polyMul(s, s), c) ? s : null;
}

const ratText = (f: Frac): string => (f.d === 1n ? `${f.n}` : `${f.n}/${f.d}`);

/** the position rows of any curve, exactly, monomial in t */
export function positionRows(c: Curve): { x: Frac[]; y: Frac[] } {
  if (c.x && c.y) return { x: asFracs(c.x), y: asFracs(c.y) };
  const one = frac(1n);
  const w: Frac[] = [frac(-1n), frac(2n)]; // 2t - 1
  const pow = (k: number): Frac[] => {
    let out: Frac[] = [one];
    for (let i = 0; i < k; i++) out = polyMul(out, w);
    return out;
  };
  const build = (rows: Rat[], odd: boolean): Frac[] => {
    let out: Frac[] = [frac(0n)];
    asFracs(rows).forEach((v, k) => {
      out = polyAddF(out, polyScaleF(pow(2 * k + (odd ? 1 : 0)), v));
    });
    return out;
  };
  const x = build(c.Ox!, true);
  const y = build(c.Ey!, false);
  if (c.c) x[0] = add(x[0] ?? frac(0n), parseRat(c.c));
  return { x: trimZero(x), y: trimZero(y) };
}

export interface PhFactor {
  p: Rat[];
  q: Rat[];
}

export function phFactor(c: Curve): PhFactor | null {
  const { x, y } = positionRows(c);
  const xp = polyDerivF(x);
  const yp = polyDerivF(y);
  const S = polySqrt(polyAddF(polyMul(xp, xp), polyMul(yp, yp)));
  if (!S) return null;
  const half = frac(1n, 2n);
  const p = polySqrt(polyScaleF(polyAddF(S, xp), half));
  const q = polySqrt(polyScaleF(polySubF(S, xp), half));
  if (!p || !q) return null;
  for (const sign of [1n, -1n]) {
    const qq = sign === 1n ? q : polyNeg(q);
    if (polyEqual(polyScaleF(polyMul(p, qq), frac(2n)), yp)) {
      return { p: p.map(ratText), q: qq.map(ratText) };
    }
  }
  return null;
}

// ---------------------------------------------------------------- text

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = (n: number): string => String(n).split("").map((d) => SUP[d] ?? d).join("");

/** a polynomial in one letter, exact fractions, signs written as + / − */
export function polyText(rows: Rat[], letter: string): string {
  const fs = asFracs(rows);
  const parts: string[] = [];
  for (let k = fs.length - 1; k >= 0; k--) {
    const v = fs[k];
    if (v.n === 0n) continue;
    const neg = v.n < 0n;
    const abs = frac(neg ? -v.n : v.n, v.d);
    const coef = abs.d === 1n && abs.n === 1n ? "" : ratText(abs);
    const power = k === 0 ? "" : k === 1 ? letter : letter + sup(k);
    let body = coef && power ? `${coef}${power}` : coef + power;
    if (!body) body = "1"; // a lone 1 has no coefficient to print and no power to carry it
    parts.push((parts.length === 0 ? (neg ? "−" : "") : neg ? " − " : " + ") + body);
  }
  return parts.length ? parts.join("") : "0";
}

export interface FormulaText {
  x: string;
  y: string;
  note: string;
  /** the factored line, when the curve was built from roots */
  xFactored?: string;
  yFactored?: string;
  /** the expanded monomial line, shown small beside the factored one */
  xExpanded?: string;
  yExpanded?: string;
}

/** "t(t² − 4)(t² − 16)(t² − 36)" from the roots 2, 4, 6 */
function factoredFromRoots(roots: number[], lead = 1, withT = true): string {
  const head = lead === 1 ? (withT ? "t" : "") : `${lead}${withT ? "t" : ""}`;
  return head + roots.map((r) => `(t² − ${r * r})`).join("");
}

export function formulaText(c: Curve): FormulaText {
  if (c.xRoots || c.yRoots) {
    return {
      x: c.xRoots ? factoredFromRoots(c.xRoots, c.xLead ?? 1, c.xT ?? true) : polyText(c.x!, "t"),
      y: c.yRoots ? factoredFromRoots(c.yRoots, 1, c.yT ?? false) : polyText(c.y!, "t"),
      note: "factored in t; the roots are the construction",
      xFactored: c.xRoots ? factoredFromRoots(c.xRoots, c.xLead ?? 1, c.xT ?? true) : undefined,
      yFactored: c.yRoots ? factoredFromRoots(c.yRoots, 1, c.yT ?? false) : undefined,
      xExpanded: polyText(c.x!, "t"),
      yExpanded: polyText(c.y!, "t"),
    };
  }
  if (c.Ox && c.Ey) {
    const cx = c.c ? parseRat(c.c) : frac(0n);
    const cText = cx.n === 0n ? "" : ratText(cx) + " + ";
    return {
      x: `${cText}w·( ${polyText(c.Ox, "u")} )`,
      y: polyText(c.Ey, "u"),
      note: "w = 2t − 1, u = w²",
    };
  }
  return { x: polyText(c.x!, "t"), y: polyText(c.y!, "t"), note: "monomial in t" };
}

// ---------------------------------------------------------------- speed plot

export interface SpeedPlot {
  path: string;
  width: number;
  height: number;
  min: number;
  max: number;
  minT: number;
  ratio: number;
  minX: number;
  minY: number;
}

/** |r'(t)| drawn as a cubic chain, normalised to the box */
export function speedFigure(c: Curve, width = 320, height = 90): SpeedPlot {
  const nc = numericCurve(c);
  const [lo, hi] = c.domain ?? [0, 1];
  const N = 240;
  const ts: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = lo + ((hi - lo) * i) / N;
    ts.push(t);
    vs.push(speedAt(nc, t));
  }
  const max = Math.max(...vs);
  const min = Math.min(...vs);
  const ratio = max / Math.max(min, 1e-12);
  const padT = 24, padB = 14, padL = 26, padR = 10;
  const px = (t: number) => padL + ((t - lo) / (hi - lo)) * (width - padL - padR);
  const py = (v: number) => height - padB - (v / max) * (height - padT - padB);
  const pts = ts.map((t, i) => [px(t), py(vs[i])] as [number, number]);
  const minI = vs.indexOf(min);
  return {
    path: catmullRom(pts),
    width, height, min, max,
    minT: ts[minI], ratio,
    minX: px(ts[minI]), minY: py(min),
  };
}

// ---------------------------------------------------------------- from roots

/**
 * x = lead * t * prod(t^2 - r^2)  (withT)  or  y = lead * prod(t^2 - r^2).
 * Coefficients ascending, as exact integer strings.
 */
export function polyFromRoots(roots: number[], lead = 1, withT = false): Rat[] {
  let p: number[] = withT ? [0, lead] : [lead];
  for (const r of roots) {
    const q = [-r * r, 0, 1];
    const out = new Array(p.length + q.length - 1).fill(0);
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) out[i + j] += p[i] * q[j];
    p = out;
  }
  while (p.length > 1 && p[p.length - 1] === 0) p.pop();
  return p.map((v) => String(v));
}

export interface RootCurve {
  uid: string;
  name: string;
  group?: "main" | "expand" | "turn" | "table";
  domain: [number, number];
  xRoots: number[];
  yRoots: number[];
  xLead?: number;
  xT?: boolean;
  yT?: boolean;
  note?: string;
}

/** a curve built from the roots the pasted theory places */
export function curveFromRoots(cfg: RootCurve): Curve {
  return {
    ...cfg,
    x: polyFromRoots(cfg.xRoots, cfg.xLead ?? 1, cfg.xT ?? true),
    y: polyFromRoots(cfg.yRoots, 1, cfg.yT ?? false),
  };
}

// ---------------------------------------------------------------- zoom

export interface ZoomWindow {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * The curve inside a chosen window of the plane, drawn at more stations so the
 * detail stays smooth. This is a view of the same curve: nothing is scaled in
 * the data, and a change to the coefficients moves the zoom with it.
 */
export function zoomFigure(
  c: Curve,
  win: ZoomWindow,
  width = 640,
  height = 440,
  pad = 40,
  fast = false,
): Figure {
  const [lo, hi] = c.domain ?? [0, 1];
  const N = fast ? 700 : 1200;
  const ncFast = numericCurve(c);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= N; i++) {
    const t = lo + ((hi - lo) * i) / N;
    let x: number;
    let y: number;
    if (fast) {
      x = polyAtD(ncFast.x, t);
      y = polyAtD(ncFast.y, t);
    } else {
      const p = pointExact(c, { n: BigInt(Math.round(t * 1e9)), d: 1000000000n });
      x = toNumber(p.x);
      y = toNumber(p.y);
    }
    // clamp far-out points so the path does not blow up the numbers; the SVG
    // viewport clips anyway, but huge coordinates make the string enormous.
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    x = clamp(x, win.x0 - (win.x1 - win.x0), win.x1 + (win.x1 - win.x0));
    y = clamp(y, win.y0 - (win.y1 - win.y0), win.y1 + (win.y1 - win.y0));
    pts.push([x, y]);
  }
  const nc = numericCurve(c);
  const cs = crossings(nc, c.domain ?? [0, 1], 96);

  // one scale for both axes: a zoom must not stretch the curve
  const s = Math.min((width - 2 * pad) / (win.x1 - win.x0), (height - 2 * pad) / (win.y1 - win.y0));
  const usedW = (win.x1 - win.x0) * s;
  const usedH = (win.y1 - win.y0) * s;
  const offX = (width - usedW) / 2;
  const offY = (height - usedH) / 2;
  // +y up: flip at output, here, once.
  const px = (x: number) => offX + (x - win.x0) * s;
  const py = (y: number) => height - offY - (y - win.y0) * s;

  const path = catmullRom(pts.map(([x, y]) => [px(x), py(y)]));
  const dots = cs
    .map(([a]) => ({ x: polyAtD(nc.x, a), y: polyAtD(nc.y, a) }))
    .filter((p) => p.x >= win.x0 && p.x <= win.x1 && p.y >= win.y0 && p.y <= win.y1)
    .map((p) => ({ x: px(p.x), y: py(p.y) }));

  return {
    path,
    dots,
    width,
    height,
    px,
    py,
    scale: s,
    mirror: null,
    mirrorX: null,
    x0: win.x0,
    x1: win.x1,
    y0: win.y0,
    y1: win.y1,
  };
}

// ---------------------------------------------------------------- share drawn

export interface ArcPlot {
  path: string;
  width: number;
  height: number;
  /** share of the drawing completed by t = 0.1, in percent */
  atTen: number;
  /** share completed by the middle of the range, in percent */
  atMid: number;
  midX: number;
  midY: number;
}

/**
 * The share of the curve's length drawn so far, against t. A steep start means
 * the long arms are laid down at the ends of the range and the middle only
 * crawls through the knot — which is what the speed strip shows but hides.
 */
export function arcFigure(c: Curve, width = 320, height = 90): ArcPlot {
  const nc = numericCurve(c);
  const [lo, hi] = c.domain ?? [0, 1];
  const N = 1200;
  const cum: number[] = [0];
  let total = 0;
  let px = polyAtD(nc.x, lo);
  let py = polyAtD(nc.y, lo);
  for (let i = 1; i <= N; i++) {
    const t = lo + ((hi - lo) * i) / N;
    const x = polyAtD(nc.x, t);
    const y = polyAtD(nc.y, t);
    total += Math.hypot(x - px, y - py);
    cum.push(total);
    px = x;
    py = y;
  }
  const padT = 20, padB = 16, padL = 26, padR = 10;
  const pxOf = (t: number) => padL + ((t - lo) / (hi - lo)) * (width - padL - padR);
  const pyOf = (v: number) => height - padB - v * (height - padT - padB);
  const pts = cum.map((v, i) => [pxOf(lo + ((hi - lo) * i) / N), pyOf(v / (total || 1))] as [number, number]);
  const share = (t: number) => (100 * cum[Math.min(N, Math.max(0, Math.round(((t - lo) / (hi - lo)) * N)))]) / (total || 1);
  const midT = lo + (hi - lo) / 2;
  return {
    path: catmullRom(pts),
    width,
    height,
    atTen: share(lo + (hi - lo) * 0.1),
    atMid: share(midT),
    midX: pxOf(midT),
    midY: pyOf(share(midT) / 100),
  };
}

// ---------------------------------------------------------------- tangent

export interface AnglePlot {
  path: string;
  width: number;
  height: number;
  /** net turn of the tangent over the range, in turns */
  turns: number;
  /** accumulated turn, counting every reversal: the snaking, in turns */
  variation: number;
  min: number;
  max: number;
}

/**
 * The tangent direction against t, unwrapped and measured in turns. This is the
 * curve's character: a plane curve is fixed up to rigid motion by how its
 * tangent turns, and for the speed-first family the tangent is twice the angle
 * of w = p + iq, so this strip is the path of w's argument.
 */
export function angleFigure(c: Curve, width = 640, height = 96): AnglePlot {
  const nc = numericCurve(c);
  const [lo, hi] = c.domain ?? [0, 1];
  const N = 1200;
  const h = 1e-6;
  const raw: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = lo + ((hi - lo) * i) / N;
    const vx = (polyAtD(nc.x, t + h) - polyAtD(nc.x, t - h)) / (2 * h);
    const vy = (polyAtD(nc.y, t + h) - polyAtD(nc.y, t - h)) / (2 * h);
    raw.push(Math.atan2(vy, vx));
  }
  const un: number[] = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    let d = raw[i] - raw[i - 1];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    un.push(un[i - 1] + d);
  }
  const turns = (un[un.length - 1] - un[0]) / (2 * Math.PI);
  let total = 0;
  for (let i = 1; i < un.length; i++) total += Math.abs(un[i] - un[i - 1]);
  const variation = total / (2 * Math.PI);
  const min = Math.min(...un) / (2 * Math.PI);
  const max = Math.max(...un) / (2 * Math.PI);
  const span = max - min || 1;
  const padT = 18, padB = 16, padL = 26, padR = 10;
  const px = (i: number) => padL + (i / N) * (width - padL - padR);
  const py = (v: number) => height - padB - ((v / (2 * Math.PI) - min) / span) * (height - padT - padB);
  const pts = un.map((v, i) => [px(i), py(v)] as [number, number]);
  return { path: catmullRom(pts), width, height, turns, variation, min, max };
}

// ---------------------------------------------------------------- speed first

const polyIntegralF = (a: Frac[]): Frac[] => [
  frac(0n),
  ...a.map((v, i) => frac(v.n, v.d * BigInt(i + 1))),
];

/** the curve whose speed is w = p + iq:  x′ = p² − q², y′ = 2pq */
export function speedCurve(pAxis: Rat[], qAxisRows: Rat[]): Curve {
  const p = asFracs(pAxis);
  const q = asFracs(qAxisRows);
  const xp = polySubF(polyMul(p, p), polyMul(q, q));
  const yp = polyScaleF(polyMul(p, q), frac(2n));
  return {
    uid: "speed",
    name: "speed",
    domain: [0, 1],
    x: polyIntegralF(xp).map(ratText),
    y: polyIntegralF(yp).map(ratText),
  };
}

/** q = scale · Π (t − r), the flat spots and the amplitude */
export function qAxis(roots: Rat[], scale: number): Rat[] {
  let q: Frac[] = [frac(1n)];
  for (const r of roots) {
    const v = parseRat(r);
    q = polyMul(q, [frac(-v.n, v.d), frac(1n)]);
  }
  const k =
    Number.isInteger(scale) && Math.abs(scale) < 1e9
      ? frac(BigInt(scale))
      : frac(BigInt(Math.round(scale * 1000)), 1000n);
  return polyScaleF(q, k).map(ratText);
}

// ---------------------------------------------------------------- loops
//
// A loop is a run of the curve in which the tangent turns most of a circle
// without reversing. Its radius is 1 / the mean curvature over the run, which is
// the "semi constant k" reading: a rounder loop has a bigger radius and a
// steadier kappa.

export interface LoopRun {
  from: number;
  to: number;
  /** net turn of the tangent over the run, in turns (signed) */
  turn: number;
  /** mean curvature over the run */
  kappa: number;
  /** 1 / kappa, the radius a circle of that curvature would have */
  radius: number;
  /** relative spread of kappa: small is round */
  spread: number;
  /** flat spots (roots of q) sitting inside the run */
  spots: number;
}

export function loopRuns(c: Curve, minTurn = 0.6, N = 3000, roots: Rat[] = []): LoopRun[] {
  const key = `${curveKey("l", c)}|${minTurn}|${N}|${roots.join(",")}`;
  return memoised(key, () => loopRunsRaw(c, minTurn, N, roots));
}

function loopRunsRaw(c: Curve, minTurn = 0.6, N = 3000, roots: Rat[] = []): LoopRun[] {
  const nc = numericCurve(c);
  const der = (a: number[]) => a.slice(1).map((v, i) => v * (i + 1));
  const xd = der(nc.x), yd = der(nc.y), xdd = der(xd), ydd = der(yd);
  const [lo, hi] = c.domain ?? [0, 1];

  // the tangent from the analytic derivative, then a light smooth so a nearly
  // straight stretch does not produce a burst of spurious reversals
  const raw: number[] = [];
  const kap: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = lo + ((hi - lo) * i) / N;
    const vx = polyAtD(xd, t);
    const vy = polyAtD(yd, t);
    const ax = polyAtD(xdd, t);
    const ay = polyAtD(ydd, t);
    const s = Math.hypot(vx, vy);
    raw.push(Math.atan2(vy, vx));
    kap.push(s < 1e-9 ? 0 : Math.abs(vx * ay - vy * ax) / (s * s * s));
  }
  const th = raw.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let k = -2; k <= 2; k++) {
      const j = i + k;
      if (j < 0 || j >= raw.length) continue;
      // smooth in the unwrapped sense: take the nearest representative
      let v = raw[j];
      while (v - raw[i] > Math.PI) v -= 2 * Math.PI;
      while (v - raw[i] < -Math.PI) v += 2 * Math.PI;
      sum += v;
      n += 1;
    }
    return sum / n;
  });

  const un: number[] = [th[0]];
  for (let i = 1; i < th.length; i++) {
    let d = th[i] - th[i - 1];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    un.push(un[i - 1] + d);
  }

  // split only where the direction really changes: a sign change after a
  // meaningful arc, so noise inside a straight stretch cannot split a run
  const STEP = 0.02; // turns
  const runs: Array<[number, number]> = [];
  let startIdx = 0;
  let acc = 0;
  let sign = 0;
  for (let i = 1; i < un.length; i++) {
    const d = un[i] - un[i - 1];
    const sgn = Math.sign(d);
    if (sgn !== 0 && sign !== 0 && sgn !== sign && Math.abs(acc) > STEP) {
      runs.push([startIdx, i - 1]);
      startIdx = i - 1;
      acc = 0;
    }
    sign = sgn !== 0 ? sgn : sign;
    acc += d;
  }
  runs.push([startIdx, un.length - 1]);

  const out: LoopRun[] = [];
  for (const [a, b] of runs) {
    const turn = (un[b] - un[a]) / (2 * Math.PI);
    if (Math.abs(turn) < minTurn) continue;
    // weight by arc length, so a change of clock cannot move the radius
    const ks: number[] = [];
    const ds: number[] = [];
    for (let i = a; i <= b; i++) {
      ks.push(kap[i]);
      if (i > a) {
        const t0 = lo + ((hi - lo) * (i - 1)) / N;
        const t1 = lo + ((hi - lo) * i) / N;
        ds.push(Math.hypot(polyAtD(nc.x, t1) - polyAtD(nc.x, t0), polyAtD(nc.y, t1) - polyAtD(nc.y, t0)));
      }
    }
    const tot = ds.reduce((x, y) => x + y, 0) || 1;
    const mean = ks.slice(1).reduce((x, y, i) => x + y * ds[i], 0) / tot;
    const sd = Math.sqrt(ks.slice(1).reduce((x, y, i) => x + (y - mean) ** 2 * ds[i], 0) / tot) / (mean || 1);
    const from = lo + ((hi - lo) * a) / N;
    const to = lo + ((hi - lo) * b) / N;
    const spots = roots.filter((r) => {
      const v = Number(parseRat(r).n) / Number(parseRat(r).d);
      return v >= from && v <= to;
    }).length;
    out.push({
      from,
      to,
      turn,
      kappa: mean,
      radius: mean > 1e-9 ? 1 / mean : Infinity,
      spread: sd,
      spots,
    });
  }
  return out;
}

// ---------------------------------------------------------------- composed

/** Chebyshev coefficients, ascending */
export function chebyshevRows(n: number): Rat[] {
  let a: number[] = [1];
  if (n === 0) return a.map(String);
  let b: number[] = [0, 1];
  if (n === 1) return b.map(String);
  for (let k = 2; k <= n; k++) {
    const s = [0, ...b.map((v) => 2 * v)];
    const next = new Array(Math.max(s.length, a.length)).fill(0);
    for (let i = 0; i < s.length; i++) next[i] += s[i];
    for (let i = 0; i < a.length; i++) next[i] -= a[i];
    a = b;
    b = next;
  }
  return b.map(String);
}

/** substitute g into p, exact */
export function composeRat(p: Rat[], g: Rat[]): Rat[] {
  const gf = g.map(parseRat);
  let out: Frac[] = [frac(0n)];
  for (let i = p.length - 1; i >= 0; i--) {
    out = polyMul(out, gf);
    out[0] = add(out[0], parseRat(p[i]));
  }
  return out.map(ratText);
}

export interface ComposedSpec {
  a: number;
  b: number;
  /** the bend, as a fraction like "1/2" or "2" */
  c: Rat;
  /** extra end stretch, as a fraction, applied as + s·t^8 */
  stretch?: Rat;
}

/**
 * x = T_a(g(t)), y = T_b(t) with g(t) = (t + c t³)/(1 + c) + stretch·t⁸.
 * The bend is on x only: on both coordinates it would be a change of clock and
 * the shape would not move at all.
 */
export function composedCurve(spec: ComposedSpec): Curve {
  const c = parseRat(spec.c);
  const one = frac(1n);
  const denom = add(one, c);
  const g: Frac[] = [frac(0n), divFrac(one, denom), frac(0n), divFrac(c, denom)];
  if (spec.stretch) {
    const s = parseRat(spec.stretch);
    while (g.length <= 8) g.push(frac(0n));
    g[8] = add(g[8], s);
  }
  const gR = g.map(ratText);
  const x = composeRat(chebyshevRows(spec.a), gR);
  const y = chebyshevRows(spec.b);
  return { uid: `c${spec.a}-${spec.b}`, name: `T${spec.a}, T${spec.b}`, domain: [-1, 1], x, y };
}

function divFrac(a: Frac, b: Frac): Frac {
  return frac(a.n * b.d, a.d * b.n);
}

// ---------------------------------------------------------------- blends

export interface BlendSpec {
  /** the axis that is blended */
  axis: "x" | "y";
  /** the base Chebyshev order */
  base: number;
  /** the order added */
  add: number;
  /** weight of the added term: kNum / kDen */
  kNum: number;
  kDen: number;
  /** the order of the untouched axis */
  other: number;
}

/**
 * x = T_base + k·T_add, y = T_other (or the same with the axes swapped).
 * Both terms have the parity of their order, so a same-parity blend keeps the
 * mirror and an opposite-parity one breaks it — which is the whole point of the
 * slider.
 */
export function blendCurve(spec: BlendSpec): Curve {
  const baseRows = chebyshevRows(spec.base).map(parseRat);
  const addRows = chebyshevRows(spec.add).map(parseRat);
  const n = Math.max(baseRows.length, addRows.length);
  const blended: Frac[] = [];
  for (let i = 0; i < n; i++) {
    const b = baseRows[i] ?? frac(0n);
    const a = addRows[i] ?? frac(0n);
    blended.push(add(b, frac(a.n * BigInt(spec.kNum), a.d * BigInt(spec.kDen))));
  }
  const rows = blended.map(ratText);
  const other = chebyshevRows(spec.other);
  return spec.axis === "x"
    ? { uid: "blend", name: "blend", domain: [-1, 1], x: rows, y: other }
    : { uid: "blend", name: "blend", domain: [-1, 1], x: other, y: rows };
}

// ---------------------------------------------------------------- pasted edits

/** x(t) → x(g(t)) with g = (t + c·t³/R²)/(1+c), which maps [−R,R] onto itself */
export function bendRows(rows: Rat[], c: Rat, radius: number): Rat[] {
  const cc = parseRat(c);
  const den = add(frac(1n), cc);
  const g = [frac(0n), divFrac(frac(1n), den), frac(0n), divFrac(cc, mul(den, frac(BigInt(radius * radius))))];
  return composeRat(rows, g.map(ratText));
}

/** add k·t^power to a row, exact */
export function addTermRows(rows: Rat[], power: number, k: Rat): Rat[] {
  const out = rows.map(parseRat);
  while (out.length <= power) out.push(frac(0n));
  out[power] = add(out[power], parseRat(k));
  return out.map(ratText);
}

/** multiply every coefficient of a row by k, exact */
export function scaleRows(rows: Rat[], k: Rat): Rat[] {
  const kk = parseRat(k);
  return rows.map((r) => {
    const v = parseRat(r);
    return ratText(frac(v.n * kk.n, v.d * kk.d));
  });
}
