/**
 * What G3 at a two-cubic join costs the curve.
 *
 *   node scripts/g3_two_cubics.ts
 *
 * The solve lives in `scripts/lib/quintic-geometry.ts` (`g3JoinPair`), so the
 * sandbox's optional G3 display and this table run the same code. The columns
 * are the G1 pair (the safe display) and the G3 pair (the join is exact, the
 * curve may not be), both measured against the quintic they came from.
 *
 * The answer is why G3 is opt-in and never the default: a cubic's third
 * derivative is constant on each side, so moving the join handles to satisfy G3
 * moves the curve — 0 px on a degree-elevated cubic, 0.44 px on the rise,
 * 150 thousand px on the s-curve, 3.6 million on the trefoil.
 */
import { QUINTIC_BASES } from "../app/src/lib/quintic-bases.ts";
import {
  chainErrorOf,
  g3JoinPair,
  hermiteChain,
} from "../scripts/lib/quintic-geometry.ts";

const num = (value: number): string =>
  value === 0
    ? "0"
    : value >= 1
      ? value.toFixed(1)
      : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");

console.log("G3 at the middle join of a two-cubic chain, per base curve (sheet units, px)");
console.log("base                   | residual (Δκ + Δκ′) | G1 pair error | G3 pair error");
for (const base of QUINTIC_BASES) {
  const g1 = chainErrorOf(hermiteChain(base.control, 2), base.control);
  const solved = g3JoinPair(base.control, Number.POSITIVE_INFINITY);
  const residual = solved ? solved.residual.toExponential(2) : "not solvable";
  const g3 = solved ? num(solved.error) : "—";
  console.log(
    `${base.uid.padEnd(22)} | ${residual.padStart(19)} | ${num(g1).padStart(13)} | ${g3}`,
  );
}
