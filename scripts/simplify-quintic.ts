/**
 * Rewrite a six-point curve in small fractions of 1024 and say what it costs.
 *
 *   node scripts/simplify-quintic.ts "880,626 773,534 240,787 1114,-58 227,601 578,439"
 *
 * The coarsest set of denominators (halves, thirds, twelfths, ...) that keeps the
 * curve within 1.5 px wins. A curve that cannot be that simple says so through
 * its error rather than by pretending.
 */
import { simplifyControl } from "../app/src/lib/quintic-lab.ts";
import type { Point } from "../app/src/lib/quintic-lab.ts";

const args = process.argv.slice(2);
const tolIndex = args.indexOf("--tol");
const tolerance = tolIndex >= 0 ? Number(args[tolIndex + 1]) || 40 : 40;
const raw = (tolIndex >= 0 ? args.filter((a, i) => i !== tolIndex && i !== tolIndex + 1)
  : args).join(" ").trim();
const points: Point[] = raw.split(/\s+/).filter(Boolean).map((pair) => {
  const [x, y] = pair.split(",").map(Number);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    console.error(`not a point: ${pair}`);
    process.exit(1);
  }
  return [x, y];
});
if (points.length < 3) {
  console.error('usage: node scripts/simplify-quintic.ts "880,626 773,534 ..."');
  process.exit(1);
}

const simple = simplifyControl(points, 1024, tolerance);
console.log(`in 1/${simple.maxDen}s of 1024: ${simple.text}`);
console.log(`worst ${simple.error.toFixed(2)} px from the original curve`);
