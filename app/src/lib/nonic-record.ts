// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
/**
 * A nonic's save record: ten points and a name to one curve, exact.
 *
 * The operator, 2026-12-01: "app/src/lib/nonic-record.ts — ten points and a name to
 * a record, the exact formula in both forms, and the name/uid plan". The rules are
 * `state/DESK-STANDARD-int.md`; the name and uid rules are the tune desk's, copied
 * here deliberately so a reader sees them beside the record they protect.
 *
 * Everything in this file is pure: no file, no database, no network. `planNonic`
 * answers "may this be saved, and as what"; the route writes it.
 *
 * Units, and the two sets of numbers, named once.
 *
 * - **the design points**: the ten control points, on the store grid, 72,900 units to
 *   the pad pixel. They are where the operator put the dots, and they are what a
 *   later edit moves.
 * - **the curve coefficients**: the same curve in the power basis, exact integers in
 *   the same units. They are the curve; a point of the curve at `t = p/q` is these
 *   coefficients evaluated there, with denominator dividing `q⁹`.
 *
 * The two are not copies of one object: one is the drawing's handles, the other is
 * the formula. Both are stored, each labelled by the record's `labels` block, and
 * the axes block names the ruler the integers are measured on.
 */

export type Point = [number, number];

/** One pad pixel in store units. */
export const STORE_PER_PX = 72_900;
export const STORE_WIDTH = 1024 * STORE_PER_PX; // 74,649,600
export const STORE_HEIGHT = 729 * STORE_PER_PX; // 53,144,100
export const DEGREE = 9;

