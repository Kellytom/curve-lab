/**
 * Pretty-print a six-point quintic as formulas — the same strings the sandbox
 * shows, usable from a terminal.
 *
 *   node scripts/format-quintic.ts "9,6 4,8 12,0 0,5 6,5 7,4"
 *   node scripts/format-quintic.ts 9,6 4,8 12,0 0,5 6,5 7,4
 *
 * Four or six points are accepted; the curve is normalised so the larger side is
 * 12, and the form printed is the one the curve can have: y(x) when x always
 * increases, x(t)/y(t) when it turns back. The Bernstein line is always printed,
 * with the control points, because that is the definition.
 */
import { plainFormula } from "../app/src/lib/quintic-lab.ts";
import type { Point } from "../app/src/lib/quintic-lab.ts";

const raw = process.argv.slice(2).join(" ").replace(/[;|]/g, " ").trim();
const pairs = raw.split(/\s+/).filter(Boolean);
if (pairs.length < 3) {
  console.error('usage: node scripts/format-quintic.ts "9,6 4,8 12,0 0,5 6,5 7,4"');
  process.exit(1);
}

const points: Point[] = pairs.map((pair) => {
  const [x, y] = pair.split(",").map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    console.error(`not a point: ${pair}`);
    process.exit(1);
  }
  return [x, y];
});

const formula = plainFormula(points);

if (formula.kind === "parametric") {
  // the lines come from plainFormula, so the CLI and the page cannot drift
  for (const line of formula.text.split("\n")) console.log(line);
} else {
  console.log(formula.text);
  console.log(
    "control points, middle is a handle: " +
    formula.points.map(([x, y]) => `(${x},${y})`).join(" "),
  );
}
if (formula.kind === "parametric") {
  console.log("x turns back, so there is no y(x); t is the parameter, not an axis");
} else {
  console.log(`worst ${formula.error.toFixed(3)} units in the 12-frame`);
}
