/**
 * The coarsest whole-number grid a curve's points actually fall on.
 *
 *   node scripts/grid-of-curve.ts "880,626 773,534 240,787 1114,-58 227,601 578,439"
 *   node scripts/grid-of-curve.ts --unit 1024 "880,626 ..."
 *
 * The answer is the greatest common divisor of every coordinate: 3, 27, 30 fall
 * on a grid of 3, so they can be written 1, 9, 10. Nothing is snapped; a point
 * off the grid means the grid is 1.
 */
import { exactGrid } from "../app/src/lib/quintic-lab.ts";
import type { Point } from "../app/src/lib/quintic-lab.ts";

const args = process.argv.slice(2);
const unitIndex = args.indexOf("--unit");
const unit = unitIndex >= 0 ? Number(args[unitIndex + 1]) || 1024 : 1024;
const raw = (unitIndex >= 0 ? args.filter((a, i) => i !== unitIndex && i !== unitIndex + 1) : args)
  .join(" ").trim();

const points: Point[] = raw.split(/\s+/).filter(Boolean).map((pair) => {
  const [x, y] = pair.split(",").map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    console.error(`not a point: ${pair}`);
    process.exit(1);
  }
  return [x, y];
});
if (points.length < 3) {
  console.error('usage: node scripts/grid-of-curve.ts "880,626 773,534 ..."');
  process.exit(1);
}

const grid = exactGrid(points);
const step = unit / grid.g;
console.log(`common divisor ${grid.g} → grid 1/${unit / grid.g} of ${unit} (steps of ${step.toFixed(4)})`);
console.log(`reduced: ${grid.reduced.map(([x, y]) => `(${x},${y})`).join(" ")}`);
