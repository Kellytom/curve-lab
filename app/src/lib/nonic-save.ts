/**
 * The sandbox's save file, built from the page's numbers.
 *
 * The wrapper (`curve-lab.quintic-lab/1`) holds the exact record untouched and the
 * inputs beside it, because `curve-lab.quintic/1` forbids extra keys at every level.
 * Points are the store grid's integers: 72,900 units per pad px, so 74,649,600 across
 * the 1024 px pad. The cubic chain is not here: it is derived, and the file is the
 * record.
 */
import { nonicAt, type Point, type Rating } from "./nonic-lab.ts";
import { closureOf, quinticChain } from "./nonic-lab.ts";

/** The store grid: 74,649,600 across a 1024 px pad. */
export const STORE_PER_PX = 72_900;

export type LabView = {
  width: { ends: number; middle: number; peak: number; peakName: string; power: number };
  /** The fraction as text, e.g. "3/2" — exact, never a decimal. */
  fullness: string;
  join: "g1" | "g3";
  base: string | null;
};

export type LabFormula =
  | {
      /** The curve as drawn: exact fractions, nothing rounded. */
      of: "exact";
      kind: "parametric";
      degree: number;
      unit: "px";
      points: Array<[string, string]>;
      text: string;
      latex: string[];
      error: number;
    }
  | {
      /** A portable version in a 12-unit frame, with the cost it measured. */
      of: "distilled";
      kind: "polynomial" | "parametric";
      degree: number;
      text: string;
      latex: string[];
      points: [number, number][];
      frame: { x0: number; y0: number; pxPerUnit: number };
      error: number;
      twelfths: string;
    };

export type LabFile = {
  format: "curve-lab.nonic-lab/1";
  record: Record<string, unknown>;
  view: LabView;
  /** The formula, exact or distilled, so a reader does not have to recompute it. */
  formula: LabFormula | null;
  /** What Inkscape reads: six-point spans that follow the nonic. */
  export: {
    format: "curve-lab.quintic/1";
    degree: 5;
    unit: "px";
    note: string;
    spans: Array<{ points: Point[] }>;
  };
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
  const uid = options.uid ?? "q9-lab-draft";
  const name = options.name ?? "sandbox draft";
  const spans = controls.map((control, index) => {
    const points = control.map(toGrid);
    return {
      uid: `${uid}:${index}`,
      kind: "nonic",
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
          p: points[9],
          tangent: [points[9][0] - points[8][0], points[9][1] - points[8][1]],
          kappa: null,
          rate: null,
        },
      },
    };
  });

  // the curve's own box: the control hull can reach further than the curve does
  const walked: Point[] = [];
  for (const control of controls) {
    for (let k = 0; k <= 200; k += 1) walked.push(nonicAt(control, k / 200));
  }
  const xs = walked.map(([x]) => x);
  const ys = walked.map(([, y]) => y);
  const extent = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(
    (value) => Math.round(value * STORE_PER_PX),
  );

  // what Inkscape reads: six-point spans that follow the nonic
  const chain = controls.flatMap((control) => quinticChain(control, 8));
  const closure = closureOf(controls[0]);

  return {
    format: "curve-lab.nonic-lab/1",
    record: {
      format: "curve-lab.nonic/1",
      degree: 9,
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
          closed: closure.closed,
          ...(closure.closed ? { closure: { turnDeg: Number(closure.turnDeg?.toFixed(2)) } } : {}),
          spans,
          joins: [],
        },
      ],
    },
    export: {
      format: "curve-lab.quintic/1",
      degree: 5,
      unit: "px",
      note: "eight six-point spans per nonic, placed by position, tangent and curvature",
      spans: chain.map((points) => ({
        points: points.map(([x, y]) => [
          Math.round(x * 1e6) / 1e6,
          Math.round(y * 1e6) / 1e6,
        ] as Point),
      })),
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
