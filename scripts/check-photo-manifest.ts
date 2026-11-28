/**
 * check-photo-manifest.ts — one schema, validated at the door.
 *
 *   node scripts/check-photo-manifest.ts              # validate, print counts
 *   node scripts/check-photo-manifest.ts --strict     # exit 1 on any invalid row
 *
 * The manifest is the record: 160,000 lines, append-only, written by three different
 * scripts. Until now nothing checked its shape. Zod gives the TypeScript type and the
 * runtime check from one place, so a row cannot drift from the shape without a test
 * failing — the same reason `format/quintic.schema.json` exists for the curves.
 */

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";

const ROOT = path.join(homedir(), "Pictures", "photo-reduced");
const MANIFEST = path.join(ROOT, "manifest.jsonl");

const Row = z.object({
  asset_id: z.string().min(1),
  album: z.string(),
  filename: z.string().min(1),
  kind: z.enum(["photo", "video"]),
  original_bytes: z.number().int().nonnegative(),
  reduced_bytes: z.number().int().nonnegative(),
  ratio: z.number().nonnegative(),
  out_path: z.string(),
  sha256: z.string().nullable(),
  original_sha256: z.string().nullable().optional(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  taken_at: z.string(),
  quality: z.number().nullable(),
  engine: z.string().nullable(),
  status: z.enum([
    "reduced",
    "over-target",
    "skipped-small",
    "skipped-larger",
    "skipped-video",
    "duplicate",
    "failed",
  ]),
  error: z.string().nullable(),
  done_at: z.string(),
});

const strict = process.argv.includes("--strict");
const text = readFileSync(MANIFEST, "utf8").split("\n");

let good = 0;
let bad = 0;
let missing = 0;
const byStatus = new Map<string, number>();
const firstErrors: string[] = [];

for (const [i, line] of text.entries()) {
  if (!line.trim()) continue;
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    bad += 1;
    if (firstErrors.length < 5) firstErrors.push(`line ${i + 1}: not JSON`);
    continue;
  }
  const result = Row.safeParse(parsed);
  if (!result.success) {
    bad += 1;
    if (firstErrors.length < 5) {
      firstErrors.push(
        `line ${i + 1}: ${result.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ")}`,
      );
    }
    continue;
  }
  good += 1;
  const row = result.data;
  byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1);
  if (row.out_path && !existsSync(path.join(ROOT, row.out_path))) missing += 1;
}

console.log(`${good} valid rows, ${bad} invalid`);
console.log(`status: ${[...byStatus.entries()].map(([k, v]) => `${k} ${v}`).join(" · ")}`);
console.log(`rows whose file is not on disk: ${missing}`);
for (const e of firstErrors) console.log(`  ${e}`);

if (bad > 0 && strict) process.exit(1);
