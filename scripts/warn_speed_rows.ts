// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
/**
 * scripts/warn_speed_rows.ts — put the do-not-use warning beside every stored speed pair.
 *
 * The operator, 2026-12-08: "put right next to the speed data 'DO NOT USE FOR BEZIERS' or
 * something like that in the best industry practice ... we keep the data with a warning!"
 *
 * A record's `speedX`/`speedY` are the curve's derivative, not the curve. For 40 polynomial
 * curves they do not integrate to the printed formula (`redo.md` R7), so a cubic chain built
 * from them is a chain of the wrong object. That is the fault the warning prevents — twice
 * learned is enough.
 *
 * The marker is a sibling key, `speedNote`, so a reader sees it at the data site and a check can
 * find every record without parsing prose. The rows themselves are kept.
 *
 *     node scripts/warn_speed_rows.ts           # report
 *     node scripts/warn_speed_rows.ts --write   # set the marker on every record that has rows
 *     node scripts/warn_speed_rows.ts --check   # exit 1 when a record with rows has no marker
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "workbench", "curve-registry.json");

export const SPEED_NOTE =
  "DO NOT USE FOR BEZIERS — these rows are the curve's derivative, not the curve. " +
  "The curve is its printed position formula; for 40 polynomial curves the rows do not even " +
  "integrate to it (redo.md R7). A cubic chain built from these rows is a chain of the wrong " +
  "object (state/DESIGN-int.md, 2026-12-08). Keep the rows as evidence; do not draw from them.";

interface Record {
  uid: string;
  speedX?: number[];
  speedY?: number[];
  speedNote?: string;
  [key: string]: unknown;
}

const data = JSON.parse(readFileSync(target, "utf8")) as { curves: Record[] };
const withRows = data.curves.filter((r) => (Array.isArray(r.speedX) && r.speedX.length > 0) || (Array.isArray(r.speedY) && r.speedY.length > 0));
const missing = withRows.filter((r) => r.speedNote !== SPEED_NOTE);

if (process.argv.includes("--check")) {
  for (const r of missing) console.log(`missing speedNote: ${r.uid}`);
  console.log(`speed rows: ${withRows.length} records, ${missing.length} without the warning`);
  process.exit(missing.length ? 1 : 0);
}

if (process.argv.includes("--write")) {
  for (const r of withRows) r.speedNote = SPEED_NOTE;
  writeFileSync(target, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`wrote ${path.relative(root, target)}: ${withRows.length} records carry the warning`);
} else {
  console.log(`speed rows: ${withRows.length} records, ${missing.length} without the warning (--write to set)`);
}