/** A small exact fraction; the denominators here never pass 512. */
type Frac = { n: number; d: number };

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const frac = (n: number, d = 1): Frac => {
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d) || 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
};
const add = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const isZero = (a: Frac): boolean => a.n === 0;
const show = (a: Frac): string => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`);

/** Binomial coefficients, small and exact. */
const choose = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  let c = 1;
  for (let i = 0; i < k; i += 1) c = (c * (n - i)) / (i + 1);
  return Math.round(c);
};

/** Ten pad pixels to the store grid, whole numbers. */
export function toStore(points: Point[]): Point[] {
  return points.map(([x, y]) => [Math.round(x * STORE_PER_PX), Math.round(y * STORE_PER_PX)]);
}

/** Bernstein control points to power-basis coefficients, exactly (they stay whole). */
export function monomial(points: Point[]): { x: number[]; y: number[] } {
  const n = points.length - 1;
  const axis = (k: number): number[] => {
    const out = new Array<number>(n + 1).fill(0);
    for (let i = 0; i <= n; i += 1) {
      // a_i = C(n,i) * sum_j (-1)^(i-j) C(i,j) P_j
      let sum = 0;
      for (let j = 0; j <= i; j += 1) {
        sum += (j % 2 === i % 2 ? 1 : -1) * choose(i, j) * points[j][k];
      }
      out[i] = choose(n, i) * sum;
    }
    return out;
  };
  return { x: axis(0), y: axis(1) };
}

/** The tangent rows a stored curve keeps: the derivative of the position. */
export function speedRows(points: Point[]): { speedX: number[]; speedY: number[] } {
  const { x, y } = monomial(points);
  const d = (row: number[]): number[] => row.slice(1).map((c, i) => c * (i + 1));
  return { speedX: d(x), speedY: d(y) };
}

/** B(1/2): the middle of the curve, exactly. */
export function middle(points: Point[]): [Frac, Frac] {
  const n = points.length - 1;
  const axis = (k: number): Frac => {
    let sum = frac(0);
    for (let i = 0; i <= n; i += 1) sum = add(sum, frac(choose(n, i) * points[i][k], 2 ** n));
    return sum;
  };
  return [axis(0), axis(1)];
}

export type NonicFormula = {
  format: "curve-lab.nonic-formula/1";
  /** The curve as made: the power basis in store units, exact integers. */
  plain: string;
  /** The same curve with B(1/2) taken to the origin. */
  centred: string;
  /** The middle, which `centred` was shifted by: `centred + offset = plain`. */
  offset: [string, string];
  /** x(0), y(0): where the curve starts. */
  origin: [string, string];
  source: string;
};

export function formulaOf(storePoints: Point[]): NonicFormula {
  const { x, y } = monomial(storePoints);
  const [midX, midY] = middle(storePoints);
  const flat = (row: number[]): Frac[] => row.map((c) => frac(c));
  const shifted = (row: number[], mid: Frac): Frac[] => [
    sub(frac(row[0]), mid),
    ...row.slice(1).map((c) => frac(c)),
  ];
  const text = (row: Frac[], name: string): string => {
    const terms: string[] = [];
    row.forEach((c, k) => {
      if (isZero(c)) return;
      const magnitude = { n: Math.abs(c.n), d: c.d };
      const value = k === 0 ? show(magnitude) : magnitude.n === magnitude.d ? "" : show(magnitude);
      const power = k === 0 ? "" : k === 1 ? "t" : `t^${k}`;
      const sign = c.n < 0 ? "−" : terms.length ? "+" : "";
      terms.push(`${sign}${value}${power}`.trim());
    });
    return `${name}(t) = ${terms.length ? terms.join(" ") : "0"}`;
  };
  return {
    format: "curve-lab.nonic-formula/1",
    plain: `${text(flat(x), "x")};  ${text(flat(y), "y")}`,
    centred: `${text(shifted(x, midX), "x")};  ${text(shifted(y, midY), "y")}`,
    offset: [show(midX), show(midY)],
    origin: [`${storePoints[0][0]}`, `${storePoints[0][1]}`],
    source: "nonic lab, ten control points on the store grid",
  };
}

// The origin is the first control point, so both forms name it and neither drops it.
// (kept as a comment because `origin` above is read from the points directly)

/** The formula text a reader sees: the Bernstein sum, as the save file prints it. */
export function bernsteinText(points: Point[]): string {
  const n = DEGREE;
  const pair = (p: Point): string => `(${p[0]},${p[1]})`;
  const terms = points.map((p, i) => {
    const weight = choose(n, i);
    const front = i === 0 ? "(1-t)^9" : i === n ? "t^9" : `${weight}(1-t)^${n - i}t^${i === 1 ? "" : i}`;
    return `${front}${pair(p)}`;
  });
  return `B(t) = ${terms.join(" + ")}, 0 <= t <= 1`;
}

/** The drawn curve: the ten points, sampled. The samples are the picture, not the curve. */
export function samplePath(points: Point[], steps = 360): Point[] {
  const out: Point[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    let row = points.map(([x, y]) => [x, y] as Point);
    while (row.length > 1) {
      const next: Point[] = [];
      for (let i = 0; i < row.length - 1; i += 1) {
        next.push([
          row[i][0] * (1 - t) + row[i + 1][0] * t,
          row[i][1] * (1 - t) + row[i + 1][1] * t,
        ]);
      }
      row = next;
    }
    out.push([row[0][0], row[0][1]]);
  }
  return out;
}

/** The ten points divided by their common divisor: the coarsest whole numbers, and the grid. */
export function wholeNumber(storePoints: Point[]): { grid: number; points: Point[] } {
  let g = 0;
  for (const [x, y] of storePoints) g = gcd(g, gcd(Math.abs(Math.round(x)), Math.abs(Math.round(y))));
  if (g === 0) g = 1;
  return { grid: g, points: storePoints.map(([x, y]) => [Math.round(x / g), Math.round(y / g)] as Point) };
}

export type Taken = Map<string, { uid: string; name: string } | null>;

/** Sanitise a typed name the way every desk does. */
export function safeName(name: string): string {
  return String(name || "")
    .replace(/(\d+)\s*\/\s*(\d+)/g, "$1of$2")
    .toLowerCase()
    .replace(/_/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const letters = (index: number): string => {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    n -= 1;
    out = String.fromCharCode(97 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
};

export function nextUid(root: string, taken: Set<string>): string {
  for (let i = 0; i < 702; i += 1) {
    const uid = `${root}${letters(i)}`;
    if (!taken.has(uid)) return uid;
  }
  throw new Error(`every suffix on ${root} is used`);
}

export type PlanInput = {
  points: Point[]; // pad pixels, y up
  name: string;
  baseUid: string;
  baseName?: string;
  /** A tile rotated to a standard frame: the points before the rotation. */
  original?: Point[];
  /** How the rotation was made: leg, grid, chord, angle, matrix, snap move. */
  regular?: Record<string, unknown>;
  /** The display rotation, when the curve is not stored as drawn. */
  transform?: Record<string, unknown>;
  /** The coordinate lattice: "square" (x, y) or "triangle" (a, b). */
  lattice?: string;
  taken: Taken;
  uids: Set<string>;
};

export type Plan =
  | { ok: true; uid: string; name: string; record: Record<string, unknown> }
  | { ok: false; status: number; error: string };

export function planNonic({ points, name, baseUid, baseName, original, regular, transform, lattice, taken, uids }: PlanInput): Plan {
  if (!Array.isArray(points) || points.length !== 10) {
    return { ok: false, status: 400, error: "a nonic needs exactly ten points" };
  }
  // A control point may sit outside the pad: the view can be fitted to the handles, and a
  // handle can be dragged past the edge. What it may not be is missing or absurd
  // (operator, 2026-12-03: "it says every point must sit on the pad" — for a curve whose
  // handles were outside it). The record's axes.extent says where the points are.
  const SANE = 100_000;
  if (points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > SANE || Math.abs(y) > SANE)) {
    return { ok: false, status: 400, error: "every point must be a finite number; a coordinate over 100,000 is refused" };
  }
  const chosen = safeName(name);
  if (!chosen) return { ok: false, status: 400, error: "a new curve needs a name; type one in the name box" };

  const owner = taken.get(chosen.toLowerCase());
  if (owner !== undefined) {
    const where = owner ? `${owner.uid} (${owner.name})` : "a desk row";
    return { ok: false, status: 409, error: `name "${chosen}" is already used by ${where}` };
  }
  if (uids.has(chosen))
    return { ok: false, status: 409, error: `"${chosen}" is a curve id; choose another name` };

  const root = String(baseUid || "").trim() || "c-0001";
  const uid = nextUid(root, new Set([...uids]));
  const store = toStore(points);
  const { speedX, speedY } = speedRows(store);
  const whole = wholeNumber(store);
  // a triangular tile's exact points are (a, b); its drawing is the projection
  const display = lattice === "triangle"
    ? points.map(([a, b]) => [a - b / 2, (Math.sqrt(3) / 2) * b] as Point)
    : points;
  const path = samplePath(display);
  const formula = formulaOf(store);
  const mid = middle(store);

  const extent = [
    Math.min(...store.map((p) => p[0])),
    Math.min(...store.map((p) => p[1])),
    Math.max(...store.map((p) => p[0])),
    Math.max(...store.map((p) => p[1])),
  ];

  const record = {
    format: "curve-lab.nonic/1",
    degree: DEGREE,
    axes: {
      x: "right",
      y: "up",
      units: "unit = 1/74,649,600 of the pad width (72,900 per px)",
      extent,
    },
    count: 1,
    curves: [
      {
        uid,
        group: "math",
        family: "nonic",
        name: chosen,
        closed: false,
        spans: [
          {
            uid: `${uid}:0`,
            kind: "nonic",
            points: store,
            weights: null,
            frame: {
              start: { p: store[0], tangent: [speedX[0], speedY[0]], kappa: null, rate: null },
              end: {
                p: store[9],
                tangent: [speedX[speedX.length - 1], speedY[speedY.length - 1]],
                kappa: null,
                rate: null,
              },
            },
          },
        ],
        joins: [],
      },
    ],
    // the library row: what /plates, /names and the finder read
    library: {
      uid,
      name: chosen,
      family: "nonic",
      family_id: "nonic",
      // every existing reader draws a stored path; the exact object lives in params
      kind: "path",
      path,
      lists: ["nonic"],
      aliases: [],
      source: "nonic lab",
      auto_named: false,
      starred: false,
      candidate: false,
      importance: 0,
      widthPct: 1.5,
      plus: 2.5,
      minus: 0.1,
      profile: "bow",
      transform: {
        degrees: 0,
        matrix: [
          [1, 0],
          [0, 1],
        ],
        exact: true,
      },
      params: {
        parent: root,
        parentName: baseName || root,
        variantOf: root,
        nonic: {
          degree: DEGREE,
          // the design points, on the store grid
          points: store,
          // the same ten points on the coarsest whole-number grid, and that grid
          grid: whole.grid,
          whole: whole.points,
          sampled: true,
          ...(lattice ? { lattice } : {}),
          source: lattice === "triangle"
            ? "ten Eisenstein control points (a, b); project with (a - b/2, sqrt(3)/2 b)"
            : "ten control points on the store grid",
          ...(original ? { original: toStore(original) } : {}),
          ...(regular ? { regular } : {}),
        },
      },
      note: `nonic of ${root}${baseName ? ` (${baseName})` : ""}: ten control points, exact formula on the store grid; the path is sampled from them`,
    },
    formula,
    formatted: bernsteinText(points),
    // what each numeric block is for, so a later reader cannot mistake one for the other
    labels: {
      "curves[].spans[].points":
        "design points — ten control points, store grid (72,900 per pad pixel), y up",
      formula: "curve coefficients — the same curve in the power basis, store units, exact",
      "params.nonic.points": "design points — ten control points, store grid",
      "params.nonic.lattice":
        "square: points are (x, y) and the path is those points; triangle: points are (a, b) and the path is (a - b/2, sqrt(3)/2 b)",
      "params.nonic.whole": "whole-number points — the same ten divided by their common divisor",
      "library.speedX/speedY":
        "tangent rows — the derivative of the coefficients, store units, exact",
      axes: "the ruler the integers are measured on",
    },
  };
  return { ok: true, uid, name: chosen, record };
}
