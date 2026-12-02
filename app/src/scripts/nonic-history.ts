/**
 * Undo for the ten points, shared by the pad, the 63 grid and the isometric hud.
 *
 * The operator, 2026-12-01: "add undo for any move at least..."
 *
 * Every edit — a drag on the pad, a drag or a typed value in the 63 grid, a drag or an
 * add in the isometric hud — pushes the ten points as they were *before* the move. Undo
 * pops one snapshot and the page redraws from it. A snapshot is a copy, never a
 * reference, so a later drag cannot rewrite history behind it.
 */

export type Point = [number, number];

const stack: Point[][] = [];
const LIMIT = 80;

/** Remember the points before a move. Call it once per move, not once per frame. */
export function remember(points: Point[] | null | undefined): void {
  if (!points || points.length === 0) return;
  const copy = points.map(([x, y]) => [x, y] as Point);
  const last = stack[stack.length - 1];
  // a drag that never leaves the same place must not fill the history with copies
  if (last && last.length === copy.length && last.every(([x, y], i) => x === copy[i][0] && y === copy[i][1]))
    return;
  stack.push(copy);
  if (stack.length > LIMIT) stack.shift();
}

/** The points as they were before the last move, or null when there is nothing to undo. */
export function undo(): Point[] | null {
  const previous = stack.pop();
  return previous ? previous.map(([x, y]) => [x, y] as Point) : null;
}

/** How many moves can still be undone. */
export function depth(): number {
  return stack.length;
}

/** Forget every snapshot (a new curve is on the pad, so old moves are not its moves). */
export function clear(): void {
  stack.length = 0;
}
