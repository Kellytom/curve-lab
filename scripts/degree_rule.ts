/**
 * scripts/degree_rule.ts — the operator's span rule, as the exports record it.
 *
 * The rule (2026-12-09): a chain has no more spans than the highest position power plus
 * one — x^7 takes at most 8 cubic Beziers. `scripts/export_cubic_chain.ts --every --out-dir out/chebyshev-simple` applies it and
 * writes `spanRule` (degree, target, previous spans and error, new error) into each JSON.
 * This script reads those records: it does not fit anything itself, so a trimmed or placed
 * piece reports the exporter's own measured number.
 *
 *   node scripts/degree_rule.ts        # writes workbench/degree-rule.json and prints a summary
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

interface Row {
  id: string;
  degree: number;
  target: number;
  previousSpans: number;
  errorPercent: number;
  previousWorstPercent: number;
  underlay: boolean;
}

const dir = path.resolve("out/chebyshev-simple");
const rows: Row[] = [];
let withoutRule = 0;
let multiPiece = 0;

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const id = file.replace(/\.json$/, "");
  let j: any;
  try {
    j = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
  } catch {
    continue;
  }
  if (Array.isArray(j.chains)) {
    multiPiece += 1;
    continue;
  }
  if (!j.spanRule || !j.chain) {
    withoutRule += 1;
    continue;
  }
  rows.push({
    id,
    degree: j.spanRule.degree,
    target: j.spanRule.target,
    previousSpans: j.spanRule.previousSpans,
    errorPercent: j.spanRule.errorPercent,
    previousWorstPercent: j.spanRule.previousWorstPercent,
    underlay: Boolean(j.underlay?.shown),
  });
}

rows.sort((a, b) => b.errorPercent - a.errorPercent);
const summary = {
  measured: rows.length,
  withoutRule,
  multiPiece,
  atOrUnder01: rows.filter((r) => r.errorPercent < 0.1).length,
  under05: rows.filter((r) => r.errorPercent < 0.5).length,
  under1: rows.filter((r) => r.errorPercent < 1).length,
  under2: rows.filter((r) => r.errorPercent < 2).length,
  over2: rows.filter((r) => r.errorPercent >= 2).length,
  underlayShown: rows.filter((r) => r.underlay).length,
};

writeFileSync(
  "workbench/degree-rule.json",
  JSON.stringify(
    {
      format: "curve-lab.degree-rule/1",
      rule: "spans <= highest position power + 1",
      method:
        "applied by scripts/export_cubic_chain.ts: the chain is re-fit at exactly degree+1 spans (Chebyshev breaks, the cubic through each span's ends and end tangents), and the error is sampled at 64 points per span against the exact Bezier, as a share of the piece's short side",
      summary,
      rows,
    },
    null,
    1,
  ) + "\n",
);

console.log(`the rule is recorded on ${rows.length} chains; ${withoutRule} have no rule (rational, sampled or drawing); ${multiPiece} are multi-piece`);
console.log(`under 0.1%: ${summary.atOrUnder01}  ·  under 0.5%: ${summary.under05}  ·  under 1%: ${summary.under1}  ·  under 2%: ${summary.under2}  ·  over 2%: ${summary.over2}`);
console.log(`the grey previous chain is shown on ${summary.underlayShown}`);
console.log("\nworst 12:");
for (const r of rows.slice(0, 12)) {
  console.log(`${r.id}\tdegree ${r.degree} -> ${r.target} spans (was ${r.previousSpans})\t${r.errorPercent.toFixed(3)}%`);
}
