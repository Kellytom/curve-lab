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
  buildChain,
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
  /** The copy angle in this layer: 60, 30 or 45. */
  step: number;
};

export type Mixed = {
  step: MixedStep;
  layers: MixedLayer[];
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
  step: number,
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
    step,
  };
}

export function mixedOf(points: Point[], step: MixedStep): Mixed {
  if (step === "60") {
    return {
      step,
      layers: [layer("triangle", "triangle", "triangle", [row(points, 60, "stable")], 60)],
      note: "60° stable: six equal copies at 1:1; the joins are 120° (the 60° turn).",
    };
  }
  if (step === "30") {
    return {
      step,
      layers: [layer("triangle", "triangle", "triangle", [row(points, 30, "expand"), row(points, 30, "contract")], 30)],
      note: "30°: the 30° expand + 30° contract pair, placed end to end. The twelve copies are at 30° and the joins are 150° (the 30° turn); the pair's expand and contract make the sizes alternate ×√3 and ×1.",
    };
  }
  return {
    step: "15",
    layers: [
      layer("square", "identity", "square", [row(points, 45, "expand"), row(points, 45, "contract")], 45),
      layer("triangle", "triangle", "triangle", [row(points, 30, "expand"), row(points, 30, "contract")], 30),
    ],
    note: "15° = 45° − 30°: the square 45° layer and the triangular 30° layer, both placed end to end. The joins are 135° and 150°; the 15° is the difference of the two layer turns.",
  };
}
