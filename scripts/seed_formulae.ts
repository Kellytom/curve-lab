/**
 * scripts/seed_formulae.ts — put every curve's printed formula into the registry seed.
 *
 * The operator, 2026-12-08: "what does this mean? The registry seed carries no formula slot". It
 * means there are two stores and only one had the formula: the database Note (filled for all 441)
 * and `workbench/curve-registry.json`, the seed the database is rebuilt from. A rebuild would drop
 * the formula, because `app/scripts/migrate.mjs` did not carry the field either.
 *
 * The formula is the curve (x(t), y(t) and an origin), so it belongs in the seed as well. This
 * copies the exact formula already computed for every record into `formula` on the seed record and
 * reports any that have none. The source is `data/curves.json` (`formula.plain` for all 441, built
 * by `app/src/lib/formula.js` as the exact integral of its rows); run it after adding curves.
 *
 *     node scripts/seed_formulae.ts           # report
 *     node scripts/seed_formulae.ts --write   # write the formulas into the seed
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedPath = path.join(root, "workbench", "curve-registry.json");
const exportPath = path.join(root, "data", "curves.json");

const seed = JSON.parse(readFileSync(seedPath, "utf8")) as { curves: Array<Record<string, unknown>> };
const rows = JSON.parse(readFileSync(exportPath, "utf8")).rows as Array<{
  uid: string;
  formula?: { plain?: string } | null;
}>;
const formulaOf = new Map(rows.filter((r) => r.formula?.plain).map((r) => [r.uid, r.formula]));

const missing = seed.curves.filter((record) => !formulaOf.has(String(record.uid))).map((record) => record.uid);
const todo = seed.curves.filter((record) => {
  const formula = formulaOf.get(String(record.uid));
  return formula && JSON.stringify(record.formula) !== JSON.stringify(formula);
});

if (process.argv.includes("--write")) {
  for (const record of seed.curves) {
    const formula = formulaOf.get(String(record.uid));
    if (!formula) continue;
    // merge, never replace: a family record carries `internal`, `middle` and `use` as well, and
    // those are the words the page and the chain print for it (fault found 2026-12-08)
    record.formula = { ...(typeof record.formula === "object" && record.formula ? record.formula : {}), ...formula };
  }
  writeFileSync(seedPath, `${JSON.stringify(seed, null, 1)}\n`);
  console.log(`wrote ${path.relative(root, seedPath)}: ${seed.curves.length - missing.length} records carry their formula, ${missing.length} have none`);
} else {
  console.log(
    `seed: ${seed.curves.length} records, ${todo.length} to fill, ${missing.length} with no formula in data/curves.json` +
      (missing.length ? `: ${missing.slice(0, 12).join(" ")}` : ""),
  );
}
