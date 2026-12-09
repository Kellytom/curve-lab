/**
 * scripts/clean_cubic_chains.ts — the curve only, for Inkscape.
 *
 * The simple set's SVGs carry the previous chain as a second path
 * (<path class="chain-underlay" stroke="#0000ff">) so the comparison is visible on the page.
 * Inkscape should receive the curve alone. This writes one file per export to
 * out/chebyshev-clean/<id>.svg with that path removed and nothing else changed: the black
 * chain, the artboard, the flip and the comment stay.
 *
 * The red refactored curve is drawn by the browser and is never in the file, so nothing is
 * removed for it.
 *
 *   node scripts/clean_cubic_chains.ts     # writes out/chebyshev-clean/
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const from = path.resolve("out/chebyshev-simple");
const to = path.resolve("out/chebyshev-clean");
mkdirSync(to, { recursive: true });

let written = 0;
let stripped = 0;
for (const file of readdirSync(from).filter((f) => f.endsWith(".svg"))) {
  const source = readFileSync(path.join(from, file), "utf8");
  const clean = source.replace(/\s*<path class="chain-underlay"[\s\S]*?\/>/g, (m) => {
    stripped += 1;
    return "";
  });
  writeFileSync(path.join(to, file), clean);
  written += 1;
}
console.log(`${written} SVGs written to out/chebyshev-clean/; ${stripped} blue underlay paths removed`);
