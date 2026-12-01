// The base curves for the nonic sandbox: the quintic bases, elevated exactly to
// ten points. Elevation is the same curve written with more control points, so a
// base chosen here is the shape it is in the quintic sandbox, not a new one.
import { QUINTIC_BASES } from "./quintic-bases.ts";
import { elevate, type Point } from "./nonic-geometry.ts";

export type NonicBase = {
  uid: string;
  family: string;
  name: string;
  control: Point[];
};

export const NONIC_BASES: NonicBase[] = QUINTIC_BASES.map((base) => ({
  uid: base.uid,
  family: base.family,
  name: base.name,
  control: elevate(base.control as Point[], 5, 9),
}));
