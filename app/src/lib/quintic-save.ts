/**
 * The sandbox's save file, built from the page's numbers.
 *
 * The wrapper (`curve-lab.quintic-lab/1`) holds the exact record untouched and the
 * inputs beside it, because `curve-lab.quintic/1` forbids extra keys at every level.
 * Points are the store grid's integers: 72,900 units per pad px, so 74,649,600 across
 * the 1024 px pad. The cubic chain is not here: it is derived, and the file is the
 * record.
 */
import type { Point, Rating } from "./quintic-lab.ts";

/** The store grid: 74,649,600 across a 1024 px pad. */
export const STORE_PER_PX = 72_900;

export type LabView = {
  width: { ends: number; middle: number; peak: number; peakName: string; power: number };
  /** The fraction as text, e.g. "3/2" — exact, never a decimal. */
  fullness: string;
  join: "g1" | "g3";
  base: string | null;
};

export type LabFormula = {
  /** What the formula describes: the distilled curve, not the quintic record. */
  of: "distilled";
  kind: "polynomial" | "parametric";
  degree: number;
  /** The plain lines, \n-separated: y = ... or x(t) = ..., y(t) = ... */
  text: string;
  latex: string[];
  /** The control points on the 12-unit frame. */
  points: [number, number][];
  frame: { x0: number; y0: number; pxPerUnit: number };
  /** Worst |formula - distilled curve| in the frame's units. */
  error: number;
  /** The pad's twelfths line, with the cost it measured. */
  twelfths: string;
};

export type LabFile = {
  format: "curve-lab.quintic-lab/1";
  record: Record<string, unknown>;
  view: LabView;
  /** The distilled formula, so a reader does not have to recompute it. */
  formula: LabFormula | null;
  /**
   * Two scores, kept apart: `auto` is measured from the drawing (territory,
   * aspect, how square the crossings are), `manual` is the operator's 1..10 or
   * null. Neither stands in for the other.
   */
  rating?: {
    /** The measured score, 1..10, one decimal. */
    auto: number;
    /** The same as whole stars, 1..10. */
    stars: number;
    /** The operator's own 1..10, or null. Never merged with `auto`. */
    manual: number | null;
    parts: Rating["parts"];
    why: string;
  };
};

const toGrid = ([x, y]: Point): [number, number] => [
  Math.round(x * STORE_PER_PX),
  Math.round(y * STORE_PER_PX),
];

export function buildLabFile(
  controls: Point[][],
  view: LabView,
  options: {
    uid?: string;
    name?: string;
    family?: string;
    formula?: LabFormula | null;
    rating?: { auto: number; stars: number; manual: number | null; parts: Rating["parts"]; why: string } | null;
  } = {},
): LabFile {
  const uid = options.uid ?? "q6-lab-draft";
  const name = options.name ?? "sandbox draft";
  const spans = controls.map((control, index) => {
    const points = control.map(toGrid);
    return {
      uid: `${uid}:${index}`,
      kind: "quintic",
      points,
      weights: null,
      frame: {
        start: {
          p: points[0],
          tangent: [points[1][0] - points[0][0], points[1][1] - points[0][1]],
          // not computed here: the page shows curvature in the readout, not per end
          kappa: null,
          rate: null,
        },
        end: {
          p: points[5],
          tangent: [points[5][0] - points[4][0], points[5][1] - points[4][1]],
          kappa: null,
          rate: null,
        },
      },
    };
  });

  const all = spans.flatMap((span) => span.points);
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const extent = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];

  return {
    format: "curve-lab.quintic-lab/1",
    record: {
      format: "curve-lab.quintic/1",
      degree: 5,
      axes: {
        x: "right",
        y: "up",
        units: `unit = 1/${(STORE_PER_PX * 1024).toLocaleString("en-GB")} of the pad width ` +
          `(${STORE_PER_PX.toLocaleString("en-GB")} per px)`,
        extent,
      },
      count: 1,
      curves: [
        {
          uid,
          group: "math",
          family: options.family ?? "sandbox",
          name,
          closed: false,
          spans,
          joins: [],
        },
      ],
    },
    view,
    formula: options.formula ?? null,
    ...(options.rating ? { rating: options.rating } : {}),
  };
}

/**
 * The fullness fraction back into the two controls: alpha = p/12 * m.
 * Returns the smallest |m| that is exact, or null when the file's fraction is
 * not one the controls can express.
 */
export function splitFullness(n: number, q: number): { p: number; m: number } | null {
  if (q === 0 || n === 0) return { p: 0, m: 1 };
  const target = (12 * Math.abs(n)) / q;
  if (!Number.isInteger(target)) return null;
  for (let m = 1; m <= 12; m += 1) {
    if (target % m !== 0) continue;
    const p = target / m;
    if (p >= 0 && p <= 12) return { p, m: n < 0 ? -m : m };
  }
  return null;
}
