/**
 * Where does a six-point curve hit the integer lattice, and how rare is that?
 *
 *   node scripts/lattice-hits.ts "0,0 6,0 12,6 18,24 24,30 30,30" --t 1/2 --t 1/3
 *
 * For t = p/q the hit is exact iff the Bernstein sum is 0 mod q^5 in x and y.
 * The control sets that hit form a sublattice of index q^10: one curve in q^10.
 */
import { latticeHit } from "../app/src/lib/quintic-lattice.ts";
import type { Point } from "../app/src/lib/quintic-lab.ts";

const args = process.argv.slice(2);
const ts: string[] = [];
const rest: string[] = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--t") {
    ts.push(args[i + 1]);
    i += 1;
  } else {
    rest.push(args[i]);
  }
}
const points: Point[] = rest.join(" ").split(/\s+/).filter(Boolean).map((pair) => {
  const [x, y] = pair.split(",").map(Number);
  return [x, y];
});
if (points.length !== 6 || ts.length === 0) {
  console.error('usage: node scripts/lattice-hits.ts "0,0 6,0 12,6 18,24 24,30 30,30" --t 1/2');
  process.exit(1);
}

for (const label of ts) {
  const [p, q] = label.split("/").map(Number);
  const hit = latticeHit(points, p, q || 1);
  const [fx, fy] = hit.fractions;
  const d = fx[1];
  const point = hit.exact
    ? `(${fx[0] / d}, ${fy[0] / d})`
    : `(${fx[0]}/${d}, ${fy[0]}/${d})`;
  console.log(
    `t=${hit.t[0]}/${hit.t[1]}: ${hit.exact ? "integer point" : "not an integer point"} ` +
    `${point} · one in ${hit.index} integer curves hits here`,
  );
}
