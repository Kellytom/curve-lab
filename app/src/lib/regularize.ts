/**
 * regularize.ts — put a 1200 tile's two feet level, 500 apart, on 0 0.
 *
 * The operator, 2026-12-03: "the first adjustment we need to make is regularize all
 * the curves. i thought that had been done. check the work we did to use a 1200
 * point grid and something like 500 between legs..."
 *
 * The measurement: only the two wave tiles had level feet; the others had chords of
 * 623.8, 800.4, 1097.6 and 1396.6, and three had their chord midpoint off 0. The
 * `/lace/` button centred the drawn curve and snapped the rows to half a row; it
 * never levelled the feet or fixed the chord.
 *
 * The map is a similarity written without trigonometry. With the chord
 * `d = E - S`, `L2 = d·d`, and `m` the chord's midpoint:
 *
 *     q = p - m
 *     x' = (leg / L2) · (dx·qx + dy·qy)
 *     y' = (leg / L2) · (-dy·qx + dx·qy)
 *
 * It sends S to (-leg/2, 0) and E to (leg/2, 0) exactly. It is rational, so no
 * `cos` or `sin` appears. The result is then snapped to the half-cell grid and the
 * two ends are forced to the exact targets; the snap moves the interior by at most
 * half a cell.
 */

export type Point = [number, number];

export type Regular = {
  points: Point[];
  /** The largest move the snap made, in design units. */
  snapMove: number;
  /** The original points, unchanged, so the rotation can be undone or compared. */
  original: Point[];
  /** The target leg distance and the half-cell grid. */
  leg: number;
  grid: number;
  /** The original chord vector, S to E. */
  chord: Point;
  /** The rotation applied to level the chord, in degrees. */
  angle: number;
  /** The same rotation as a 2×2 display matrix; exact is false (a general angle). */
  matrix: [[number, number], [number, number]];
  exact: false;
};

export function regularize(points: Point[], leg = 500, grid = 50): Regular {
  if (points.length < 2) throw new Error("a tile needs at least two points");
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-12) throw new Error("the two feet are the same point; the chord has no direction");
  const scale = leg / l2;
  const mx = (start[0] + end[0]) / 2;
  const my = (start[1] + end[1]) / 2;

  let snapMove = 0;
  const snapped = points.map(([x, y]) => {
    const qx = x - mx;
    const qy = y - my;
    const rx = scale * (dx * qx + dy * qy);
    const ry = scale * (-dy * qx + dx * qy);
    const sx = Math.round(rx / grid) * grid + 0;
    const sy = Math.round(ry / grid) * grid + 0;
    snapMove = Math.max(snapMove, Math.hypot(sx - rx, sy - ry));
    return [sx, sy] as Point;
  });
  snapped[0] = [-leg / 2, 0];
  snapped[snapped.length - 1] = [leg / 2, 0];

  // The rotation is recorded for the reader, not used for the map: the map above is
  // the rational form of the same similarity.
  const angle = (-Math.atan2(dy, dx) * 180) / Math.PI;
  const radians = (angle * Math.PI) / 180;
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return {
    points: snapped,
    snapMove,
    original: points.map(([x, y]) => [x, y] as Point),
    leg,
    grid,
    chord: [dx, dy],
    angle,
    matrix: [
      [c, -s],
      [s, c],
    ],
    exact: false,
  };
}
