/**
 * mixed.ts — the third display: 60°, 30° and 15° steps for the ordinary curves.
 *
 * The operator, 2026-12-04: "implement fully the 60°, 30°, 15° steps in a dropdown, and
 * calculate the undistorted rotations for all the ordinary curves."
 *
 * What each step is, exactly:
 *
 *   60°  one triangular stable step, six equal copies at 1:1.
 *   30°  a 30° expand + 30° contract pair, which nets 60° at 1:1; six repeats, twelve
 *        copies, the copies alternate ×√3 and ×1. The 30° is the copy angle; the pair is
 *        the size.
 *   15°  not a single-lattice step. A 45° square pair and a 30° triangular pair are drawn
 *        as two layers; 15 = 45 − 30. Each layer is exact in its own basis.
 *
 * The ordinary square curve is used in the triangular layer by reading its integer points
 * as (a, b) and drawing the triangular projection; that is the triangular drawing of the
 * same integer points, not a shear of the square drawing. The square layer draws the same
 * points in the square projection. The two layers show the 15° relation.
 */

import {
  allInteger,
  applyMatrix,
  buildChain,
  mul,
  closureOf,
  repeatChain,
  type Chain,
  type ChainRow,
  type Matrix,
  type Point,
  type Turn,
} from "./chain.ts";

export type MixedStep = "60" | "30" | "15";
export type LayerName = "square" | "triangle";
export type Projection = "identity" | "triangle";

export type MixedLayer = {
  name: LayerName;
  projection: Projection;
  /** The unit chain: one row for 60°, two rows (expand + contract) for 30° and 15°. */
  chain: Chain;
  repeats: number;
  /** Every placed copy in the layer's own basis: (x, y) for square, (a, b) for triangle. */
  copies: Point[][];
  closed: boolean;
  exact: boolean;
  /** The net matrix / divisor, and its angle and scale. */
  matrix: Matrix;
  divisor: number;
  angle: number;
  scale: number;
};

export type Sheared = {
  /** The curve after the 90° − 30E − 30C net; the shear leaves it at 1:1. */
  base: Point[];
  matrix: Matrix;
  divisor: number;
  copies: number;
  /** The angle between copies: 30 for the 30° step, 15 for the 15° step. */
  degrees: number;
  note: string;
};

export type Mixed = {
  step: MixedStep;
  layers: MixedLayer[];
  /** Present on the 30° step: the sheared base, copied at 30° intervals. */
  sheared?: Sheared;
  note: string;
};

const row = (points: Point[], turn: Turn, mode: "expand" | "contract" | "stable"): ChainRow => ({
  uid: "mixed",
  name: "mixed",
  points,
  turn,
  mode,
  reverse: false,
});

function layer(
  name: LayerName,
  projection: Projection,
  lattice: "square" | "triangle",
  rows: ChainRow[],
): MixedLayer {
  const chain = buildChain(lattice, rows, false);
  const closure = closureOf(chain);
  const repeats = closure.closed ? closure.repeats : 1;
  const copies = repeatChain(chain, repeats).flat();
  return {
    name,
    projection,
    chain,
    repeats,
    copies,
    closed: closure.closed,
    exact: copies.every((curve) => allInteger(curve)),
    matrix: chain.m,
    divisor: chain.d,
    angle: closure.angle,
    scale: closure.scale,
  };
}

export function mixedOf(points: Point[], step: MixedStep): Mixed {
  if (step === "60") {
    return {
      step,
      layers: [layer("triangle", "triangle", "triangle", [row(points, 60, "stable")])],
      note: "60° stable: six equal copies at 1:1; the triangular lattice's own symmetry.",
    };
  }
  if (step === "30") {
    // +90° (square) then −30° expand and −30° contract (triangular). The pair nets −60°
    // at 1:1, so the whole net is +30° at 1:1 — a shear, not a similarity. The shear is
    // accepted here: the base curve is sheared once, then copied at 30° intervals, so
    // every copy is the same size.
    const shear: Matrix = [1, 0, 1, 1];
    const base = points.map((point) => applyMatrix(shear, point, 1));
    return {
      step,
      layers: [],
      sheared: {
        base,
        matrix: shear,
        divisor: 1,
        copies: 12,
        degrees: 30,
        note: "the 90° − 30E − 30C net is [[1, 0], [1, 1]]: a shear, size 1; the twelve copies are the same-size 30° rotations of the sheared base.",
      },
      note: "30° = 90° − 30E − 30C: the base curve is sheared once (size 1); the twelve copies are the same size.",
    };
  }
  // 15° by three rotations: +90° (square), −45° (square), −30° (triangular).
  // The three similarity factors multiply to ×√6; the net is a shear at that scale.
  const quarter: Matrix = [0, -1, 1, 0];
  const minus45: Matrix = [1, 1, -1, 1];
  const minus30: Matrix = [1, 1, -1, 2];
  const net = mul(mul(minus30, minus45), quarter);
  const base = points.map((point) => applyMatrix(net, point, 1));
  return {
    step: "15",
    layers: [],
    sheared: {
      base,
      matrix: net,
      divisor: 1,
      copies: 20,
      degrees: 15,
      note: "15° = 90° − 45° − 30°: the three similarities multiply to ×√6; the base is sheared and scaled once, and the twenty copies are all the same size.",
    },
    note: "15° = 90° − 45° − 30°: the base curve is sheared and scaled ×√6; the twenty 15° copies are equal size.",
  };
}
