/**
 * rotator.ts — turning a 1200 tile into a ring, with exact integer arithmetic.
 *
 * The operator, 2026-12-03: "we are going to start rotating and chaining curves
 * together. there will be either 1 curve or 2 curves in sequence eg 1 2 1 2 1 2
 * rotating and linking together. i suppose the effect will be of lace or a doily."
 *
 * Two turns are offered, and each is a whole-number map on the plane:
 *
 *   quarter (90°)   (x, y) -> (-y, x)      four copies close, no scaling
 *   half    (45°)   (x, y) -> (x - y, x + y)   exact, but each step grows by √2,
 *                                             so eight copies are open, not a ring
 *
 * There is no 30° or 60° option. A square-lattice point has no exact 60° turn;
 * the triangular lattice (Eisenstein integers) rewrites the coordinates in a
 * different basis, which is a separate piece of work (state/LACE-int.md §2).
 *
 * Nothing here touches the DOM. The page's wiring is scripts/rotator-lab.ts.
 */

export type Point = [number, number];
export type Turn = "quarter" | "half";

/** The turn in degrees, for labels only. */
export const TURN_DEGREES: Record<Turn, number> = { quarter: 90, half: 45 };

/** What the turn is called on the page. */
export const TURN_LABEL: Record<Turn, string> = {
  quarter: "90° quarter turn",
  half: "45° expand",
};

/** Whether a ring of this turn can close in size. */
export const TURN_CLOSES: Record<Turn, boolean> = { quarter: true, half: false };

/** The default copy count for each turn. */
export const TURN_COPIES: Record<Turn, number> = { quarter: 4, half: 8 };

/** One turn of one point. Both branches are exact whole-number arithmetic. */
export function turnPoint(p: Point, turn: Turn): Point {
  const [x, y] = p;
  return turn === "quarter" ? [-y, x] : [x - y, x + y];
}

/** One turn of a whole curve: the ten (or twenty) points, point by point. */
export function turnPoints(points: Point[], turn: Turn): Point[] {
  return points.map((p) => turnPoint(p, turn));
}

const EPS = 1e-9;

export const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The chord: the straight distance between the curve's first and last points. */
export function legsOf(points: Point[]): number {
  if (points.length < 2) return 0;
  return distance(points[0], points[points.length - 1]);
}

/**
 * A leg distance read against the house 5-grid: a single curve turns exactly
 * when its chord is a multiple of 5; a pair when the sum is (LACE-int §1).
 */
export function fiveGrid(leg: number): { steps: number; multiple: boolean; remainder: number } {
  const steps = leg / 5;
  const whole = Math.round(steps);
  return {
    steps,
    multiple: Math.abs(steps - whole) < EPS,
    remainder: leg - whole * 5,
  };
}

const isWhole = (value: number): boolean => Math.abs(value - Math.round(value)) < EPS;

export type Placement = {
  /** The translation applied to the first copy. */
  translation: Point;
  /** The first copy after the translation. */
  points: Point[];
  /** True when both components of the translation are whole numbers. */
  exact: boolean;
};

/**
 * Translate a curve so that its last point is exactly the turn of its first:
 *
 *     end + T = R(start + T) = R(start) + R(T)   =>   T - R(T) = R(start) - end
 *
 * For the quarter turn, `T - R(T) = (tx + ty, ty - tx)`, so
 * `T = ((dx - dy)/2, (dx + dy)/2)`; it is whole only when the ends' difference
 * has the right parity, and that is reported rather than rounded.
 *
 * For the 45° expand, `T - R(T) = (ty, -tx)`, so `T = (-dy, dx)`, always whole
 * for whole-number points.
 */
export function placeEndOnTurn(points: Point[], turn: Turn): Placement {
  const start = points[0];
  const end = points[points.length - 1];
  const target = turnPoint(start, turn);
  const dx = target[0] - end[0];
  const dy = target[1] - end[1];
  const translation: Point = turn === "quarter" ? [(dx - dy) / 2, (dx + dy) / 2] : [-dy, dx];
  return {
    translation,
    points: points.map((p) => [p[0] + translation[0], p[1] + translation[1]] as Point),
    exact: isWhole(translation[0]) && isWhole(translation[1]),
  };
}

export type Chain = {
  /** Curve A, then curve B moved so its first point sits on A's last point. */
  points: Point[];
  /** How many points belong to curve A (the split index). */
  splitAt: number;
};

/** Join curve B to curve A end to start. The join is exact by construction. */
export function chainPair(a: Point[], b: Point[]): Chain {
  const join = a[a.length - 1];
  const shift: Point = [join[0] - b[0][0], join[1] - b[0][1]];
  const moved = b.map((p) => [p[0] + shift[0], p[1] + shift[1]] as Point);
  return { points: [...a, ...moved], splitAt: a.length };
}

export type Ring = {
  /** The copies, each already turned from the one before. */
  copies: Point[][];
  /** The translation applied to the first copy. */
  translation: Point;
  /** Whether that translation is whole-number. */
  exactPlacement: boolean;
  /** The worst difference between `turn(copies[k])` and `copies[k + 1]`. */
  turnError: number;
  /** The gap at each join, including the closing join from the last copy to the first. */
  joins: number[];
  /** True when every join is closed. */
  closed: boolean;
  /** The chord of each copy, in the same order. */
  chords: number[];
};

/**
 * Build `copies` copies of a curve, each the exact turn of the one before.
 *
 * With `place`, the first copy is translated so its end meets its own turn;
 * every later copy inherits that translation through the turn, so every join is
 * closed. Without `place`, the copies turn about the origin and the joins are
 * measured, not assumed.
 */
export function ringOf(points: Point[], turn: Turn, copies: number, place: boolean): Ring {
  const placed = place ? placeEndOnTurn(points, turn) : { translation: [0, 0] as Point, points, exact: true };
  const list: Point[][] = [placed.points];
  for (let k = 1; k < copies; k += 1) list.push(turnPoints(list[k - 1], turn));

  let turnError = 0;
  for (let k = 0; k + 1 < copies; k += 1) {
    const next = turnPoints(list[k], turn);
    for (let i = 0; i < next.length; i += 1) {
      const d = distance(next[i], list[k + 1][i]);
      if (d > turnError) turnError = d;
    }
  }

  const joins: number[] = [];
  for (let k = 0; k < copies; k += 1) {
    const nextFirst = list[(k + 1) % copies][0];
    joins.push(distance(list[k][list[k].length - 1], nextFirst));
  }

  return {
    copies: list,
    translation: placed.translation,
    exactPlacement: placed.exact,
    turnError,
    joins,
    closed: joins.every((gap) => gap < EPS),
    chords: list.map(legsOf),
  };
}

/** The largest join gap in a ring. */
export const worstJoin = (ring: Ring): number => Math.max(0, ...ring.joins);
