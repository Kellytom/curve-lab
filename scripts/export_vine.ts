// Export the vine as a standalone SVG: workbench/vine.svg by default.
//   node scripts/export_vine.ts
//   node scripts/export_vine.ts wide left
//   node scripts/export_vine.ts square bottom clean workbench/vine-square.svg
//   node scripts/export_vine.ts tall bottom annotated workbench/vine-warp-steady.svg steady
import { writeFileSync } from "node:fs";
import {
  designBounds,
  FORMAT_PT,
  vineSvg,
  type VineEntry,
  type VineFormat,
} from "../app/src/lib/vine-svg.ts";
import { buildVine } from "../app/src/lib/vine.ts";
import { WARP_PRESETS } from "../app/src/lib/vine-warp.ts";

const [formatArg, entryArg, styleArg, outArg, warpArg] = process.argv.slice(2);
const format: VineFormat = formatArg === "wide" || formatArg === "square" ? formatArg : "tall";
const entry: VineEntry = entryArg === "left" || entryArg === "right" ? entryArg : "bottom";
const annotated = styleArg !== "clean";
const out = outArg || "workbench/vine.svg";
const warp = WARP_PRESETS.some((p) => p.id === warpArg) ? warpArg : "none";

const design = buildVine({ warp });
const svg = vineSvg(design, { format, entry, annotated });
writeFileSync(out, svg);
const b = designBounds(design);
const arcCount = design.strokes.reduce((sum, s) => sum + s.arcs.length, 0);
console.log(
  `${out} ${svg.length} bytes; ${arcCount} arcs in ${design.strokes.length} strokes, ${design.leaves.length} leaves; ` +
    `${FORMAT_PT[format].width}×${FORMAT_PT[format].height} pt, entry ${entry}, warp ${warp}, ${annotated ? "annotated" : "clean"}`,
);
console.log(
  `bounds x ${b.minX.toFixed(1)}..${b.maxX.toFixed(1)}  y ${b.minY.toFixed(1)}..${b.maxY.toFixed(1)}`,
);
