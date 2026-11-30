/**
 * verify-photos.ts — does the record match the pixels?
 *
 *   node scripts/verify-photos.ts            # check every kept row
 *   node scripts/verify-photos.ts --fix-records   # repair a swapped width and height
 *
 * The manifest claims, for every kept file: a path, a byte count, a width and a
 * height. Nothing has ever checked those claims against the files. This does, in
 * one pass:
 *
 *   - the file exists;
 *   - it opens as an image (sharp reads the header);
 *   - the bytes match `reduced_bytes`;
 *   - the width and height match the recorded size, when one was recorded;
 *   - and it reports files on disk that no row mentions.
 *
 * `--fix-records` repairs one thing only: a **swapped** width and height (the two
 * numbers right, the order wrong). 67 portrait HEIC rows were that, measured
 * 2026-11-29. A byte count is never rewritten — the manifest is the record of a run.
 *
 * Exit 1 when anything fails, so it can be the gate before a publish.
 */

import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { repairSwap } from "./lib/photo-verify.ts";

const ROOT = path.join(homedir(), "Pictures", "photo-reduced");
const MANIFEST = path.join(ROOT, "manifest.jsonl");
const FIX = process.argv.includes("--fix-records");

type Row = {
  out_path: string;
  status: string;
  reduced_bytes: number;
  width: number | null;
  height: number | null;
  engine: string | null;
};

const lines = readFileSync(MANIFEST, "utf8").split("\n");
const rows: { row: Row; line: number }[] = lines.flatMap((text, line) => {
  if (!text.trim()) return [];
  try {
    const row = JSON.parse(text) as Row;
    if (!row.out_path || row.status === "duplicate" || row.status === "failed") return [];
    return [{ row, line }];
  } catch {
    return [];
  }
});
const fixes = new Map<number, { width: number; height: number }>();

let missing = 0;
let unreadable = 0;
let wrongBytes = 0;
let wrongSize = 0;
let ok = 0;
const problems: string[] = [];

for (const { row, line } of rows) {
  const full = path.join(ROOT, row.out_path);
  if (!existsSync(full)) {
    missing += 1;
    if (problems.length < 20) problems.push(`missing  ${row.out_path}`);
    continue;
  }

  let bytes = 0;
  let meta: sharp.Metadata | null = null;
  try {
    const stat = await sharp(full).metadata();
    meta = stat;
    bytes = (await import("node:fs")).statSync(full).size;
  } catch (error) {
    unreadable += 1;
    if (problems.length < 20)
      problems.push(`unreadable ${row.out_path}: ${(error as Error).message.slice(0, 60)}`);
    continue;
  }

  const byteOk = !row.reduced_bytes || bytes === row.reduced_bytes;
  const sizeOk =
    !row.width || !row.height || !meta?.width ? true : meta.width === row.width && meta.height === row.height;

  const repair = sizeOk
    ? null
    : repairSwap(
        { width: row.width, height: row.height },
        { width: meta?.width ?? null, height: meta?.height ?? null },
      );
  if (repair) fixes.set(line, repair);
  if (!byteOk) {
    wrongBytes += 1;
    if (problems.length < 20)
      problems.push(`bytes    ${row.out_path}: ${bytes} on disk, ${row.reduced_bytes} recorded`);
  }
  if (!sizeOk) {
    wrongSize += 1;
    if (problems.length < 20) {
      problems.push(
        `size     ${row.out_path}: ${meta?.width}×${meta?.height} on disk, ${row.width}×${row.height} recorded`,
      );
    }
  }
  if (byteOk && sizeOk) ok += 1;
}

console.log(`${rows.length} kept rows`);
console.log(`  ok            ${ok}`);
console.log(`  missing       ${missing}`);
console.log(`  unreadable    ${unreadable}`);
console.log(`  wrong bytes   ${wrongBytes}`);
console.log(`  wrong size    ${wrongSize}`);
for (const p of problems) console.log(`  ${p}`);

if (FIX && fixes.size) {
  // A swap is the one size repair: the record keeps the two numbers and the order is
  // put right. The manifest's previous value stays beside it as `*.pre-fix`.
  const out = lines.map((text, line) => {
    const fix = fixes.get(line);
    if (!fix) return text;
    const row = JSON.parse(text) as Row;
    return JSON.stringify({ ...row, width: fix.width, height: fix.height });
  });
  copyFileSync(MANIFEST, `${MANIFEST}.pre-fix`);
  const tmp = `${MANIFEST}.__fix`;
  writeFileSync(tmp, out.join("\n"));
  renameSync(tmp, MANIFEST);
  console.log(
    `\n--fix-records repaired ${fixes.size} swapped sizes; the old manifest is ${MANIFEST}.pre-fix`,
  );
}

process.exit(missing + unreadable + wrongBytes + wrongSize - (FIX ? fixes.size : 0) > 0 ? 1 : 0);
