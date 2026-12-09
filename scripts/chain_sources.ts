/**
 * scripts/chain_sources.ts — what each cubic chain was built from, as a checked list.
 *
 * The operator, 2026-12-08: "keep to the original formulae, not integrals or speed curves unless
 * there is no other way". A record can hold the curve's own formula (a position polynomial, a
 * family formula, stored control points) or only its derivative (the speed rows `u`, `v`). The
 * JSON now says which, and this file is the list a test compares against, so a chain built from
 * the wrong object cannot appear without a deliberate edit here.
 *
 *     node scripts/chain_sources.ts          # report
 *     node scripts/chain_sources.ts --write  # rewrite state/CHAIN-SOURCES-int.md
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out", "chebyshev");
const target = path.join(root, "state", "CHAIN-SOURCES-int.md");

interface Row {
  id: string;
  derivedFrom: string;
  tier: string;
}

const rows: Row[] = readdirSync(out)
  .filter((f) => f.endsWith(".json"))
  .map((f) => ({ id: f.replace(/\.json$/, ""), json: JSON.parse(readFileSync(path.join(out, f), "utf8")) }))
  .map(({ id, json }) => ({ id, derivedFrom: String(json.derivedFrom ?? "unknown"), tier: String(json.tier ?? "") }))
  .filter((r) => r.id)
  .sort((a, b) => a.derivedFrom.localeCompare(b.derivedFrom) || a.id.localeCompare(b.id));

const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.derivedFrom] = (m[r.derivedFrom] ?? 0) + 1), m), {});

const body = `# CHAIN-SOURCES-int — what each cubic chain was built from

> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.** The curve
> is its formula: \`x(t)\`, \`y(t)\` and an origin. Every chain below is built from a formula, from
> stored control points, or — where the record is a stored drawing — from that drawing.

Written by \`scripts/chain_sources.ts --write\`; checked by \`tests/js/catalogue-curves.test.ts\`.
The operator's rule (2026-12-08): "keep to the original formulae, not integrals or speed curves
unless there is no other way". A record whose curve is one of the 40 printed in
\`workbench/picks-formulae.json\` is linked to it (\`workbench/pick-formula-uids.json\`) and its
chain is built from that printed \`x(t), y(t)\`. A chain built from a record's \`rows\` is the
integral of its speed pair — the only route left for a record with no printed formula, and the
warning on those rows says so.

**Measured ${new Date().toISOString().slice(0, 10)}:** ${rows.length} chains — ${Object.entries(counts)
  .map(([k, v]) => `${v} \`${k}\``)
  .join(", ")}.

| chain | built from | tier |
|---|---|---|
${rows.map((r) => `| \`${r.id}\` | \`${r.derivedFrom}\` | ${r.tier} |`).join("\n")}
`;

if (process.argv.includes("--write")) {
  writeFileSync(target, body);
  console.log(`wrote ${path.relative(root, target)}: ${rows.length} chains — ${JSON.stringify(counts)}`);
} else {
  console.log(JSON.stringify(counts), rows.length);
}
