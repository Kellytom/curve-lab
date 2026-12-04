/**
 * chain.ts — a lettered chain of curves, each with its own turn and scale.
 *
 * The operator, 2026-12-03: "Each curve gets a letter, and over 26 gets 2 letters.
 * There is a table with the ability to input essential information on each curve
 * relative to the others. So, for example curve A will have a name, an orientation
 * (facing right or facing left), a degree of change (45, 90) and expand, contract
 * or stable."
 *
 * The row's turn and mode are the step AFTER that curve: A's 45° expand carries
 * the pen into B. The chain is walked once, then repeated by the net transform
 * until it closes (or the page says it cannot).
 *
 * Two lattices, two exact bases:
 *
 *   square   (x, y) whole numbers, a turn is a Gaussian integer p + qi
 *   triangle (a, b) Eisenstein coordinates, a turn is u + vω with ω² = −1 − ω
 *
 * A 45° turn that keeps the size, and a 30° turn that keeps the size, are both
 * impossible with whole numbers: that is why the table offers expand or contract
 * there. 15° is not a single turn on either lattice; it is the difference between
 * a 45° square step and a 30° triangular step. It belongs to a third display
 * that combines the two; neither single-lattice display offers it.
 *
 * Nothing here touches the DOM.
 */

export type Point = [number, number];
export type Lattice = "square" | "triangle";
export type Mode = "expand" | "contract" | "stable";
export type Turn = 45 | 90 | 30 | 60 | 15;

/** A 2×2 matrix in row order: [m00, m01, m10, m11]. */
export type Matrix = [number, number, number, number];

export const IDENTITY: Matrix = [1, 0, 0, 1];

export type Step = {
  m: Matrix;
  /** Divide the result by this after multiplying: the integer map over a divisor. */
  d: number;
  /** The Euclidean angle of the step, in degrees. */
  angle: number;
  /** The linear scale of the step. */
  scale: number;
  label: string;
};

export type StepResult = { ok: true; step: Step } | { ok: false; error: string };

/** A, B, … Z, AA, AB, …  index 0 is A. */
export function letterOf(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    n -= 1;
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

/** The turns each display offers, and the modes that actually exist for each. */
export const DISPLAYS: Record<Lattice, Array<{ turn: Turn; modes: Mode[]; note?: string }>> = {
  square: [
    {
      turn: 45,
      modes: ["expand", "contract"],
      note: "45° with the size unchanged is not a whole-number map on the square lattice; expand or contract.",
    },
    { turn: 90, modes: ["expand", "contract", "stable"] },
  ],
  triangle: [
    {
      turn: 30,
      modes: ["expand", "contract"],
      note: "30° with the size unchanged is not a whole-number map on the triangular lattice; expand or contract.",
    },
    { turn: 60, modes: ["expand", "contract", "stable"] },
  ],
};

/** The step from one curve to the next. */
export function stepFor(lattice: Lattice, turn: Turn, mode: Mode): StepResult {
  if (lattice === "square") {
    if (turn === 45) {
      if (mode === "stable") {
        return { ok: false, error: "45° cannot keep the size on the square lattice: use expand or contract." };
      }
      return {
        ok: true,
        step: {
          m: [1, -1, 1, 1],
          d: mode === "expand" ? 1 : 2,
          angle: 45,
          scale: mode === "expand" ? Math.SQRT2 : 1 / Math.SQRT2,
          label: `45° ${mode}`,
        },
      };
    }
    if (turn === 90) {
      const k = mode === "expand" ? 2 : 1;
      return {
        ok: true,
        step: {
          m: [0, -k, k, 0],
          d: mode === "contract" ? 2 : 1,
          angle: 90,
          scale: mode === "expand" ? 2 : mode === "contract" ? 0.5 : 1,
          label: `90° ${mode}`,
        },
      };
    }
    return { ok: false, error: "the square display offers 45° and 90°." };
  }

  if (turn === 60) {
    const m: Matrix = [1, -1, 1, 0];
    if (mode === "expand") {
      return { ok: true, step: { m: [2, -2, 2, 0], d: 1, angle: 60, scale: 2, label: "60° expand" } };
    }
    return {
      ok: true,
      step: { m, d: mode === "contract" ? 2 : 1, angle: 60, scale: mode === "contract" ? 0.5 : 1, label: `60° ${mode}` },
    };
  }
  if (turn === 30) {
    if (mode === "stable") {
      return { ok: false, error: "30° cannot keep the size on the triangular lattice: use expand or contract." };
    }
    return {
      ok: true,
      step: {
        m: [2, -1, 1, 1],
        d: mode === "expand" ? 1 : 3,
        angle: 30,
        scale: mode === "expand" ? Math.sqrt(3) : 1 / Math.sqrt(3),
        label: `30° ${mode}`,
      },
    };
  }
  return {
    ok: false,
    error: "15° is not a single integer turn on either lattice; it is a 45° square step combined with a 30° triangular step.",
  };
}

/** m after n: apply b first, then a. */
export function mul(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
  ];
}

