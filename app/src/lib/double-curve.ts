/**
 * app/src/lib/double-curve.ts — one definition of a double, for every reader.
 *
 * A double is the named half of its hybrid — cut between the record's two `t` values — and then
 * that half mirrored in the line y = x. The half is chosen by the record's side name (`NW`/`SE`),
 * read at the arc's sample farthest from the line, because the cut points themselves sit on the
 * line and a midpoint can land on it too.
 *
 * This file exists because the choice lived in two copies (the exporter and
 * `scripts/redraw_double_paths.ts`) and they disagreed on `c-0312` — one chain was 18.6% from its
 * own path. One definition, three readers: the chain, the stored path and the test.
 */
import { type RationalCurve, rationalInterval, sampleSegment } from "./catalogue-family.ts";

export type Interval = [number, number];
export type Point = [number, number];

/** the sample of an arc farthest from the line y = x: the side the arc lies on */
function farthestFromLine(points: Point[]): Point {
  let best = points[0];
  for (const p of points) if (Math.abs(p[1] - p[0]) > Math.abs(best[1] - best[0])) best = p;
  return best;
}

/** the intervals of the named half: the finite arc, or the one that wraps through t = ∞ */
export function doubleIntervals(curve: RationalCurve, t0: number, t1: number, half: string): Interval[] {
  const arc = (intervals: Interval[]) =>
    intervals.flatMap(([a, b]) => rationalInterval(curve, a, b).flatMap((s) => sampleSegment(s, 60)));
  const finite = arc([[t0, t1]]);
  const wrap: Interval[] = [
    [t1, Infinity],
    [-Infinity, t0],
  ];
  const wantsNorthWest = String(half).startsWith("NW");
  const finiteSide = farthestFromLine(finite);
  const finiteIsNorthWest = finiteSide[1] > finiteSide[0];
  return finiteIsNorthWest === wantsNorthWest ? [[t0, t1]] : wrap;
}

/** the half as a station list, walked from the first interval to the last */
export function doubleArm(curve: RationalCurve, intervals: Interval[], samples = 240): Point[] {
  const per = Math.max(8, Math.ceil(samples / intervals.length));
  const arm: Point[] = [];
  for (const [a, b] of intervals) for (const s of rationalInterval(curve, a, b)) arm.push(...sampleSegment(s, per));
  return arm;
}

/** the whole double: the half, then the same half mirrored in y = x and walked back */
export function doublePoints(curve: RationalCurve, t0: number, t1: number, half: string, samples = 240): Point[] {
  const arm = doubleArm(curve, doubleIntervals(curve, t0, t1, half), samples);
  const mirrored = [...arm].reverse().map(([x, y]) => [y, x] as Point);
  return [...arm, ...mirrored.slice(1)];
}