/** True when every coordinate is a whole number: the shape of an exact step. */
export const allInteger = (points: Point[]): boolean =>
  points.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y));

export function applyMatrix(m: Matrix, p: Point, d = 1): Point {
  return [(m[0] * p[0] + m[1] * p[1]) / d, (m[2] * p[0] + m[3] * p[1]) / d];
}

/** The chain's net turn and scale, read from the matrix in the lattice's own basis. */
export function netAngleScale(lattice: Lattice, m: Matrix, d: number): { angle: number; scale: number } {
  if (lattice === "square") {
    const angle = (Math.atan2(m[2], m[0]) * 180) / Math.PI;
    const scale = Math.hypot(m[0], m[2]) / d;
    return { angle, scale };
  }
  // a + bω: the first column is (u, v); angle = atan2(√3 v, 2u − v)
  const u = m[0];
  const v = m[2];
  const angle = (Math.atan2(Math.sqrt(3) * v, 2 * u - v) * 180) / Math.PI;
  const scale = Math.sqrt(u * u - u * v + v * v) / d;
  return { angle, scale };
}

/** The signed area of the closed polygon through a sampled curve. */
export function signedArea(points: Point[]): number {
  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area / 2;
}

/**
 * Facing: the side the curve bulges toward, measured against its own chord.
 * Facing right is convex right. The closing chord of a closed polygon flips the
 * sign of its area, so the area is not the test; the furthest point from the
 * chord is.
 */
export function orientationOf(samples: Point[]): "right" | "left" | "none" {
  const start = samples[0];
  const end = samples[samples.length - 1];
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const chord = Math.hypot(dx, dy) || 1;
  let best = 0;
  for (const p of samples) {
    const cross = dx * (p[1] - start[1]) - dy * (p[0] - start[0]);
    if (Math.abs(cross) > Math.abs(best)) best = cross;
  }
  if (Math.abs(best) / chord < 1e-6) return "none";
  return best > 0 ? "left" : "right";
}

export type ChainRow = {
  uid: string;
  name: string;
  points: Point[];
  turn: Turn;
  mode: Mode;
  reverse: boolean;
};

export type Chain = {
  curves: Point[][];
  /** The net linear map of the whole chain. */
  m: Matrix;
  d: number;
  /** The chain's end: where the next repeat starts. */
  end: Point;
  angle: number;
  scale: number;
  /** The rows' steps, in order, for the readout. */
  steps: Step[];
};

/**
 * Walk the rows once: each curve's start meets the previous curve's end, and the
 * previous row's step turns and scales the next curve. The first curve starts at
 * the origin.
 */
export function buildChain(lattice: Lattice, rows: ChainRow[], roundTriangle: boolean): Chain {
  const curves: Point[][] = [];
  const steps: Step[] = [];
  let frame: Matrix = IDENTITY;
  let divisor = 1;
  let previousEnd: Point = [0, 0];

  rows.forEach((row, index) => {
    const base =
      roundTriangle && lattice === "triangle"
        ? row.points.map((p) => [Math.round(p[0]), Math.round(p[1])] as Point)
        : row.points;
    const ordered = row.reverse ? [...base].reverse() : base;
    const transformed = ordered.map((p) => applyMatrix(frame, p, divisor));
    const shift: Point =
      index === 0
        ? [-transformed[0][0], -transformed[0][1]]
        : [previousEnd[0] - transformed[0][0], previousEnd[1] - transformed[0][1]];
    const placed = transformed.map((p) => [p[0] + shift[0], p[1] + shift[1]] as Point);
    curves.push(placed);
    previousEnd = placed[placed.length - 1];

    const result = stepFor(lattice, row.turn, row.mode);
    if (!result.ok) return;
    steps.push(result.step);
    frame = mul(result.step.m, frame);
    divisor *= result.step.d;
  });

  const net = netAngleScale(lattice, frame, divisor);
  return { curves, m: frame, d: divisor, end: previousEnd, angle: net.angle, scale: net.scale, steps };
}

export type Closure = {
  /** How many times the chain is repeated, or 0 when none up to the bound closes it. */
  repeats: number;
  closed: boolean;
  /** The net turn after one repeat, normalised to 0..360. */
  angle: number;
  scale: number;
  note: string;
};

const mat3Identity = (): number[][] => [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const mat3mul = (a: number[][], b: number[][]): number[][] =>
  a.map((row) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));

const isIdentity3 = (m: number[][], eps = 1e-7): boolean =>
  Math.abs(m[0][0] - 1) < eps &&
  Math.abs(m[1][1] - 1) < eps &&
  Math.abs(m[2][2] - 1) < eps &&
  Math.abs(m[0][1]) < eps &&
  Math.abs(m[0][2]) < eps &&
  Math.abs(m[1][0]) < eps &&
  Math.abs(m[1][2]) < eps &&
  Math.abs(m[2][0]) < eps &&
  Math.abs(m[2][1]) < eps;

/**
 * Repeat the chain by its own net transform until the whole map returns to the
 * identity. A 45° expand never returns; a 45° expand followed by a 45° contract
 * returns after four repeats.
 */
export function closureOf(chain: Chain, max = 12): Closure {
  const a = [
    [chain.m[0] / chain.d, chain.m[1] / chain.d, chain.end[0]],
    [chain.m[2] / chain.d, chain.m[3] / chain.d, chain.end[1]],
    [0, 0, 1],
  ];
  let p = mat3Identity();
  for (let k = 1; k <= max; k += 1) {
    p = mat3mul(a, p);
    if (isIdentity3(p)) {
      return {
        repeats: k,
        closed: true,
        angle: chain.angle,
        scale: chain.scale,
        note: `${k} repeat${k === 1 ? "" : "s"} return the chain to its first copy`,
      };
    }
  }
  return {
    repeats: 0,
    closed: false,
    angle: chain.angle,
    scale: chain.scale,
    note:
      Math.abs(chain.scale - 1) < 1e-7
        ? `the direction returns but the chain does not close after ${max} repeats`
        : `the size changes by ${chain.scale.toFixed(4)} each repeat, so it cannot close`,
  };
}

/** The chain drawn `repeats` times, each repeat the net transform of the one before. */
export function repeatChain(chain: Chain, repeats: number): Point[][][] {
  const a = [
    [chain.m[0] / chain.d, chain.m[1] / chain.d, chain.end[0]],
    [chain.m[2] / chain.d, chain.m[3] / chain.d, chain.end[1]],
    [0, 0, 1],
  ];
  const out: Point[][][] = [];
  let p = mat3Identity();
  const count = repeats > 0 ? repeats : 1;
  for (let k = 0; k < count; k += 1) {
    out.push(
      chain.curves.map((curve) =>
        curve.map(([x, y]) => {
          const nx = p[0][0] * x + p[0][1] * y + p[0][2];
          const ny = p[1][0] * x + p[1][1] * y + p[1][2];
          return [nx, ny] as Point;
        }),
      ),
    );
    p = mat3mul(a, p);
  }
  return out;
}
